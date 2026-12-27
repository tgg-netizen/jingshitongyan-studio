import { useMemo, useState } from 'react';
import { BookOpen, Headphones, Play, Search, Sparkles } from 'lucide-react';
import type { CatalogData, CatalogVolume, ScriptMode } from '../types';

interface Props {
  catalog: CatalogData;
  script: ScriptMode;
  lastVolId: number;
  lastSegId: number;
  onOpenVolume: (volId: number, autoFocus?: boolean) => void;
}

export default function CatalogView({ catalog, script, lastVolId, lastSegId, onOpenVolume }: Props) {
  const isTrad = script === 'trad';
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('all');
  const [onlyReady, setOnlyReady] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of catalog.volumes) {
      if (!map.has(v.category)) map.set(v.category, v.categoryLabel[script]);
    }
    return Array.from(map.entries());
  }, [catalog.volumes, script]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.volumes.filter((v) => {
      if (onlyReady && v.status !== 'ready') return false;
      if (cat !== 'all' && v.category !== cat) return false;
      if (!q) return true;
      return (
        v.title.simp.toLowerCase().includes(q) ||
        v.title.trad.toLowerCase().includes(q) ||
        String(v.id).includes(q) ||
        (v.summary?.simp.toLowerCase().includes(q) ?? false)
      );
    });
  }, [catalog.volumes, query, cat, onlyReady]);

  const readyVols = useMemo(() => filtered.filter((v) => v.status === 'ready'), [filtered]);
  const plannedVols = useMemo(() => filtered.filter((v) => v.status === 'planned'), [filtered]);
  const lastVol = catalog.volumes.find((v) => v.id === lastVolId) || catalog.volumes[0];

  const renderCard = (v: CatalogVolume) => {
    const isReady = v.status === 'ready';
    return (
      <button
        key={v.id}
        type="button"
        className={`vol-card ${isReady ? 'ready' : 'planned'}`}
        onClick={() => isReady && onOpenVolume(v.id)}
        disabled={!isReady}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span className="faint" style={{ fontSize: '0.76rem' }}>{v.orderLabel[script]}</span>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            <span className="badge">{v.categoryLabel[script]}</span>
            {isReady ? (
              <span className="badge badge-ready">{isTrad ? '已上線' : '已上线'}</span>
            ) : (
              <span className="badge">{isTrad ? '待校勘' : '待校勘'}</span>
            )}
            {v.audioReady && (
              <span className="badge badge-audio">
                <Headphones size={10} /> {isTrad ? '有聲' : '有声'}
              </span>
            )}
          </div>
        </div>
        <div className="serif" style={{ fontSize: '1.08rem', fontWeight: 700, lineHeight: 1.4 }}>
          {v.title[script]}
        </div>
        {v.summary ? (
          <p className="muted" style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.55, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {v.summary[script]}
          </p>
        ) : (
          <span className="faint" style={{ fontSize: '0.78rem' }}>
            {isTrad ? '底本規劃中 · 遵循按卷懶載入架構' : '底本规划中 · 遵循按卷懒加载架构'}
          </span>
        )}
        {isReady && (
          <div className="faint" style={{ fontSize: '0.74rem', marginTop: 'auto', display: 'flex', justifyContent: 'space-between' }}>
            <span>{v.charCount ? `${v.charCount.toLocaleString()} ${isTrad ? '字' : '字'}` : ''}</span>
            <span>{v.estimatedMinutes ? `${isTrad ? '約' : '约'} ${v.estimatedMinutes} ${isTrad ? '分鐘' : '分钟'}` : ''}</span>
          </div>
        )}
      </button>
    );
  };

  return (
    <div>
      <section className="hero">
        <img src={`${import.meta.env.BASE_URL}og-cover.jpg`} alt="" className="hero-bg" />
        <div className="hero-overlay">
          <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-seal">{isTrad ? '明天啟四年 · 馮夢龍輯' : '明天启四年 · 冯梦龙辑'}</span>
            <span className="badge badge-ready">{isTrad ? '四十卷總目 · 首期三卷精選 MVP' : '四十卷总目 · 首期三卷精选 MVP'}</span>
          </div>
          <h1 className="hero-title">{isTrad ? '警世通言 · 燈下聽話' : '警世通言 · 灯下听话'}</h1>
          <p className="hero-desc">
            {isTrad
              ? '一盞檀木夜燈，一冊明代話本。按卷懶載入、入話詩典雅排版、十種純 Web Audio 助眠音景與跨天斷點續聽。'
              : '一盏檀木夜灯，一册明代话本。按卷懒加载、入话诗典雅排版、十种纯 Web Audio 助眠音景与跨天断点续听。'}
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={() => onOpenVolume(lastVol.id)}>
              <Play size={14} />
              {isTrad ? `續讀 ${lastVol.orderLabel.trad} · 第 ${lastSegId} 段` : `续读 ${lastVol.orderLabel.simp} · 第 ${lastSegId} 段`}
            </button>
            <button type="button" className="btn" style={{ background: 'rgba(20,16,13,0.72)', color: '#f6ecdd', borderColor: 'rgba(246,236,221,0.32)' }} onClick={() => onOpenVolume(lastVol.id, true)}>
              <Sparkles size={14} />
              {isTrad ? '睡前專注聽讀' : '睡前专注听读'}
            </button>
          </div>
        </div>
      </section>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 200, display: 'flex', alignItems: 'center' }}>
          <Search size={14} className="faint" style={{ position: 'absolute', left: 10, pointerEvents: 'none' }} />
          <input
            type="search"
            className="search-input"
            style={{ paddingLeft: 32 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isTrad ? '搜尋卷名、卷號或梗概…' : '搜索卷名、卷号或梗概…'}
          />
        </div>
        <button type="button" className={`chip ${onlyReady ? 'active' : ''}`} onClick={() => setOnlyReady((v) => !v)}>
          {isTrad ? '僅看已上線 (3)' : '仅看已上线 (3)'}
        </button>
      </div>

      <div className="filter-bar" style={{ marginTop: -8 }}>
        <button type="button" className={`chip ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>
          {isTrad ? `全部 (${catalog.totalVolumes})` : `全部 (${catalog.totalVolumes})`}
        </button>
        {categories.map(([key, label]) => (
          <button key={key} type="button" className={`chip ${cat === key ? 'active' : ''}`} onClick={() => setCat(key)}>
            {label}
          </button>
        ))}
      </div>

      {readyVols.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <h2 className="serif" style={{ fontSize: '1.08rem', margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <BookOpen size={16} color="var(--gold)" />
            {isTrad ? '首期精校上線（MVP 三卷）' : '首期精校上线（MVP 三卷）'}
          </h2>
          <div className="vol-grid">{readyVols.map(renderCard)}</div>
        </section>
      )}

      {plannedVols.length > 0 && (
        <section>
          <h2 className="serif muted" style={{ fontSize: '0.98rem', margin: '0 0 10px' }}>
            {isTrad ? `其餘卷目規劃中（共 ${plannedVols.length} 卷 · 金陵兼善堂四十卷總目）` : `其余卷目规划中（共 ${plannedVols.length} 卷 · 金陵兼善堂四十卷总目）`}
          </h2>
          <div className="vol-grid">{plannedVols.map(renderCard)}</div>
        </section>
      )}
    </div>
  );
}
