#!/usr/bin/env python3
"""
Voiceover synthesis & word-level timestamp alignment.
- Uses edge-tts (CPU-only, no API key needed) when online.
- Normalizes audio to -14 LUFS using FFmpeg loudnorm (two-pass when available).
- Outputs deterministic word-level timestamps.json for Remotion word-synced triggers.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any


def normalize_lufs(input_path: Path, output_path: Path, target_lufs: float = -14.0) -> bool:
    """Normalize voiceover to -14 LUFS stereo/48kHz WAV/MP3 via FFmpeg loudnorm."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        if input_path != output_path:
            shutil.copy2(input_path, output_path)
        return False

    output_path.parent.mkdir(parents=True, exist_ok=True)
    # Pass 1: measure integrated loudness
    measure_cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(input_path),
        "-af",
        f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11:print_format=json",
        "-f",
        "null",
        "-",
    ]
    res = subprocess.run(measure_cmd, capture_output=True, text=True, check=False)
    json_match = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", res.stderr)

    if json_match:
        stats = json.loads(json_match.group(0))
        af_filter = (
            f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11:"
            f"measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
            f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}:linear=true"
        )
    else:
        af_filter = f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11"

    norm_cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(input_path),
        "-af",
        af_filter,
        "-ar",
        "48000",
        "-ac",
        "2",
        "-b:a",
        "192k",
        str(output_path),
    ]
    run_res = subprocess.run(norm_cmd, capture_output=True, text=True, check=False)
    return run_res.returncode == 0


def estimate_word_timestamps(script_text: str, words_per_minute: float = 152.0) -> list[dict[str, Any]]:
    """
    Deterministic timing estimator used in offline/dry-run environments or unit tests.
    Adds natural pauses for commas, dashes, and sentence-ending punctuation.
    """
    tokens = re.findall(r"\S+", script_text.strip())
    base_sec = 60.0 / max(words_per_minute, 60.0)
    cursor = 0.25
    words: list[dict[str, Any]] = []

    for tok in tokens:
        clean_len = max(1, len(re.sub(r"[^A-Za-z0-9]", "", tok)))
        dur = max(0.16, base_sec * (0.55 + clean_len * 0.085))
        pause = 0.0
        if tok.endswith((".", "!", "?")):
            pause = 0.34
        elif tok.endswith((",", ";", ":", "—")):
            pause = 0.16
        words.append(
            {
                "word": tok,
                "start": round(cursor, 3),
                "end": round(cursor + dur, 3),
            }
        )
        cursor += dur + pause

    return words


async def synthesize_edge_tts(
    script_text: str,
    raw_mp3: Path,
    voice: str,
    rate: str,
    pitch: str,
) -> list[dict[str, Any]]:
    """Generate MP3 audio and capture exact WordBoundary timestamps from edge-tts."""
    import edge_tts  # type: ignore

    raw_mp3.parent.mkdir(parents=True, exist_ok=True)
    communicate = edge_tts.Communicate(text=script_text, voice=voice, rate=rate, pitch=pitch)
    words: list[dict[str, Any]] = []

    with raw_mp3.open("wb") as audio_file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                # edge-tts returns offset & duration in 100-nanosecond ticks
                start_sec = chunk["offset"] / 10_000_000.0
                dur_sec = chunk["duration"] / 10_000_000.0
                words.append(
                    {
                        "word": chunk["text"],
                        "start": round(start_sec, 3),
                        "end": round(start_sec + max(dur_sec, 0.05), 3),
                    }
                )
    return words


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate -14 LUFS voiceover and word timestamps")
    parser.add_argument("--script", required=True, type=Path, help="Input script.txt")
    parser.add_argument("--out-audio", required=True, type=Path, help="Normalized output MP3 path")
    parser.add_argument("--out-timestamps", required=True, type=Path, help="Output timestamps.json")
    parser.add_argument("--voice", default=os.getenv("TTS_VOICE", "en-US-AndrewMultilingualNeural"))
    parser.add_argument("--rate", default=os.getenv("TTS_RATE", "-4%"))
    parser.add_argument("--pitch", default=os.getenv("TTS_PITCH", "-2Hz"))
    parser.add_argument("--target-lufs", type=float, default=float(os.getenv("TARGET_LUFS", "-14.0")))
    parser.add_argument(
        "--estimate-only",
        action="store_true",
        help="Skip TTS network call and emit estimated word timestamps only",
    )
    args = parser.parse_args()

    script_text = args.script.read_text(encoding="utf-8").strip()
    if not script_text:
        print("Error: script is empty", file=sys.stderr)
        return 1

    args.out_timestamps.parent.mkdir(parents=True, exist_ok=True)
    words: list[dict[str, Any]]
    normalized = False

    if args.estimate_only:
        words = estimate_word_timestamps(script_text)
        mode = "estimated"
    else:
        raw_mp3 = args.out_audio.with_suffix(".raw.mp3")
        try:
            words = asyncio.run(
                synthesize_edge_tts(script_text, raw_mp3, args.voice, args.rate, args.pitch)
            )
            if not words:
                words = estimate_word_timestamps(script_text)
            normalized = normalize_lufs(raw_mp3, args.out_audio, args.target_lufs)
            if raw_mp3.exists() and raw_mp3 != args.out_audio:
                raw_mp3.unlink()
            mode = "edge-tts"
        except Exception as exc:  # noqa: BLE001
            print(f"[voice_and_align] WARNING: TTS failed ({exc}); falling back to timing estimation.")
            words = estimate_word_timestamps(script_text)
            mode = "estimated_fallback"

    duration_sec = round(words[-1]["end"] + 0.6, 3) if words else 0.0
    payload = {
        "mode": mode,
        "voice": args.voice,
        "targetLufs": args.target_lufs,
        "lufsNormalized": normalized,
        "durationSec": duration_sec,
        "wordCount": len(words),
        "words": words,
    }
    args.out_timestamps.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps({"mode": mode, "durationSec": duration_sec, "words": len(words), "lufsNormalized": normalized}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
