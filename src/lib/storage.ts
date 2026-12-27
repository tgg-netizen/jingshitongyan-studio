import type { AppState } from '../types';

export const STORAGE_KEY = 'classics_jingshitongyan_v4';

export function isFirstVisit(): boolean {
  try {
    return !localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

export const DEFAULT_STATE: AppState = {
  version: 4,
  theme: 'night',
  script: 'simp',
  fontSize: 'md',
  focusLayout: 'scroll',
  focusShowTrans: true,
  autoFocusOnFirstVisit: true,
  lastVolId: 1,
  lastSegByVol: { 1: 1 },
  lastAudioTimeMsByVol: {},
  speechRate: 0.75,
  voiceId: 'xiaoxiao',
  voiceVolume: 0.9,
  ambienceId: 'guqin',
  ambienceVolume: 0.75,
  bookmarks: [],
  pronunciationIssues: [],
  updatedAt: Date.now(),
};

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      version: 4,
      focusLayout: parsed.focusLayout === 'single' ? 'single' : 'scroll',
      focusShowTrans: typeof parsed.focusShowTrans === 'boolean' ? parsed.focusShowTrans : false,
      autoFocusOnFirstVisit: typeof parsed.autoFocusOnFirstVisit === 'boolean' ? parsed.autoFocusOnFirstVisit : false,
      lastSegByVol: parsed.lastSegByVol || { 1: 1 },
      lastAudioTimeMsByVol: parsed.lastAudioTimeMsByVol || {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      pronunciationIssues: Array.isArray(parsed.pronunciationIssues) ? parsed.pronunciationIssues : [],
      voiceId: parsed.voiceId || 'yunyang',
      voiceVolume: typeof parsed.voiceVolume === 'number' ? parsed.voiceVolume : 1.0,
      ambienceId: parsed.ambienceId || 'off',
      ambienceVolume: typeof parsed.ambienceVolume === 'number' ? parsed.ambienceVolume : 0.22,
      speechRate: typeof parsed.speechRate === 'number' ? parsed.speechRate : 0.95,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state: AppState): void {
  try {
    const next: AppState = { ...state, updatedAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function exportBookmarksMarkdown(state: AppState): string {
  const isTrad = state.script === 'trad';
  const lines = [
    isTrad ? '# 《警世通言·燈下聽話》書摘筆記' : '# 《警世通言·灯下听话》书摘笔记',
    '',
    `> ${isTrad ? '匯出時間' : '导出时间'}：${new Date().toLocaleString()}`,
    '',
  ];
  for (const b of state.bookmarks) {
    lines.push(`## ${b.volTitle[state.script]} · #${b.segId}`);
    lines.push(`> ${b.excerpt[state.script]}`);
    if (b.note) {
      lines.push('');
      lines.push(`**${isTrad ? '批註' : '批注'}**：${b.note}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
