import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'classics/jingshitongyan.manifest.json'), 'utf-8'));
const CATALOG_PATH = path.join(ROOT, 'public/data/catalog.json');
const CHAPTERS_DIR = path.join(ROOT, 'public/data/chapters');

const VALID_TYPES = new Set(['title', 'opening-poem', 'prologue', 'narrative', 'dialogue', 'poem', 'closing-poem', 'commentary']);

function gzipKb(buf) {
  return zlib.gzipSync(buf).length / 1024;
}

function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));
  const expected = MANIFEST.verifyRules.expectedGroupCount || 40;
  if (catalog.volumes.length !== expected) {
    throw new Error(`Expected ${expected} volumes in catalog.json, got ${catalog.volumes.length}`);
  }

  const ids = new Set();
  for (const v of catalog.volumes) {
    if (ids.has(v.id)) throw new Error(`Duplicate volume id: ${v.id}`);
    ids.add(v.id);
  }

  const catalogGz = gzipKb(fs.readFileSync(CATALOG_PATH));
  if (catalogGz > 25) {
    throw new Error(`catalog.json gzip size ${catalogGz.toFixed(1)}KB exceeds 25KB budget`);
  }

  const readyVols = catalog.volumes.filter((v) => v.status === 'ready');
  const maxChapterKb = MANIFEST.verifyRules.maxBundleKb.perChapterMaxKb || 60;
  const stats = [];
  let totalUnbalanced = 0;

  for (const v of readyVols) {
    const chPath = path.join(CHAPTERS_DIR, `${v.code}.json`);
    if (!fs.existsSync(chPath)) throw new Error(`Missing chapter file for ready volume: ${chPath}`);
    const raw = fs.readFileSync(chPath);
    const gz = gzipKb(raw);
    if (gz > maxChapterKb) {
      throw new Error(`${v.code}.json gzip size ${gz.toFixed(1)}KB exceeds ${maxChapterKb}KB budget`);
    }
    const ch = JSON.parse(raw.toString('utf-8'));
    if (!Array.isArray(ch.segments) || ch.segments.length < 5) {
      throw new Error(`${v.code}.json has too few segments`);
    }
    const charIds = new Set((ch.characters || []).map((c) => c.id));
    let chapterDepth = 0;

    for (const s of ch.segments) {
      if (!VALID_TYPES.has(s.type)) throw new Error(`${v.code} seg #${s.id} invalid type: ${s.type}`);
      if (!s.trad || !s.simp) throw new Error(`${v.code} seg #${s.id} missing simp/trad`);
      for (const ref of s.characterRefs || []) {
        if (!charIds.has(ref)) throw new Error(`${v.code} seg #${s.id} unknown characterRef: ${ref}`);
      }
      for (const c of s.trad) {
        if (c === '「') chapterDepth++;
        if (c === '」') chapterDepth--;
      }
    }
    if (chapterDepth !== 0) {
      console.warn(`⚠️ ${v.code}: overall quote depth offset = ${chapterDepth} (review raw Wikisource punctuation)`);
      totalUnbalanced++;
    }
    stats.push(`${v.code}=${gz.toFixed(1)}KB gz (${ch.segments.length} segs, ${ch.charCount} chars)`);
  }

  console.log('✅ Jingshi Tongyan verification PASSED');
  console.log(`   - Catalog: ${catalog.volumes.length} volumes (${catalogGz.toFixed(1)}KB gz)`);
  console.log(`   - Ready MVP chapters (${readyVols.length}): ${stats.join(' | ')}`);
  console.log(`   - Quote depth warnings: ${totalUnbalanced}`);
}

main();
