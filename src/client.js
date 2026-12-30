window.__ModuleLoader__.load({
  id: '@bright9025/dsh-session-deleter',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'session-delete';
    const ICON_KEY = 'dsh-session-deleter.delete';
    const ROUTE = 'api/session.deleteArchived';
    const ACTION = 'delete-archived-session';

    const zh = {
      'menu.deleteSession': '删除对话',
      'dialog.title': '删除此对话？',
      'dialog.description': '将永久删除“{title}”的会话记录和本地文件；其他归档对话不受影响，此操作无法撤销。',
      'dialog.cancel': '取消',
      'dialog.confirm': '删除',
      'dialog.pending': '正在删除…',
      'dialog.close': '关闭',
      'error.not_archived': '这个对话已经不在归档列表中，未删除。',
      'error.live': '这个对话仍有进行中的工作，未删除。',
      'error.busy': '这个对话仍被 DSH 或其他进程占用，请稍后重试。',
      'error.origin': '子对话只能随创建它的会话一起删除。',
      'error.unsupported': '当前会话存储后端不支持删除。',
      'error.release_timeout': '对话仍在释放中，请稍后重试。',
      'error.not_found': '没有找到这个对话的本地文件，可能已经被删除。',
      'error.bad_request': '请求无效，未删除。',
      'error.delete_failed': '删除失败，请查看 DSH 日志后重试。',
      'error.network': '无法连接到 DSH，未删除。',
    };
    const en = {
      'menu.deleteSession': 'Delete conversation',
      'dialog.title': 'Delete this conversation?',
      'dialog.description': 'This permanently deletes “{title}” and its local session files. Other archived conversations are not affected. This cannot be undone.',
      'dialog.cancel': 'Cancel',
      'dialog.confirm': 'Delete',
      'dialog.pending': 'Deleting…',
      'dialog.close': 'Close',
      'error.not_archived': 'This conversation is no longer archived, so nothing was deleted.',
      'error.live': 'This conversation still has work in progress, so nothing was deleted.',
      'error.busy': 'DSH or another process still holds this conversation. Try again shortly.',
      'error.origin': 'A subagent conversation is deleted only together with the session that created it.',
      'error.unsupported': 'The current session storage backend does not support deletion.',
      'error.release_timeout': 'This conversation is still being released. Try again shortly.',
      'error.not_found': 'No local files were found for this conversation.',
      'error.bad_request': 'The request was invalid, so nothing was deleted.',
      'error.delete_failed': 'Deletion failed. Check the DSH log and try again.',
      'error.network': 'Cannot reach DSH, so nothing was deleted.',
    };

    const CSS = `
.dsh-sd-root{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:24px;pointer-events:auto}
.dsh-sd-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);backdrop-filter:var(--dsw-mask-blur)}
.dsh-sd-dialog{position:relative;z-index:1;box-sizing:border-box;display:flex;flex-direction:column;gap:18px;width:min(400px,100%);padding:22px 24px 24px;border-radius:var(--dsw-radius-panel);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);animation:dsh-sd-in .16s ease-out}
@keyframes dsh-sd-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.dsh-sd-dialog{animation:none}}
.dsh-sd-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-sd-title{margin:0;font-size:16px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dsh-sd-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font-size:20px;line-height:1;cursor:pointer}
.dsh-sd-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dsh-sd-close:disabled{opacity:.5;cursor:default}
.dsh-sd-desc{margin:0;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.dsh-sd-desc-title{color:var(--dsw-alias-state-error-primary)}
.dsh-sd-error{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-state-error-primary)}
.dsh-sd-footer{display:flex;align-items:center;justify-content:flex-end;gap:8px}
.dsh-sd-btn{min-width:72px;height:32px;padding:0 14px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;cursor:pointer}
.dsh-sd-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dsh-sd-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dsh-sd-btn:disabled{opacity:.5;cursor:default}
.dsh-sd-btn-danger{min-width:88px;color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent)}
.dsh-sd-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent)}
`;

    function createRequestStore() {
      let current = null;
      const listeners = new Set();
      return {
        getSnapshot: () => current,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        set: (next) => {
          current = next;
          for (const listener of [...listeners]) listener();
        },
      };
    }

    function TrashIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: '1em',
        height: '1em',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('path', { d: 'M2.8 4.2h10.4' }),
        h('path', { d: 'M6.3 2.6h3.4' }),
        h('path', { d: 'M4.3 4.2l.5 8.1c.03.5.45.9.96.9h4.48c.5 0 .93-.4.96-.9l.5-8.1' }),
        h('path', { d: 'M6.6 6.8v3.9M9.4 6.8v3.9' }),
      );
    }

    function SessionDeleteDialog(props) {
      const { useDeleteRequest, deleteArchivedSession, settleSessionDelete, t } = props;
      const request = useDeleteRequest((pending) => pending);
      if (request === null) return null;
      return h(DeleteForm, {
        key: request.token,
        request,
        deleteArchivedSession,
        settleSessionDelete,
        t,
      });
    }

    function DeleteForm({ request, deleteArchivedSession, settleSessionDelete, t }) {
      const [busy, setBusy] = React.useState(false);
      const [errorCode, setErrorCode] = React.useState(null);
      const cancelRef = React.useRef(null);

      React.useEffect(() => {
        cancelRef.current?.focus();
      }, []);

      const close = () => {
        if (!busy) settleSessionDelete();
      };

      React.useEffect(() => {
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          if (!busy) settleSessionDelete();
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
      }, [busy]);

      const confirm = async () => {
        setBusy(true);
        setErrorCode(null);
        try {
          await deleteArchivedSession(request.sessionId);
          settleSessionDelete();
        } catch (error) {
          setBusy(false);
          setErrorCode(error?.code ?? 'network');
        }
      };

      const known = new Set([
        'not_archived', 'live', 'busy', 'origin', 'unsupported', 'release_timeout',
        'not_found', 'bad_request', 'delete_failed',
      ]);
      const errorKey = errorCode !== null && known.has(errorCode) ? `error.${errorCode}` : 'error.network';
      const title = request.displayTitle || request.sessionId;

      return h('div', {
        className: 'dsh-sd-root',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) close();
        },
      },
        h('div', {
          className: 'dsh-sd-mask',
          onMouseDown: () => close(),
        }),
        h('div', {
          className: 'dsh-sd-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'dsh-sd-title',
          'aria-describedby': 'dsh-sd-desc',
        },
          h('div', { className: 'dsh-sd-head' },
            h('h2', { id: 'dsh-sd-title', className: 'dsh-sd-title' }, t('dialog.title')),
            h('button', {
              type: 'button',
              className: 'dsh-sd-close',
              'aria-label': t('dialog.close'),
              disabled: busy,
              onClick: close,
            }, '×'),
          ),
          h('p', { id: 'dsh-sd-desc', className: 'dsh-sd-desc' },
            t('dialog.description', { title }),
          ),
          errorCode !== null ? h('p', { className: 'dsh-sd-error', role: 'alert' }, t(errorKey)) : null,
          h('div', { className: 'dsh-sd-footer' },
            h('button', {
              ref: cancelRef,
              type: 'button',
              className: 'dsh-sd-btn',
              disabled: busy,
              onClick: close,
            }, t('dialog.cancel')),
            h('button', {
              type: 'button',
              className: 'dsh-sd-btn dsh-sd-btn-danger',
              disabled: busy,
              onClick: confirm,
            }, busy ? t('dialog.pending') : t('dialog.confirm')),
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'contextMenus', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-delete: dictionaries');
        ctx.effect(() => {
          const tag = document.createElement('style');
          tag.dataset.plugin = '@bright9025/dsh-session-deleter';
          tag.textContent = CSS;
          document.head.appendChild(tag);
          return () => tag.remove();
        }, 'session-delete: styles');

        const store = createRequestStore();

        const deleteArchivedSession = async (sessionId) => {
          let response;
          try {
            response = await fetch(ROUTE, {
              method: 'POST',
              headers: {
                'content-type': 'application/json',
                'x-dsh-session-delete': ACTION,
              },
              body: JSON.stringify({ sessionId }),
            });
          } catch {
            const error = new Error('network');
            error.code = 'network';
            throw error;
          }
          const payload = await response.json().catch(() => null);
          if (!response.ok || payload === null || payload.ok !== true) {
            const error = new Error(payload?.error?.message ?? `HTTP ${response.status}`);
            error.code = payload?.error?.code ?? 'delete_failed';
            throw error;
          }
          return payload;
        };

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: ICON_KEY,
        }, TrashIcon));

        ctx.effect(() => ctx.contextMenus.register({
          id: 'dsh-session-deleter.delete',
          target: 'session',
          order: 700,
          observe: () => [ctx.workspaces.list, ctx.locale],
          resolve: ({ sessionId, displayTitle }) => {
            if (!ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(sessionId)) return [];
            return [{
              id: 'delete',
              label: ctx.locale.bind(NS)('menu.deleteSession'),
              icon: { key: ICON_KEY },
              danger: true,
              separatorBefore: true,
              afterContent: true,
              run: () => {
                store.set({
                  sessionId,
                  displayTitle: displayTitle || '',
                  token: `${Date.now()}-${sessionId}`,
                });
              },
            }];
          },
        }), 'session-delete: native session menu action');

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'session-delete.dialog',
          order: 50,
          locale: NS,
          inject: () => ({
            hooks: { deleteRequest: store },
            deleteArchivedSession,
            settleSessionDelete: () => store.set(null),
          }),
        }, SessionDeleteDialog));
      },
    };
  },
});
