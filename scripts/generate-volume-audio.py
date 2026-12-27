#!/usr/bin/env python3
"""
Reusable per-volume neural TTS generator for 《警世通言·灯下听话》.
Supports:
  - edge-tts (free Microsoft neural voices, default)
  - openai-compat (any /v1/audio/speech endpoint via TTS_API_KEY env var)

Example:
  python3 scripts/generate-volume-audio.py --vol 1 --id yunyang --voice zh-CN-YunyangNeural
  TTS_API_KEY=... python3 scripts/generate-volume-audio.py --vol 1 --provider openai-compat \
    --base-url https://api.openai.com/v1 --model gpt-4o-mini-tts --voice onyx --id onyx
"""
import argparse
import asyncio
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OVERRIDES_PATH = ROOT / "scripts" / "pronunciation-overrides.json"
VOICES_MANIFEST = ROOT / "public" / "audio" / "voices.json"


def load_overrides():
    if not OVERRIDES_PATH.exists():
        return {}
    raw = json.loads(OVERRIDES_PATH.read_text(encoding="utf-8"))
    return {k: v for k, v in raw.items() if not k.startswith("_") and isinstance(v, str)}


def apply_overrides(text: str, overrides: dict) -> str:
    for src, dst in overrides.items():
        text = text.replace(src, dst)
    return text


def build_spoken_text(chapter: dict, overrides: dict) -> list[tuple[int, str]]:
    items = []
    title = apply_overrides(f"{chapter['orderLabel']['simp']}，{chapter['title']['simp']}。", overrides)
    items.append((0, title))
    for seg in chapter["segments"]:
        clean = seg["simp"].replace("\n", "，").strip()
        clean = re.sub(r"\s+", "", clean)
        if not clean:
            continue
        items.append((seg["id"], apply_overrides(clean, overrides)))
    return items


async def synthesize_edge(items: list[tuple[int, str]], voice: str, out_mp3: Path, rate: str = "+0%"):
    import edge_tts

    cues = []
    total_ms = 0
    # Generate sentence-by-sentence or chunked stream into a single MP3 with exact byte-duration cue estimates
    # Concatenate MPEG frames cleanly (CBR 48 kbps, 24 kHz mono)
    with open(out_mp3, "wb") as f_out:
        for seg_id, text in items:
            buf = bytearray()
            comm = edge_tts.Communicate(text, voice=voice, rate=rate)
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    buf.extend(chunk["data"])
            dur_ms = int(round(len(buf) * 8 / 48.0))  # 48 kbps CBR => 6 bytes/ms
            f_out.write(buf)
            if seg_id > 0:
                cues.append({"id": seg_id, "startMs": total_ms, "endMs": total_ms + dur_ms})
            total_ms += dur_ms
            if seg_id % 5 == 0:
                print(f"  ...seg {seg_id}/{len(items)-1} ({total_ms/1000:.1f}s)", flush=True)
    return cues, total_ms


def synthesize_openai(items: list[tuple[int, str]], base_url: str, model: str, voice: str, out_mp3: Path):
    api_key = os.environ.get("TTS_API_KEY", "").strip()
    if not api_key:
        print("Error: TTS_API_KEY environment variable is required for openai-compat.", file=sys.stderr)
        sys.exit(1)
    endpoint = base_url.rstrip("/")
    if not endpoint.endswith("/audio/speech"):
        endpoint += "/audio/speech"

    cues = []
    total_ms = 0
    with open(out_mp3, "wb") as f_out:
        for seg_id, text in items:
            payload = json.dumps({
                "model": model,
                "voice": voice,
                "input": text,
                "response_format": "mp3",
            }).encode("utf-8")
            req = urllib.request.Request(
                endpoint,
                data=payload,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read()
            f_out.write(data)
            # Estimate relative duration for variable-bitrate MP3s by character length
            est_ms = max(1200, len(text) * 210)
            if seg_id > 0:
                cues.append({"id": seg_id, "startMs": total_ms, "endMs": total_ms + est_ms})
            total_ms += est_ms
    return cues, total_ms


def update_manifest(vol_code: str, voice_id: str, duration_ms: int):
    manifest = json.loads(VOICES_MANIFEST.read_text(encoding="utf-8"))
    manifest.setdefault("chapters", {}).setdefault(vol_code, {})[voice_id] = {
        "audioUrl": f"/audio/{vol_code}/{voice_id}.mp3?v=1",
        "cuesUrl": f"/audio/{vol_code}/{voice_id}.cues.json?v=1",
        "durationMs": duration_ms,
    }
    VOICES_MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--vol", type=int, required=True, help="Volume number, e.g. 1")
    p.add_argument("--provider", choices=["edge-tts", "openai-compat"], default="edge-tts")
    p.add_argument("--voice", required=True, help="Voice code, e.g. zh-CN-YunyangNeural")
    p.add_argument("--id", dest="voice_id", required=True, help="Manifest voice id, e.g. yunyang")
    p.add_argument("--rate", default="+0%")
    p.add_argument("--base-url", default="https://api.openai.com/v1")
    p.add_argument("--model", default="gpt-4o-mini-tts")
    args = p.parse_args()

    vol_code = f"vol-{args.vol:02d}"
    chapter_path = ROOT / "public" / "data" / "chapters" / f"{vol_code}.json"
    if not chapter_path.exists():
        print(f"Chapter JSON not found: {chapter_path}", file=sys.stderr)
        sys.exit(1)

    chapter = json.loads(chapter_path.read_text(encoding="utf-8"))
    overrides = load_overrides()
    items = build_spoken_text(chapter, overrides)
    out_dir = ROOT / "public" / "audio" / vol_code
    out_dir.mkdir(parents=True, exist_ok=True)
    out_mp3 = out_dir / f"{args.voice_id}.mp3"
    out_cues = out_dir / f"{args.voice_id}.cues.json"

    print(f"Synthesizing {vol_code} ({len(items)-1} segments) with {args.provider}:{args.voice} ...")
    if args.provider == "edge-tts":
        cues, total_ms = asyncio.run(synthesize_edge(items, args.voice, out_mp3, args.rate))
    else:
        cues, total_ms = synthesize_openai(items, args.base_url, args.model, args.voice, out_mp3)

    out_cues.write_text(
        json.dumps(
            {
                "volCode": vol_code,
                "voiceId": args.voice_id,
                "totalDurationMs": total_ms,
                "cues": cues,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    update_manifest(vol_code, args.voice_id, total_ms)
    print(f"✅ Done: {out_mp3} ({out_mp3.stat().st_size/1024/1024:.2f} MB, {total_ms/1000:.1f}s)")


if __name__ == "__main__":
    main()
