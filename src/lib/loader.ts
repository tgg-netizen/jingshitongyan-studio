import type { ByokTtsConfig, CatalogData, ChapterCues, ChapterData, VoicesManifest } from '../types';

const chapterCache = new Map<string, ChapterData>();
const cuesCache = new Map<string, ChapterCues>();
let catalogPromise: Promise<CatalogData> | null = null;
let voicesPromise: Promise<VoicesManifest | null> | null = null;

const BASE = import.meta.env.BASE_URL;

export async function loadCatalog(): Promise<CatalogData> {
  if (!catalogPromise) {
    catalogPromise = fetch(`${BASE}data/catalog.json?v=1`).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<CatalogData>;
    });
  }
  return catalogPromise;
}

export async function loadChapter(volCode: string): Promise<ChapterData> {
  const cached = chapterCache.get(volCode);
  if (cached) return cached;
  const res = await fetch(`${BASE}data/chapters/${volCode}.json?v=1`);
  if (!res.ok) throw new Error(`Failed to load ${volCode} (HTTP ${res.status})`);
  const data = (await res.json()) as ChapterData;
  chapterCache.set(volCode, data);
  return data;
}

export async function loadVoicesManifest(): Promise<VoicesManifest | null> {
  if (!voicesPromise) {
    voicesPromise = fetch(`${BASE}audio/voices.json?v=1`)
      .then((res) => (res.ok ? (res.json() as Promise<VoicesManifest>) : null))
      .catch(() => null);
  }
  return voicesPromise;
}

export async function loadChapterCues(cuesUrl: string): Promise<ChapterCues | null> {
  const resolved = cuesUrl.startsWith('/') ? `${BASE}${cuesUrl.slice(1)}` : cuesUrl;
  const cached = cuesCache.get(resolved);
  if (cached) return cached;
  try {
    const res = await fetch(resolved);
    if (!res.ok) return null;
    const data = (await res.json()) as ChapterCues;
    cuesCache.set(resolved, data);
    return data;
  } catch {
    return null;
  }
}

export async function auditionWithByokTts(cfg: ByokTtsConfig, text: string): Promise<string> {
  const base = cfg.baseUrl.replace(/\/+$/, '');
  const endpoint = base.endsWith('/audio/speech') ? base : `${base}/audio/speech`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.model || 'tts-1',
      voice: cfg.voice || 'alloy',
      input: text,
      response_format: 'mp3',
    }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${msg.slice(0, 120)}`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
