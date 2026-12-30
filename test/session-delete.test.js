import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apply, deleteArchivedSession } from '../src/index.js';

const A = 'session-aaaaaaaa-1111-4111-8111-111111111111';
const B = 'session-bbbbbbbb-2222-4222-8222-222222222222';
const C = 'session-cccccccc-3333-4333-8333-333333333333';
const D = 'session-dddddddd-4444-4444-8444-444444444444';
const E = 'session-eeeeeeee-5555-4555-8555-555555555555';

/**
 * Build an isolated DSH_HOME with four sessions that have logs and caches.
 * A is archived, B is archived, C is not archived, D is archived for busy tests.
 */
function createFixture() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-deleter-'));
  const logRoot = path.join(home, 'sessions', '--D-test--');
  const cacheRoot = path.join(home, 'storages', 'session_projcache', 'sessions');
  fs.mkdirSync(logRoot, { recursive: true });
  fs.mkdirSync(cacheRoot, { recursive: true });
  for (const id of [A, B, C, D]) {
    const dir = path.join(logRoot, id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'session.v4.jsonl.zstd'), `log-${id}`, 'utf8');
    fs.writeFileSync(path.join(cacheRoot, `${id}.json`), JSON.stringify({ record: { rows: { title: { val: `title-${id}` } } } }), 'utf8');
  }
  fs.writeFileSync(path.join(home, 'storages', 'workspace.json'), JSON.stringify({
    global: { archivedSessionIds: [A, B, D] },
    tables: { workspaces: {} },
  }), 'utf8');
  return home;
}

function createContext(archivedIds) {
  const calls = { disposed: [], unarchived: [], detached: [], emitted: [], warned: [] };
  const agents = new Map();
  const sessions = new Map();
  const state = { archived: [...archivedIds] };
  const ctx = {
    workspaceRegistry: {
      get archivedSessionIds() { return state.archived; },
      unarchiveSession: async (id) => {
        calls.unarchived.push(id);
        state.archived = state.archived.filter((value) => value !== id);
      },
      list: () => [{
        id: 'ws-1',
        detachSession: async (id) => { calls.detached.push(id); },
      }],
    },
    get: (name) => {
      if (name === 'agents') return { get: (id) => agents.get(id) };
      if (name === 'sessions') return { get: (id) => sessions.get(id) };
      return undefined;
    },
    emit: (event, id) => calls.emitted.push([event, id]),
    logger: { warn: (message) => calls.warned.push(String(message)) },
  };
  return { ctx, calls, agents, sessions, state };
}

function addIdleAgent(agents, sessions, id, { disposable = true } = {}) {
  const agent = { id, status: 'idle' };
  if (disposable) {
    agent.scope = {
      dispose: async () => {
        agents.delete(id);
        sessions.delete(id);
      },
    };
  }
  agents.set(id, agent);
  sessions.set(id, { id });
  return agent;
}

async function withFixture(fn) {
  const home = createFixture();
  const previous = process.env.DSH_HOME;
  process.env.DSH_HOME = home;
  try {
    return await fn(home);
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previous;
    fs.rmSync(home, { recursive: true, force: true });
  }
}

const logOf = (home, id) => path.join(home, 'sessions', '--D-test--', id);
const cacheOf = (home, id) => path.join(home, 'storages', 'session_projcache', 'sessions', `${id}.json`);
const exists = (file) => fs.existsSync(file);

test('deletes only the target archived session and tears down its idle agent', async () => {
  await withFixture(async (home) => {
    const { ctx, calls, agents, sessions } = createContext([A, B, D]);
    addIdleAgent(agents, sessions, A);
    const result = await deleteArchivedSession(ctx, A);

    assert.equal(result.sessionId, A);
    assert.equal(result.files, 2);
    assert.ok(result.bytes > 0);
    assert.equal(exists(logOf(home, A)), false);
    assert.equal(exists(cacheOf(home, A)), false);
    assert.equal(exists(logOf(home, B)), true);
    assert.equal(exists(cacheOf(home, B)), true);
    assert.equal(exists(logOf(home, C)), true);
    assert.equal(agents.has(A), false);
    assert.equal(sessions.has(A), false);
    assert.deepEqual(calls.unarchived, [A]);
    assert.deepEqual(calls.detached, [A]);
    assert.deepEqual(calls.emitted, [['api-session/removed', A]]);
    assert.equal(calls.warned.length, 0);
    assert.ok(ctx.workspaceRegistry.archivedSessionIds.includes(B));
    assert.ok(ctx.workspaceRegistry.archivedSessionIds.includes(D));
  });
});

test('refuses a session that still has work in progress', async () => {
  await withFixture(async (home) => {
    const { ctx, calls, agents, sessions } = createContext([A, B, D]);
    let disposed = false;
    addIdleAgent(agents, sessions, B, { disposable: false });
    agents.get(B).status = 'running';
    agents.get(B).scope = { dispose: async () => { disposed = true; } };

    await assert.rejects(deleteArchivedSession(ctx, B), (error) => error.code === 'live' && error.status === 409);
    assert.equal(disposed, false);
    assert.equal(exists(logOf(home, B)), true);
    assert.equal(exists(cacheOf(home, B)), true);
    assert.deepEqual(calls.unarchived, []);
    assert.deepEqual(calls.emitted, []);
  });
});

test('reports busy without deleting when an idle agent cannot be released', async () => {
  await withFixture(async (home) => {
    const { ctx, calls, agents, sessions } = createContext([A, B, D]);
    addIdleAgent(agents, sessions, D, { disposable: false });

    await assert.rejects(deleteArchivedSession(ctx, D), (error) => error.code === 'busy' && error.status === 409);
    assert.equal(exists(logOf(home, D)), true);
    assert.equal(exists(cacheOf(home, D)), true);
    assert.deepEqual(calls.unarchived, []);
    assert.deepEqual(calls.emitted, []);
  });
});

test('refuses non-archived sessions and reports missing archived files', async () => {
  await withFixture(async (home) => {
    const { ctx, calls } = createContext([A, B, D, E]);

    await assert.rejects(deleteArchivedSession(ctx, C), (error) => error.code === 'not_archived');
    assert.equal(exists(logOf(home, C)), true);
    assert.deepEqual(calls.emitted, []);

    await assert.rejects(deleteArchivedSession(ctx, E), (error) => error.code === 'not_found' && error.status === 404);
    assert.deepEqual(calls.emitted, []);
    assert.deepEqual(calls.unarchived, []);
  });
});

test('deletes a cache-only archived session and emits removal', async () => {
  await withFixture(async (home) => {
    const { ctx, calls } = createContext([A, B, D, E]);
    fs.writeFileSync(cacheOf(home, E), JSON.stringify({ record: { rows: { title: { val: 'cache only' } } } }), 'utf8');
    const result = await deleteArchivedSession(ctx, E);

    assert.equal(result.files, 1);
    assert.equal(exists(cacheOf(home, E)), false);
    assert.deepEqual(calls.emitted, [['api-session/removed', E]]);
    assert.ok(calls.unarchived.includes(E));
  });
});

test('Host route validates the request and deletes through POST', async () => {
  await withFixture(async (home) => {
    const { ctx, calls, agents, sessions } = createContext([A, B, D]);
    addIdleAgent(agents, sessions, B);
    let route;
    apply({
      connection: { fetch: { register: (value) => { route = value; return () => {}; } } },
      effect: (fn) => fn(),
      workspaceRegistry: ctx.workspaceRegistry,
      get: ctx.get,
      emit: ctx.emit,
      logger: ctx.logger,
    });
    assert.equal(route.path, '/api/session.deleteArchived');
    assert.deepEqual(route.methods, ['POST']);
    assert.equal(route.requestBody, 'buffered');

    const badHeader = await route.fetch(new Request('http://local/api/session.deleteArchived', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId: B }),
    }));
    assert.equal(badHeader.status, 400);
    assert.equal((await badHeader.json()).error.code, 'bad_request');
    assert.equal(exists(logOf(home, B)), true);

    const badId = await route.fetch(new Request('http://local/api/session.deleteArchived', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-session-delete': 'delete-archived-session' },
      body: JSON.stringify({ sessionId: '../escape' }),
    }));
    assert.equal(badId.status, 400);
    assert.equal(exists(logOf(home, B)), true);

    const ok = await route.fetch(new Request('http://local/api/session.deleteArchived', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-session-delete': 'delete-archived-session' },
      body: JSON.stringify({ sessionId: B }),
    }));
    const body = await ok.json();
    assert.equal(ok.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.sessionId, B);
    assert.equal(exists(logOf(home, B)), false);
    assert.equal(exists(logOf(home, C)), true);
    assert.deepEqual(calls.emitted, [['api-session/removed', B]]);
  });
});

const CHILD = 'session-ffffffff-6666-4666-8666-666666666666';

test('DSH 0.4 delegates deletion to workspaceRegistry.deleteSession and cleans descendant caches', async () => {
  await withFixture(async (home) => {
    const { ctx, calls } = createContext([A, B, D]);
    fs.writeFileSync(cacheOf(home, CHILD), JSON.stringify({ record: { rows: {} } }), 'utf8');
    const requested = [];
    ctx.workspaceRegistry.deleteSession = async (id) => {
      requested.push(id);
      fs.rmSync(logOf(home, id), { recursive: true, force: true });
      return [id, CHILD];
    };

    const result = await deleteArchivedSession(ctx, A);
    assert.deepEqual(requested, [A]);
    assert.deepEqual(result.deletedSessionIds, [A, CHILD]);
    assert.deepEqual(result.removedCacheIds, [A, CHILD]);
    assert.equal(exists(cacheOf(home, A)), false);
    assert.equal(exists(cacheOf(home, CHILD)), false);
    assert.equal(exists(cacheOf(home, B)), true);
    assert.equal(exists(logOf(home, B)), true);
    assert.equal(exists(logOf(home, C)), true);
    assert.equal(calls.unarchived.length, 0);
    assert.equal(calls.detached.length, 0);
    assert.deepEqual(calls.emitted, [['api-session/removed', A], ['api-session/removed', CHILD]]);
  });
});

test('DSH 0.4 keeps the log when the official deletion is refused', async () => {
  await withFixture(async (home) => {
    const { ctx } = createContext([A, B, D]);
    for (const [name, code, status] of [
      ['WorkspaceSessionReleaseTimeoutError', 'release_timeout', 409],
      ['SessionAlreadyOwnedError', 'busy', 409],
      ['WorkspaceSessionDeleteUnsupportedError', 'unsupported', 501],
      ['WorkspaceSessionDeleteOriginError', 'origin', 409],
      ['WorkspaceUnknownSessionError', 'not_found', 404],
      ['WorkspaceSessionDeleteFailedError', 'delete_failed', 500],
    ]) {
      ctx.workspaceRegistry.deleteSession = async () => {
        const error = new Error(name);
        error.name = name;
        throw error;
      };
      await assert.rejects(deleteArchivedSession(ctx, A), (error) => error.code === code && error.status === status);
      assert.equal(exists(logOf(home, A)), true);
      assert.equal(exists(cacheOf(home, A)), true);
    }
  });
});
