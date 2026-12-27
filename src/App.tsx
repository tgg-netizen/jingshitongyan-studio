import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignJustify,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Library,
  Maximize2,
  Minimize2,
  Moon,
  NotebookPen,
  Pause,
  Play,
  Square,
  Sun,
  Timer,
  Users,
} from 'lucide-react';
import type {
  AmbienceId,
  AppState,
  BookmarkNote,
  CatalogData,
  ChapterCues,
  ChapterData,
  NavTab,
  NovelSegment,
  SleepTimerState,
  VoicesManifest,
} from './types';
import { isFirstVisit, loadState, saveState } from './lib/storage';
import { createDualSleepTimer } from './lib/sleepTimer';
import { loadCatalog, loadChapter, loadChapterCues, loadVoicesManifest } from './lib/loader';
import { AMBIENCE_PRESETS, ambienceEngine } from './lib/ambience';
import CatalogView from './components/CatalogView';
import ReaderView from './components/ReaderView';
import CastView from './components/CastView';
import NotesView from './components/NotesView';
import MixerModal from './components/MixerModal';
import SleepTimerModal from './components/SleepTimerModal';

const FADE_MS = 8000;
const FONT_SIZE_CSS: Record<AppState['fontSize'], string> = {
  sm: '0.98rem',
  md: '1.08rem',
  lg: '1.2rem',
  xl: '1.34rem',
};

function formatMs(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function App() {
  const [firstVisitFlag] = useState<boolean>(() => isFirstVisit());
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<NavTab>(() => (firstVisitFlag ? 'reader' : 'catalog'));
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [chapter, setChapter] = useState<ChapterData | null>(null);
  const [voicesManifest, setVoicesManifest] = useState<VoicesManifest | null>(null);
  const [chapterCues, setChapterCues] = useState<ChapterCues | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [focusOpen, setFocusOpen] = useState<boolean>(() => firstVisitFlag);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [timer, setTimer] = useState<SleepTimerState>(() =>
    firstVisitFlag ? createDualSleepTimer(30, '23:30') : { mode: 'off', endAt: null, label: '' }
  );
  const [remainingMs, setRemainingMs] = useState<number | null>(() => {
    if (!firstVisitFlag) return null;
    const t0 = createDualSleepTimer(30, '23:30');
    return t0.endAt ? t0.endAt - Date.now() : null;
  });
  const [toast, setToast] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const focusScrollRef = useRef<HTMLDivElement | null>(null);
  const hasFocusScrolledRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const stateRef = useRef(state);
  const playingRef = useRef(isPlaying);
  const chapterRef = useRef(chapter);
  const stopFlagRef = useRef(false);

  const isTrad = state.script === 'trad';
  const activeVolCode = `vol-${String(state.lastVolId).padStart(2, '0')}`;
  const activeSegId = state.lastSegByVol[state.lastVolId] || 1;
  const activePack = voicesManifest?.chapters?.[activeVolCode]?.[state.voiceId] || null;
  const activeAmbLabel = AMBIENCE_PRESETS.find((p) => p.id === state.ambienceId)?.label[state.script] || null;
  const loadingChapter = !chapter || chapter.code !== activeVolCode;
  const effectiveCues = activePack && chapterCues?.volCode === activeVolCode ? chapterCues : null;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    chapterRef.current = chapter;
  }, [chapter]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  // Theme, lang, title & font size CSS var
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.lang = isTrad ? 'zh-Hant' : 'zh-CN';
    document.title = isTrad ? '警世通言 · 燈下聽話' : '警世通言 · 灯下听话';
    document.documentElement.style.setProperty('--reader-font-size', FONT_SIZE_CSS[state.fontSize]);
  }, [state.theme, state.script, state.fontSize, isTrad]);

  // Initial catalog & voices manifest load
  useEffect(() => {
    loadCatalog().then(setCatalog).catch(() => showToast('目录加载失败'));
    loadVoicesManifest().then(setVoicesManifest).catch(() => {});
  }, [showToast]);

  // Lazy load active chapter
  useEffect(() => {
    let cancelled = false;
    loadChapter(activeVolCode)
      .then((data) => {
        if (!cancelled) setChapter(data);
      })
      .catch(() => {
        if (!cancelled) showToast(isTrad ? '本卷載入失敗' : '本卷加载失败');
      });
    return () => {
      cancelled = true;
    };
  }, [activeVolCode, isTrad, showToast]);

  // Load cues when an offline chapter pack exists
  useEffect(() => {
    if (!activePack) return;
    let cancelled = false;
    loadChapterCues(activePack.cuesUrl).then((c) => {
      if (!cancelled) setChapterCues(c);
    });
    return () => {
      cancelled = true;
    };
  }, [activePack]);

  // Sync ambience engine volume & sound
  useEffect(() => {
    ambienceEngine.setVolume(state.ambienceVolume);
  }, [state.ambienceVolume]);

  useEffect(() => {
    if (state.ambienceId === 'off') {
      ambienceEngine.stop();
      return;
    }
    const wake = () => {
      ambienceEngine.start(state.ambienceId, stateRef.current.ambienceVolume);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [state.ambienceId]);

  // Sync voice volume & playback rate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = state.voiceVolume;
      audioRef.current.playbackRate = state.speechRate;
    }
  }, [state.voiceVolume, state.speechRate]);

  // Screen Wake Lock during Focus Mode
  useEffect(() => {
    if (!focusOpen) {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
      hasFocusScrolledRef.current = false;
      return;
    }
    const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request('screen').then((lock) => {
      wakeLockRef.current = lock;
    }).catch(() => {});
    return () => {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, [focusOpen]);

  // Center active segment in FocusOverlay immediately on open, smoothly on change
  useEffect(() => {
    if (!focusOpen || !chapter) return;
    const container = focusScrollRef.current;
    const el = document.getElementById(`focus-seg-${activeSegId}`);
    if (!container || !el) return;
    const top = Math.max(0, el.offsetTop - container.clientHeight / 2 + el.offsetHeight / 2);
    container.scrollTo({ top, behavior: hasFocusScrolledRef.current ? 'smooth' : 'auto' });
    hasFocusScrolledRef.current = true;
  }, [focusOpen, activeSegId, chapter]);

  const stopPlayback = useCallback(() => {
    stopFlagRef.current = true;
    audioRef.current?.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
  }, []);

  const speakSegmentFallback = useCallback(function speak(segId: number) {
    const ch = chapterRef.current;
    if (!ch || !('speechSynthesis' in window)) {
      showToast(isTrad ? '目前裝置不支援語音朗讀' : '当前设备不支持语音朗读');
      setIsPlaying(false);
      return;
    }
    const seg = ch.segments.find((s) => s.id === segId);
    if (!seg) {
      setIsPlaying(false);
      return;
    }
    stopFlagRef.current = false;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(seg[stateRef.current.script].replace(/\n/g, '，'));
    utter.lang = stateRef.current.script === 'trad' ? 'zh-TW' : 'zh-CN';
    utter.rate = stateRef.current.speechRate;
    utter.volume = stateRef.current.voiceVolume;
    utter.onend = () => {
      if (stopFlagRef.current || !playingRef.current) return;
      const next = ch.segments.find((s) => s.id === segId + 1);
      if (next) {
        updateState((prev) => ({
          ...prev,
          lastSegByVol: { ...prev.lastSegByVol, [ch.id]: next.id },
        }));
        speak(next.id);
      } else {
        setIsPlaying(false);
        showToast(isTrad ? '本卷已讀畢' : '本卷已读毕');
      }
    };
    utter.onerror = () => {
      setIsPlaying(false);
    };
    window.speechSynthesis.speak(utter);
    setIsPlaying(true);
  }, [isTrad, showToast, updateState]);

  const startFromSegment = useCallback((segId: number) => {
    if (activePack && audioRef.current) {
      const cue = effectiveCues?.cues.find((c) => c.id === segId);
      if (cue) audioRef.current.currentTime = cue.startMs / 1000;
      audioRef.current.playbackRate = stateRef.current.speechRate;
      audioRef.current.volume = stateRef.current.voiceVolume;
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {
        showToast(isTrad ? '輕觸播放按鈕以開始朗誦' : '轻触播放按钮以开始朗诵');
        setIsPlaying(false);
      });
    } else {
      speakSegmentFallback(segId);
    }
  }, [activePack, effectiveCues, isTrad, showToast, speakSegmentFallback]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startFromSegment(activeSegId);
    }
  }, [activeSegId, isPlaying, startFromSegment, stopPlayback]);

  // Sleep Timer with synchronized 8s fade-out on BOTH voice and ambience
  useEffect(() => {
    if (timer.mode === 'off' || !timer.endAt) {
      ambienceEngine.setFadeMultiplier(1);
      if (audioRef.current) audioRef.current.volume = stateRef.current.voiceVolume;
      return;
    }
    const id = window.setInterval(() => {
      const left = (timer.endAt || 0) - Date.now();
      if (left <= 0) {
        stopPlayback();
        ambienceEngine.setFadeMultiplier(1);
        updateState((prev) => ({ ...prev, ambienceId: 'off' }));
        setTimer({ mode: 'off', endAt: null, label: '' });
        setRemainingMs(null);
        showToast(isTrad ? `定時已到，已保存至第 ${activeSegId} 段，祝好夢` : `定时已到，已保存至第 ${activeSegId} 段，祝好梦`);
        return;
      }
      setRemainingMs(left);
      const mult = left < FADE_MS ? Math.max(0, left / FADE_MS) : 1;
      ambienceEngine.setFadeMultiplier(mult);
      if (audioRef.current) audioRef.current.volume = stateRef.current.voiceVolume * mult;
    }, 500);
    return () => window.clearInterval(id);
  }, [timer, activeSegId, isTrad, showToast, stopPlayback, updateState]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusOpen) setFocusOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusOpen]);

  const handleOpenVolume = (volId: number, autoFocus = false) => {
    if (volId !== state.lastVolId) stopPlayback();
    updateState((prev) => ({ ...prev, lastVolId: volId }));
    setTab('reader');
    if (autoFocus) setFocusOpen(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectSegment = (seg: NovelSegment, play = false) => {
    updateState((prev) => ({
      ...prev,
      lastSegByVol: { ...prev.lastSegByVol, [state.lastVolId]: seg.id },
    }));
    if (play) startFromSegment(seg.id);
  };

  const handleBookmark = (seg: NovelSegment, note: string) => {
    if (!chapter) return;
    const item: BookmarkNote = {
      id: `${Date.now()}`,
      volId: chapter.id,
      volCode: chapter.code,
      volTitle: chapter.title,
      segId: seg.id,
      excerpt: {
        simp: seg.simp.slice(0, 120),
        trad: seg.trad.slice(0, 120),
      },
      note,
      createdAt: Date.now(),
    };
    updateState((prev) => ({ ...prev, bookmarks: [item, ...prev.bookmarks] }));
    showToast(isTrad ? '已收錄至書摘' : '已收录至书摘');
  };

  const handleFlagPronunciation = (seg: NovelSegment) => {
    updateState((prev) => ({
      ...prev,
      pronunciationIssues: [
        {
          id: `${Date.now()}`,
          volId: state.lastVolId,
          segId: seg.id,
          excerpt: seg[state.script].slice(0, 60),
          voiceId: state.voiceId,
          createdAt: Date.now(),
        },
        ...prev.pronunciationIssues,
      ],
    }));
    showToast(isTrad ? `已記錄第 ${seg.id} 段讀音勘誤` : `已记录第 ${seg.id} 段读音勘误`);
  };

  const handleStepSeg = (delta: number) => {
    if (!chapter) return;
    const next = Math.max(1, Math.min(chapter.segments.length, activeSegId + delta));
    updateState((prev) => ({
      ...prev,
      lastSegByVol: { ...prev.lastSegByVol, [chapter.id]: next },
    }));
    if (isPlaying) startFromSegment(next);
  };

  const currentSeg = useMemo(
    () => chapter?.segments.find((s) => s.id === activeSegId) || chapter?.segments[0] || null,
    [chapter, activeSegId]
  );

  const remainingText = timer.mode !== 'off' && remainingMs !== null ? formatMs(remainingMs) : null;

  return (
    <div className="app-shell">
      {activePack && (
        <audio
          ref={audioRef}
          src={activePack.audioUrl.startsWith('/') ? `${import.meta.env.BASE_URL}${activePack.audioUrl.slice(1)}` : activePack.audioUrl}
          preload="metadata"
          onLoadedMetadata={() => {
            const savedMs = stateRef.current.lastAudioTimeMsByVol[stateRef.current.lastVolId];
            if (savedMs && audioRef.current) audioRef.current.currentTime = savedMs / 1000;
          }}
          onTimeUpdate={() => {
            const el = audioRef.current;
            if (!el || !chapterRef.current) return;
            const ms = el.currentTime * 1000;
            if (effectiveCues) {
              const hit = effectiveCues.cues.find((c) => ms >= c.startMs && ms < c.endMs);
              if (hit && hit.id !== (stateRef.current.lastSegByVol[chapterRef.current.id] || 1)) {
                updateState((prev) => ({
                  ...prev,
                  lastSegByVol: { ...prev.lastSegByVol, [chapterRef.current!.id]: hit.id },
                  lastAudioTimeMsByVol: { ...prev.lastAudioTimeMsByVol, [chapterRef.current!.id]: Math.round(ms) },
                }));
              }
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            showToast(isTrad ? '本卷有聲書已播畢' : '本卷有声书已播毕');
          }}
        />
      )}

      <header className="topbar">
        <div className="brand" onClick={() => setTab('catalog')}>
          <div className="seal">警</div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">{isTrad ? '警世通言 · 燈下聽話' : '警世通言 · 灯下听话'}</div>
            <div className="brand-sub">{isTrad ? '馮夢龍 · 四十卷總目' : '冯梦龙 · 四十卷总目'}</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="主导航">
          <button type="button" className={`nav-tab ${tab === 'catalog' ? 'active' : ''}`} onClick={() => setTab('catalog')}>
            <Library size={14} /> {isTrad ? '回目' : '回目'}
          </button>
          <button type="button" className={`nav-tab ${tab === 'reader' ? 'active' : ''}`} onClick={() => setTab('reader')}>
            <BookOpen size={14} /> {isTrad ? '聽讀' : '听读'}
          </button>
          <button type="button" className={`nav-tab ${tab === 'cast' ? 'active' : ''}`} onClick={() => setTab('cast')}>
            <Users size={14} /> {isTrad ? '人物' : '人物'}
          </button>
          <button type="button" className={`nav-tab ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')}>
            <NotebookPen size={14} /> {isTrad ? '書摘' : '书摘'}
          </button>
        </nav>

        <div className="top-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => updateState((p) => ({ ...p, script: p.script === 'simp' ? 'trad' : 'simp' }))}
            title={isTrad ? '切換簡體' : '切换繁体'}
          >
            {isTrad ? '簡' : '繁'}
          </button>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={() => updateState((p) => ({ ...p, theme: p.theme === 'night' ? 'paper' : 'night' }))}
            title={state.theme === 'night' ? '宣纸日间' : '檀木夜灯'}
          >
            {state.theme === 'night' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      <main>
        {tab === 'catalog' && catalog && (
          <CatalogView
            catalog={catalog}
            script={state.script}
            lastVolId={state.lastVolId}
            lastSegId={activeSegId}
            onOpenVolume={handleOpenVolume}
          />
        )}
        {tab === 'reader' && (
          loadingChapter ? (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              <p className="muted">{isTrad ? '正在按卷載入話本…' : '正在按卷加载话本…'}</p>
            </div>
          ) : chapter ? (
            <ReaderView
              chapter={chapter}
              script={state.script}
              activeSegId={activeSegId}
              isPlaying={isPlaying}
              fontSize={state.fontSize}
              ambienceId={state.ambienceId}
              onChangeFontSize={(fontSize) => updateState((p) => ({ ...p, fontSize }))}
              onSelectSegment={handleSelectSegment}
              onBookmark={handleBookmark}
              onFlagPronunciation={handleFlagPronunciation}
              onApplyAmbience={(id) => updateState((p) => ({ ...p, ambienceId: id }))}
              onEnterFocus={() => setFocusOpen(true)}
              onGoCast={() => setTab('cast')}
            />
          ) : null
        )}
        {tab === 'cast' && (
          <CastView chapter={chapter} script={state.script} onGoReader={() => setTab('reader')} />
        )}
        {tab === 'notes' && (
          <NotesView
            state={state}
            script={state.script}
            onJumpToBookmark={(b) => {
              updateState((prev) => ({
                ...prev,
                lastVolId: b.volId,
                lastSegByVol: { ...prev.lastSegByVol, [b.volId]: b.segId },
              }));
              setTab('reader');
            }}
            onDeleteBookmark={(id) => updateState((prev) => ({ ...prev, bookmarks: prev.bookmarks.filter((x) => x.id !== id) }))}
            onClearIssues={() => updateState((prev) => ({ ...prev, pronunciationIssues: [] }))}
            onToast={showToast}
          />
        )}
      </main>

      <div className="player-dock">
        <div className="player-inner">
          <div className="player-info">
            <div className="serif" style={{ fontSize: '0.88rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {chapter ? `${chapter.orderLabel[state.script]} · ${chapter.title[state.script]}` : '警世通言'}
            </div>
            <div className="faint" style={{ fontSize: '0.73rem' }}>
              {`第 ${activeSegId} / ${chapter?.segments.length || '-'} 段`}
              {remainingText ? ` · ⏱ ${remainingText}` : ''}
            </div>
          </div>

          <div className="player-controls">
            <button type="button" className="btn btn-icon btn-sm" onClick={() => handleStepSeg(-1)} aria-label="上一段">
              <ChevronLeft size={15} />
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={togglePlay}>
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isPlaying ? (isTrad ? '暫停' : '暂停') : (isTrad ? '聽書' : '听书')}
            </button>
            <button type="button" className="btn btn-icon btn-sm" onClick={() => handleStepSeg(1)} aria-label="下一段">
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => updateState((p) => ({ ...p, speechRate: p.speechRate >= 1.2 ? 0.8 : Number((p.speechRate + 0.15).toFixed(2)) }))}
            >
              {state.speechRate.toFixed(2).replace(/\.?0+$/, '')}x
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setMixerOpen(true)}>
              <CloudRain size={13} />
              {activeAmbLabel || (isTrad ? '音色/背景' : '音色/背景')}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setTimerOpen(true)}>
              <Timer size={13} />
              {remainingText || (isTrad ? '定時' : '定时')}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setFocusOpen(true)} title={isTrad ? '全螢幕專注' : '全屏专注'}>
              <Maximize2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {focusOpen && chapter && (
        <div className="focus-overlay" role="dialog" aria-modal="true" aria-label={isTrad ? '睡前專注閱讀' : '睡前专注阅读'}>
          <div className="focus-head">
            <span className="serif" style={{ fontWeight: 700, fontSize: '0.96rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {chapter.orderLabel[state.script]} · {chapter.title[state.script]}
            </span>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => updateState((p) => ({ ...p, focusLayout: (p.focusLayout || 'scroll') === 'scroll' ? 'single' : 'scroll' }))}
              >
                {(state.focusLayout || 'scroll') === 'scroll' ? <Square size={12} /> : <AlignJustify size={12} />}
                {(state.focusLayout || 'scroll') === 'scroll' ? (isTrad ? '單段' : '单段') : (isTrad ? '卷軸' : '卷轴')}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setMixerOpen(true)}>
                <CloudRain size={13} /> {activeAmbLabel || (isTrad ? '音景' : '音景')}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setFocusOpen(false);
                  updateState((p) => ({ ...p, autoFocusOnFirstVisit: false }));
                }}
              >
                <Minimize2 size={13} /> {isTrad ? '退出' : '退出'}
              </button>
            </div>
          </div>

          <div className="focus-scroll" ref={focusScrollRef}>
            <div className="focus-inner">
              {((state.focusLayout || 'scroll') === 'single' ? (currentSeg ? [currentSeg] : []) : chapter.segments).map((seg) => {
                const isPoem = seg.type === 'opening-poem' || seg.type === 'closing-poem' || seg.type === 'poem';
                const isAct = seg.id === activeSegId;
                const matchedGlosses = isAct && state.focusShowTrans
                  ? chapter.glosses.filter((g) => seg.simp.includes(g.term) || seg.trad.includes(g.term))
                  : [];
                const showHint = isAct && state.focusShowTrans;
                return (
                  <div
                    key={seg.id}
                    id={`focus-seg-${seg.id}`}
                    className={`seg-block ${isAct ? 'active' : ''}`}
                    style={{ opacity: isAct ? 1 : 0.62, cursor: 'pointer' }}
                    onClick={() => handleSelectSegment(seg, isPlaying)}
                  >
                    <p className={isPoem ? 'seg-poem' : 'seg-prose'} style={{ fontSize: `calc(${FONT_SIZE_CSS[state.fontSize]} * 1.12)` }}>
                      {seg[state.script]}
                    </p>
                    {showHint && (matchedGlosses.length > 0 || seg.id === 1) && (
                      <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: 'var(--gold-soft)', fontSize: '0.8rem', lineHeight: 1.55, color: 'var(--ink-dim)' }}>
                        {seg.id === 1 && <div><strong className="serif">{isTrad ? '提要：' : '提要：'}</strong>{chapter.summary[state.script]}</div>}
                        {matchedGlosses.map((g) => (
                          <div key={g.term} style={{ marginTop: seg.id === 1 ? 4 : 0 }}>
                            <strong className="serif">{g.term}</strong>
                            {g.pinyin ? <span className="faint" style={{ marginLeft: 6 }}>{g.pinyin}</span> : null}
                            ：{g.meaning[state.script]}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="focus-foot">
            <button type="button" className="btn btn-icon" onClick={() => handleStepSeg(-1)} aria-label="上一段">
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="play-fab"
              onClick={() => {
                if (state.ambienceId !== 'off') ambienceEngine.start(state.ambienceId, state.ambienceVolume);
                togglePlay();
              }}
              aria-label={isPlaying ? '暂停' : '播放'}
            >
              {isPlaying ? <Pause size={22} /> : <Play size={22} />}
            </button>
            <button type="button" className="btn btn-icon" onClick={() => handleStepSeg(1)} aria-label="下一段">
              <ChevronRight size={18} />
            </button>
            <select
              className="btn btn-sm"
              style={{ padding: '5px 8px' }}
              value={state.speechRate}
              onChange={(e) => updateState((p) => ({ ...p, speechRate: Number(e.target.value) }))}
              aria-label="倍速"
            >
              <option value={0.75}>0.75x</option>
              <option value={0.9}>0.9x</option>
              <option value={1.0}>1.0x</option>
              <option value={1.15}>1.15x</option>
              <option value={1.3}>1.3x</option>
            </select>
            <button
              type="button"
              className={`btn btn-sm ${state.focusShowTrans ? 'btn-primary' : ''}`}
              onClick={() => updateState((p) => ({ ...p, focusShowTrans: !p.focusShowTrans }))}
            >
              {isTrad ? '譯' : '译'}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setTimerOpen(true)}>
              <Timer size={14} /> {remainingText || (isTrad ? '定時' : '定时')}
            </button>
          </div>
        </div>
      )}

      <MixerModal
        open={mixerOpen}
        script={state.script}
        voicesManifest={voicesManifest}
        activeVolCode={activeVolCode}
        voiceId={state.voiceId}
        voiceVolume={state.voiceVolume}
        ambienceId={state.ambienceId}
        ambienceVolume={state.ambienceVolume}
        byokTts={state.byokTts}
        sampleText={currentSeg?.[state.script] || chapter?.title[state.script] || '警世通言'}
        issues={state.pronunciationIssues}
        onSelectVoice={(voiceId) => {
          updateState((p) => ({ ...p, voiceId }));
          showToast(isTrad ? `已切換音色：${voiceId}` : `已切换音色：${voiceId}`);
        }}
        onVoiceVolumeChange={(voiceVolume) => updateState((p) => ({ ...p, voiceVolume }))}
        onSelectAmbience={(ambienceId: AmbienceId) => {
          updateState((p) => ({ ...p, ambienceId }));
          ambienceEngine.start(ambienceId, state.ambienceVolume);
        }}
        onAmbienceVolumeChange={(ambienceVolume) => updateState((p) => ({ ...p, ambienceVolume }))}
        onSaveByok={(byokTts) => updateState((p) => ({ ...p, byokTts }))}
        onClearIssues={() => updateState((p) => ({ ...p, pronunciationIssues: [] }))}
        onToast={showToast}
        onClose={() => setMixerOpen(false)}
      />

      <SleepTimerModal
        open={timerOpen}
        script={state.script}
        timer={timer}
        remainingText={remainingText}
        onSetMinutes={(min) => {
          setRemainingMs(min * 60000);
          setTimer({ mode: 'minutes', endAt: Date.now() + min * 60000, label: `${min}m` });
          showToast(isTrad ? `已設定 ${min} 分鐘後漸隱停止` : `已设定 ${min} 分钟后渐隐停止`);
        }}
        onSetClockTime={(hhmm) => {
          const [hh, mm] = hhmm.split(':').map(Number);
          const target = new Date();
          target.setHours(hh, mm, 0, 0);
          let nextDay = false;
          if (target.getTime() <= Date.now()) {
            target.setDate(target.getDate() + 1);
            nextDay = true;
          }
          setRemainingMs(target.getTime() - Date.now());
          setTimer({ mode: 'time', endAt: target.getTime(), label: hhmm });
          showToast(
            isTrad
              ? `已設定 ${nextDay ? '明日 ' : ''}${hhmm} 漸隱停止`
              : `已设定 ${nextDay ? '明日 ' : ''}${hhmm} 渐隐停止`
          );
        }}
        onSetDual={(min, hhmm) => {
          const next = createDualSleepTimer(min, hhmm);
          setRemainingMs((next.endAt || Date.now()) - Date.now());
          setTimer(next);
          showToast(
            isTrad
              ? `已設定雙保險：${min} 分鐘 / ${next.isTomorrow ? '明日 ' : ''}${next.clockTime} 先到停止`
              : `已设定双保险：${min} 分钟 / ${next.isTomorrow ? '明日 ' : ''}${next.clockTime} 先到停止`
          );
        }}
        onCancel={() => {
          setRemainingMs(null);
          setTimer({ mode: 'off', endAt: null, label: '' });
          ambienceEngine.setFadeMultiplier(1);
          showToast(isTrad ? '已取消睡眠定時' : '已取消睡眠定时');
        }}
        onClose={() => setTimerOpen(false)}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
