export type ScriptMode = 'simp' | 'trad';
export type ThemeMode = 'night' | 'paper';
export type NavTab = 'catalog' | 'reader' | 'cast' | 'notes';
export type FontSize = 'sm' | 'md' | 'lg' | 'xl';
export type SegmentType =
  | 'title'
  | 'opening-poem'
  | 'prologue'
  | 'narrative'
  | 'dialogue'
  | 'poem'
  | 'closing-poem'
  | 'commentary';

export type AmbienceId =
  | 'off'
  | 'rain'
  | 'wind'
  | 'brook'
  | 'guqin'
  | 'alpha'
  | 'brown'
  | 'pink'
  | 'ocean'
  | 'hearth'
  | 'bell';

export interface BiText {
  simp: string;
  trad: string;
}

export interface CatalogVolume {
  id: number;
  code: string;
  orderLabel: BiText;
  title: BiText;
  category: string;
  categoryLabel: BiText;
  status: 'ready' | 'planned';
  audioReady: boolean;
  recommendedAmbience: AmbienceId;
  estimatedMinutes: number | null;
  charCount: number | null;
  segmentCount: number | null;
  summary: BiText | null;
  leadCharacters: BiText[];
}

export interface CatalogData {
  version: string;
  totalVolumes: number;
  volumes: CatalogVolume[];
}

export interface NovelCharacter {
  id: string;
  name: BiText;
  role: BiText;
  desc: BiText;
  quote: BiText;
}

export interface PlotBeat {
  stage: BiText;
  title: BiText;
  detail: BiText;
}

export interface NovelGloss {
  term: string;
  pinyin?: string;
  meaning: BiText;
}

export interface NovelSegment {
  id: number;
  type: SegmentType;
  simp: string;
  trad: string;
  speaker: BiText | null;
  characterRefs: string[];
}

export interface ChapterData {
  id: number;
  code: string;
  title: BiText;
  orderLabel: BiText;
  category: string;
  categoryLabel: BiText;
  author: BiText;
  sourceNote: BiText;
  recommendedAmbience: AmbienceId;
  audioReady: boolean;
  charCount: number;
  estimatedMinutes: number;
  summary: BiText;
  characters: NovelCharacter[];
  plotBeats: PlotBeat[];
  glosses: NovelGloss[];
  segments: NovelSegment[];
}

export interface BookmarkNote {
  id: string;
  volId: number;
  volCode: string;
  volTitle: BiText;
  segId: number;
  excerpt: BiText;
  note: string;
  createdAt: number;
}

export interface PronunciationIssue {
  id: string;
  volId: number;
  segId: number;
  excerpt: string;
  voiceId: string;
  createdAt: number;
}

export interface VoicePackMeta {
  id: string;
  label: BiText;
  tag: BiText;
  desc: BiText;
  provider: string;
  voiceCode: string;
}

export interface VoicesManifest {
  version: string;
  defaultVoiceId: string;
  voices: VoicePackMeta[];
  chapters: Record<string, Record<string, { audioUrl: string; cuesUrl: string; durationMs: number }>>;
}

export interface ChapterCueItem {
  id: number;
  startMs: number;
  endMs: number;
}

export interface ChapterCues {
  volCode: string;
  voiceId: string;
  totalDurationMs: number;
  cues: ChapterCueItem[];
}

export interface ByokTtsConfig {
  baseUrl: string;
  model: string;
  voice: string;
  apiKey: string;
}

export type FocusLayout = 'scroll' | 'single';

export interface SleepTimerState {
  mode: 'off' | 'minutes' | 'time' | 'dual';
  endAt: number | null;
  label: string;
  countdownMinutes?: number;
  clockTime?: string;
  winner?: 'countdown' | 'clock';
  isTomorrow?: boolean;
}

export interface AppState {
  version: 4;
  theme: ThemeMode;
  script: ScriptMode;
  fontSize: FontSize;
  focusLayout?: FocusLayout;
  focusShowTrans?: boolean;
  autoFocusOnFirstVisit?: boolean;
  lastVolId: number;
  lastSegByVol: Record<number, number>;
  lastAudioTimeMsByVol: Record<number, number>;
  speechRate: number;
  voiceId: string;
  voiceVolume: number;
  ambienceId: AmbienceId;
  ambienceVolume: number;
  bookmarks: BookmarkNote[];
  byokTts?: ByokTtsConfig;
  pronunciationIssues: PronunciationIssue[];
  updatedAt: number;
}
