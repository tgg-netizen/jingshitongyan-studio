import { Copy, Download, Flag, Trash2 } from 'lucide-react';
import type { AppState, BookmarkNote, ScriptMode } from '../types';
import { exportBookmarksMarkdown } from '../lib/storage';

interface Props {
  state: AppState;
  script: ScriptMode;
  onJumpToBookmark: (b: BookmarkNote) => void;
  onDeleteBookmark: (id: string) => void;
  onClearIssues: () => void;
  onToast: (msg: string) => void;
}

export default function NotesView({ state, script, onJumpToBookmark, onDeleteBookmark, onClearIssues, onToast }: Props) {
  const isTrad = script === 'trad';

  const handleDownloadMd = () => {
    const md = exportBookmarksMarkdown(state);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jingshitongyan-notes.md';
    a.click();
    URL.revokeObjectURL(url);
    onToast(isTrad ? '已匯出 Markdown 書摘' : '已导出 Markdown 书摘');
  };

  const handleCopyIssues = async () => {
    const text = state.pronunciationIssues
      .map((x) => `- vol-${String(x.volId).padStart(2, '0')} #${x.segId} [${x.voiceId}]: ${x.excerpt}`)
      .join('\n');
    await navigator.clipboard.writeText(text).catch(() => {});
    onToast(isTrad ? '已複製勘誤清單' : '已复制勘误清单');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <h2 className="serif" style={{ margin: 0, fontSize: '1.14rem' }}>
            {isTrad ? `我的書摘與批註 (${state.bookmarks.length})` : `我的书摘与批注 (${state.bookmarks.length})`}
          </h2>
          {state.bookmarks.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={handleDownloadMd}>
              <Download size={13} />
              {isTrad ? '匯出 Markdown' : '导出 Markdown'}
            </button>
          )}
        </div>

        {state.bookmarks.length === 0 ? (
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            {isTrad
              ? '尚無書摘。在「聽讀」頁點段落右側書籤圖示即可收藏並寫下批註。'
              : '尚无书摘。在「听读」页点段落右侧书签图标即可收藏并写下批注。'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {state.bookmarks.map((b) => (
              <div key={b.id} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    style={{ padding: '2px 6px', color: 'var(--gold)' }}
                    onClick={() => onJumpToBookmark(b)}
                  >
                    {b.volTitle[script]} · #{b.segId}
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => onDeleteBookmark(b.id)} aria-label="删除">
                    <Trash2 size={13} />
                  </button>
                </div>
                <p className="serif" style={{ margin: '0 0 6px', fontSize: '0.94rem', lineHeight: 1.7 }}>
                  {b.excerpt[script]}
                </p>
                {b.note && (
                  <div className="muted" style={{ fontSize: '0.82rem', borderLeft: '2px solid var(--seal)', paddingLeft: 8 }}>
                    {b.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <h3 className="serif" style={{ margin: 0, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flag size={15} color="var(--seal)" />
            {isTrad ? `讀音勘誤記錄 (${state.pronunciationIssues.length})` : `读音勘误记录 (${state.pronunciationIssues.length})`}
          </h3>
          {state.pronunciationIssues.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn btn-sm" onClick={handleCopyIssues}>
                <Copy size={12} /> {isTrad ? '複製' : '复制'}
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={onClearIssues}>
                {isTrad ? '清空' : '清空'}
              </button>
            </div>
          )}
        </div>
        {state.pronunciationIssues.length === 0 ? (
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
            {isTrad
              ? '發現古音或生僻字讀音不準時，可在段落工具列點旗標圖示記錄，後續統一回填至校音表重生成音訊。'
              : '发现古音或生僻字读音不准时，可在段落工具栏点旗标图标记录，后续统一回填至校音表重生成音频。'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {state.pronunciationIssues.map((x) => (
              <div key={x.id} style={{ fontSize: '0.82rem', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-soft)' }}>
                <span className="badge" style={{ marginRight: 6 }}>vol-{String(x.volId).padStart(2, '0')} #{x.segId}</span>
                <span className="muted">{x.excerpt}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
