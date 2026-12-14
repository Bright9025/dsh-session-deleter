/**
 * Host half of the session-delete bundle.
 *
 * Registers one authenticated POST route under Connection's `/api` fence. The
 * route deletes exactly one archived Session's local log directory and
 * projection-cache file, clears its archive/workspace registry entries, and
 * announces `api-session/removed` so connected Clients drop the row without a
 * reload. It never deletes attachments or any other Session.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SESSION_ID = /^(?:session-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROUTE = '/api/session.deleteArchived';
const ACTION = 'delete-archived-session';
const MAX_BODY_BYTES = 16 * 1024;

export const inject = ['connection', 'workspaceRegistry'];

/**
 * Mount the delete route for this Host process.
 * @param ctx - Host context carrying Connection and the workspace registry.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: (request) => handleRequest(ctx, request),
  }), 'session-delete: delete route');
}

/**
 * Validate one browser request and turn the core result into JSON.
 * @param ctx - Host context.
 * @param request - buffered same-origin request from the GUI.
 * @returns JSON response; failures carry a stable `error.code`.
 */
async function handleRequest(ctx, request) {
  if (request.headers.get('x-dsh-session-delete') !== ACTION) {
    return reply(400, 'bad_request', '缺少删除校验头。');
  }
  const length = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    return reply(413, 'bad_request', '请求体过大。');
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return reply(400, 'bad_request', '请求体不是合法 JSON。');
  }
  const sessionId = body?.sessionId;
  if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) {
    return reply(400, 'bad_request', '会话 ID 不合法。');
  }
  try {
    const result = await deleteArchivedSession(ctx, sessionId);
    return reply(200, null, null, result);
  } catch (error) {
    const status = Number.isSafeInteger(error?.status) ? error.status : 500;
    const code = typeof error?.code === 'string' ? error.code : 'delete_failed';
    ctx.logger?.warn?.(`session-delete: deleting ${sessionId} failed: ${String(error?.message ?? error)}`);
    return reply(status, code, String(error?.message ?? error));
  }
}

/**
 * Delete one archived Session's local persistence and registry entries.
 * Exported so the deletion core can be exercised without the HTTP carrier.
 * @param ctx - Host context with `workspaceRegistry`, optional `agents`, and `emit`.
 * @param sessionId - exact archived Session identity.
 * @returns removed file count and bytes.
 * @throws {DeleteError} when the Session is not archived, is live, or has no files.
 */
export async function deleteArchivedSession(ctx, sessionId) {
  if (!ctx.workspaceRegistry.archivedSessionIds.includes(sessionId)) {
    throw new DeleteError(409, 'not_archived', '该对话不在归档列表中，未删除。');
  }

  const agents = ctx.get?.('agents');
  const agent = agents?.get(sessionId);
  if (agent !== undefined) {
    if (agent.status !== 'idle') {
      throw new DeleteError(409, 'live', '该对话仍有进行中的工作，未删除。');
    }
    // An archived Session can still keep an idle Agent resident after it was
    // opened once. Its write handle keeps the log open, so tear the Agent down
    // (the same quiesce path its AgentHandle.dispose uses) before touching files.
    const scope = agent.scope;
    if (scope === undefined || typeof scope.dispose !== 'function') {
      throw new DeleteError(409, 'busy', '该对话仍被 DSH 占用，请重启 DSH 后再删除。');
    }
    try {
      await scope.dispose();
    } catch (error) {
      throw new DeleteError(500, 'delete_failed', `释放对话资源失败：${String(error?.message ?? error)}`);
    }
    if (agents.get(sessionId) !== undefined || ctx.get?.('sessions')?.get(sessionId) !== undefined) {
      throw new DeleteError(409, 'busy', '该对话仍被 DSH 占用，请重启 DSH 后再删除。');
    }
  }

  const home = resolveHome();
  const dirs = findSessionDirs(home, sessionId);
  const cachePath = path.join(home, 'storages', 'session_projcache', 'sessions', `${sessionId}.json`);
  const hasCache = fs.existsSync(cachePath);
  if (dirs.length === 0 && !hasCache) {
    throw new DeleteError(404, 'not_found', '没有找到该对话的本地文件，可能已被删除。');
  }

  let bytes = 0;
  const removed = [];
  for (const dir of dirs) {
    bytes += directorySize(dir);
    fs.rmSync(dir, { recursive: true, force: false });
    removed.push(dir);
  }
  if (hasCache) {
    bytes += fs.statSync(cachePath).size;
    fs.rmSync(cachePath, { force: false });
    removed.push(cachePath);
  }

  // The Session is gone from disk; make the live registry agree so the archive
  // list and workspace.json do not keep a dangling id. Registry failures are
  // logged but do not resurrect the deleted files.
  try {
    await ctx.workspaceRegistry.unarchiveSession(sessionId);
  } catch (error) {
    ctx.logger?.warn?.(`session-delete: unarchive ${sessionId} failed: ${String(error)}`);
  }
  for (const workspace of ctx.workspaceRegistry.list()) {
    try {
      await workspace.detachSession(sessionId);
    } catch (error) {
      ctx.logger?.warn?.(`session-delete: detach ${sessionId} from ${String(workspace.id)} failed: ${String(error)}`);
    }
  }
  ctx.emit('api-session/removed', sessionId);

  return { sessionId, files: removed.length, bytes };
}

class DeleteError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'DeleteError';
    this.status = status;
    this.code = code;
  }
}

function resolveHome() {
  return path.resolve(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'));
}

/**
 * Find every `sessions/<project>/<sessionId>` directory. Directory entries that
 * are symlinks are ignored so deletion never follows a link outside the tree.
 * @param home - DSH home directory.
 * @param sessionId - validated Session identity.
 * @returns existing real directories.
 */
function findSessionDirs(home, sessionId) {
  const root = path.join(home, 'sessions');
  let projects;
  try {
    projects = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return [];
  }
  const found = [];
  for (const project of projects) {
    if (!project.isDirectory()) continue;
    const candidate = path.join(root, project.name, sessionId);
    try {
      if (fs.lstatSync(candidate).isDirectory()) found.push(candidate);
    } catch {
      /* absent under this project */
    }
  }
  return found;
}

function directorySize(dir) {
  let total = 0;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    try {
      if (entry.isDirectory()) total += directorySize(full);
      else if (entry.isFile()) total += fs.statSync(full).size;
    } catch {
      /* unreadable entries do not block deletion */
    }
  }
  return total;
}

function reply(status, code, message, value) {
  const body = status < 400 && value !== undefined
    ? { ok: true, ...value }
    : { ok: false, error: { code, message } };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
