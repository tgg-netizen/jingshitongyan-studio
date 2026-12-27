import { useState } from 'react';
import { Bookmark, BookOpen, Flag, Maximize2, Play, Sparkles, Volume2 } from 'lucide-react';
import type { AmbienceId, ChapterData, FontSize, NovelSegment, ScriptMode } from '../types';
import { AMBIENCE_PRESETS } from '../lib/ambience';

interface Props {
  chapter: ChapterData;
  script: ScriptMode;
  activeSegId: number;
  isPlaying: boolean;
  fontSize: FontSize;
  ambienceId: AmbienceId;
  onChangeFontSize: (s: FontSize) => void;
  onSelectSegment: (seg: NovelSegment, play?: boolean) => void;
  onBookmark: (seg: NovelSegment, note: string) => void;
  onFlagPronunciation: (seg: NovelSegment) => void;
  onApplyAmbience: (id: AmbienceId) => void;
  onEnterFocus: () => void;
  onGoCast: () => void;
}

const FONT_SIZE_ORDER: { key: FontSize; simp: string; trad: string }[] = [
  { key: 'sm', simp: '小', trad: '小' },
  { key: 'md', simp: '中', trad: '中' },
  { key: 'lg', simp: '大', trad: '大' },
  { key: 'xl', simp: '特大', trad: '特大' },
];

export default function ReaderView({
  chapter,
  script,
  activeSegId,
  isPlaying,
  fontSize,
  ambienceId,
  onChangeFontSize,
  onSelectSegment,
  onBookmark,
  onFlagPronunciation,
  onApplyAmbience,
  onEnterFocus,
  onGoCast,
}: Props) {
  const isTrad = script === 'trad';
  const [selectedGloss, setSelectedGloss] = useState<string | null>(null);
  const [noteSegId, setNoteSegId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const recAmb = AMBIENCE_PRESETS.find((p) => p.id === chapter.recommendedAmbience);

  return (
    <div className="reader-layout">
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div className="faint" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
              {chapter.orderLabel[script]} · {chapter.author[script]} · {chapter.categoryLabel[script]}
            </div>
            <h1 className="serif" style={{ margin: 0, fontSize: 'clamp(1.3rem, 2.8vw, 1.7rem)' }}>
              {chapter.title[script]}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={onGoCast}>
              <BookOpen size={13} />
              {isTrad ? '人物與脈絡' : '人物与脉络'}
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={onEnterFocus}>
              <Maximize2 size={13} />
              {isTrad ? '睡前專注' : '睡前专注'}
            </button>
          </div>
        </div>
        <p className="muted" style={{ margin: '10px 0 0', fontSize: '0.86rem', lineHeight: 1.65 }}>
          {chapter.summary[script]}
        </p>
        {recAmb && (
          <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm"
              style={ambienceId === recAmb.id ? { borderColor: 'var(--jade)', background: 'var(--jade-soft)', color: 'var(--jade)' } : undefined}
              onClick={() => onApplyAmbience(ambienceId === recAmb.id ? 'off' : recAmb.id)}
            >
              <Sparkles size={12} />
              {isTrad ? `推薦伴聽：${recAmb.label.trad}` : `推荐伴听：${recAmb.label.simp}`}
            </button>
            <span className="faint" style={{ fontSize: '0.75rem' }}>
              {chapter.charCount.toLocaleString()} {isTrad ? '字' : '字'} · {chapter.segments.length} {isTrad ? '段' : '段'} · {isTrad ? '約' : '约'} {chapter.estimatedMinutes} {isTrad ? '分鐘' : '分钟'}
            </span>
          </div>
        )}
      </div>

      <div className="reader-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="faint" style={{ fontSize: '0.78rem' }}>{isTrad ? '字級' : '字号'}</span>
          {FONT_SIZE_ORDER.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`btn btn-sm ${fontSize === item.key ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onChangeFontSize(item.key)}
            >
              {item[script]}
            </button>
          ))}
        </div>
        <div className="faint" style={{ fontSize: '0.76rem' }}>
          {chapter.audioReady
            ? isTrad
              ? '點擊任意段落跳轉有聲朗誦'
              : '点击任意段落跳转有声朗诵'
            : isTrad
              ? '本卷暫用瀏覽器語音朗讀，可藉 CLI 生成離線 MP3'
              : '本卷暂用浏览器语音朗读，可借 CLI 生成离线 MP3'}
        </div>
      </div>

      {chapter.glosses.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className="faint" style={{ fontSize: '0.75rem' }}>{isTrad ? '詞注：' : '词注：'}</span>
            {chapter.glosses.map((g) => (
              <button
                key={g.term}
                type="button"
                className={`gloss-chip ${selectedGloss === g.term ? 'active' : ''}`}
                onClick={() => setSelectedGloss((prev) => (prev === g.term ? null : g.term))}
              >
                {g.term}
              </button>
            ))}
          </div>
          {selectedGloss && (() => {
            const found = chapter.glosses.find((g) => g.term === selectedGloss);
            if (!found) return null;
            return (
              <div style={{ marginTop: 8, padding: '10px 14px', borderRadius: 10, background: 'var(--gold-soft)', border: '1px solid var(--border-strong)', fontSize: '0.84rem', lineHeight: 1.6 }}>
                <strong className="serif">{found.term}</strong>
                {found.pinyin && <span className="faint" style={{ marginLeft: 8 }}>{found.pinyin}</span>}
                <div style={{ marginTop: 2 }}>{found.meaning[script]}</div>
              </div>
            );
          })()}
        </div>
      )}

      <div>
        {chapter.segments.map((seg) => {
          const isActive = seg.id === activeSegId;
          const isPoem = seg.type === 'opening-poem' || seg.type === 'closing-poem' || seg.type === 'poem';
          const isPrologue = seg.type === 'prologue';
          return (
            <article key={seg.id} id={`seg-${seg.id}`} className={`seg-block ${isActive ? 'active' : ''}`}>
              {isPoem && (
                <div className="seg-poem-label">
                  {seg.type === 'opening-poem'
                    ? isTrad ? '— 入話詩詞 —' : '— 入话诗词 —'
                    : seg.type === 'closing-poem'
                      ? isTrad ? '— 贊詩結語 —' : '— 赞诗结语 —'
                      : isTrad ? '— 詩詞 —' : '— 诗词 —'}
                </div>
              )}

              <p
                className={isPoem ? 'seg-poem' : isPrologue ? 'seg-prologue' : 'seg-prose'}
                onClick={() => onSelectSegment(seg, false)}
              >
                {seg[script]}
              </p>

              <div className="seg-meta">
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="faint" style={{ fontSize: '0.72rem' }}>#{seg.id}</span>
                  {seg.speaker && (
                    <span className="badge" style={{ fontSize: '0.7rem' }}>{seg.speaker[script]}</span>
                  )}
                  {isActive && isPlaying && (
                    <span className="badge badge-audio">
                      <Volume2 size={10} /> {isTrad ? '朗誦中' : '朗诵中'}
                    </span>
                  )}
                </div>
                <div className="seg-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onSelectSegment(seg, true)}
                    title={isTrad ? '從此段開始朗讀' : '从此段开始朗读'}
                  >
                    <Play size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      setNoteSegId(noteSegId === seg.id ? null : seg.id);
                      setNoteDraft('');
                    }}
                    title={isTrad ? '書籤與批註' : '书签与批注'}
                  >
                    <Bookmark size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onFlagPronunciation(seg)}
                    title={isTrad ? '標錯讀音' : '标错读音'}
                  >
                    <Flag size={12} />
                  </button>
                </div>
              </div>

              {noteSegId === seg.id && (
                <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    className="field"
                    style={{ flex: 1, minWidth: 180 }}
                    placeholder={isTrad ? '寫下心得批註（可留空直接收藏）…' : '写下心得批注（可留空直接收藏）…'}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      onBookmark(seg, noteDraft.trim());
                      setNoteSegId(null);
                      setNoteDraft('');
                    }}
                  >
                    {isTrad ? '儲存書摘' : '保存书摘'}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 22, fontSize: '0.8rem' }}>
        <span className="muted">{chapter.sourceNote[script]}</span>
      </div>
    </div>
  );
}
