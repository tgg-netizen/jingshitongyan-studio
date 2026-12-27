import { BookMarked, Compass, Quote, Users } from 'lucide-react';
import type { ChapterData, ScriptMode } from '../types';

interface Props {
  chapter: ChapterData | null;
  script: ScriptMode;
  onGoReader: () => void;
}

export default function CastView({ chapter, script, onGoReader }: Props) {
  const isTrad = script === 'trad';
  if (!chapter) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 36 }}>
        <p className="muted">{isTrad ? '請先從「回目」選擇一卷已上線話本。' : '请先从「回目」选择一卷已上线话本。'}</p>
        <button type="button" className="btn btn-primary" onClick={onGoReader}>
          {isTrad ? '前往聽讀' : '前往听读'}
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <h2 className="serif" style={{ margin: 0, fontSize: '1.22rem' }}>
            {chapter.orderLabel[script]} · {chapter.title[script]}
          </h2>
          <span className="badge badge-ready">{chapter.categoryLabel[script]}</span>
        </div>
        <p className="muted" style={{ margin: 0, lineHeight: 1.75, fontSize: '0.94rem' }}>{chapter.summary[script]}</p>
      </section>

      <section>
        <h3 className="serif" style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '1.05rem' }}>
          <Users size={16} color="var(--gold)" />
          {isTrad ? '本卷主要人物' : '本卷主要人物'}
        </h3>
        <div className="cast-grid">
          {chapter.characters.map((ch) => (
            <div key={ch.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                <span className="serif" style={{ fontSize: '1.12rem', fontWeight: 700 }}>{ch.name[script]}</span>
                <span className="faint" style={{ fontSize: '0.75rem' }}>{ch.role[script]}</span>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.65 }}>{ch.desc[script]}</p>
              <div style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--gold-soft)', fontSize: '0.82rem', display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                <Quote size={13} color="var(--gold)" style={{ flexShrink: 0, marginTop: 3 }} />
                <span className="serif">{ch.quote[script]}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3 className="serif" style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '1.05rem' }}>
          <Compass size={16} color="var(--jade)" />
          {isTrad ? '情節脈絡（入話 · 起 · 承 · 轉 · 合）' : '情节脉络（入话 · 起 · 承 · 转 · 合）'}
        </h3>
        <div className="beat-list">
          {chapter.plotBeats.map((b, i) => (
            <div key={i} className="beat-row">
              <span className="badge badge-seal" style={{ justifyContent: 'center' }}>{b.stage[script]}</span>
              <div>
                <div className="serif" style={{ fontWeight: 700, marginBottom: 2 }}>{b.title[script]}</div>
                <div className="muted" style={{ fontSize: '0.84rem', lineHeight: 1.55 }}>{b.detail[script]}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3 className="serif" style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '1.05rem' }}>
          <BookMarked size={16} color="var(--gold)" />
          {isTrad ? '明代俗語與典故詞注' : '明代俗语与典故词注'}
        </h3>
        <div className="cast-grid">
          {chapter.glosses.map((g, i) => (
            <div key={i} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
                <strong className="serif">{g.term}</strong>
                {g.pinyin && <span className="faint" style={{ fontSize: '0.74rem' }}>{g.pinyin}</span>}
              </div>
              <div className="muted" style={{ fontSize: '0.82rem', lineHeight: 1.55 }}>{g.meaning[script]}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
