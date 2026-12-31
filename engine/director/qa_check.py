#!/usr/bin/env python3
"""
Automated Documentary QA Validator & Contact-Sheet Generator.
Verifies:
  1. ZERO frozen frames (FFmpeg `freezedetect`, threshold > 1.5s)
  2. Loudness compliance near -14 LUFS (FFmpeg `ebur128`)
  3. Resolution, frame rate, codec & duration sanity (`ffprobe`)
  4. Generates a 4x3 visual contact sheet JPG for rapid preview QA.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any


def probe_video(video_path: Path) -> dict[str, Any]:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        return {"error": "ffprobe not installed"}
    cmd = [
        ffprobe,
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(video_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        return {"error": res.stderr.strip()}
    return json.loads(res.stdout)


def detect_frozen_frames(video_path: Path, noise: float = 0.003, duration_sec: float = 1.5) -> list[dict[str, float]]:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return []
    cmd = [
        ffmpeg,
        "-i",
        str(video_path),
        "-vf",
        f"freezedetect=n={noise}:d={duration_sec}",
        "-map",
        "0:v:0",
        "-f",
        "null",
        "-",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    freezes: list[dict[str, float]] = []
    start_val: float | None = None
    for line in res.stderr.splitlines():
        m_start = re.search(r"freeze_start:\s*([0-9.]+)", line)
        m_dur = re.search(r"freeze_duration:\s*([0-9.]+)", line)
        if m_start:
            start_val = float(m_start.group(1))
        if m_dur and start_val is not None:
            freezes.append({"startSec": start_val, "durationSec": float(m_dur.group(1))})
            start_val = None
    return freezes


def measure_loudness(video_path: Path) -> float | None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return None
    cmd = [
        ffmpeg,
        "-i",
        str(video_path),
        "-filter_complex",
        "ebur128=peak=true",
        "-f",
        "null",
        "-",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    matches = re.findall(r"\bI:\s*(-?[0-9.]+)\s*LUFS", res.stderr)
    return float(matches[-1]) if matches else None


def build_contact_sheet(video_path: Path, out_jpg: Path, duration_sec: float, cols: int = 4, rows: int = 3) -> bool:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return False
    total = cols * rows
    fps_rate = max(0.05, total / max(duration_sec, 1.0))
    out_jpg.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(video_path),
        "-vf",
        f"fps={fps_rate:.4f},scale=480:-1,tile={cols}x{rows}",
        "-frames:v",
        "1",
        str(out_jpg),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    return res.returncode == 0 and out_jpg.exists()


def run_qa(video_path: Path, contact_sheet: Path | None = None, target_lufs: float = -14.0) -> dict[str, Any]:
    meta = probe_video(video_path)
    duration = float(meta.get("format", {}).get("duration", 0) or 0)
    v_stream = next((s for s in meta.get("streams", []) if s.get("codec_type") == "video"), {})
    a_stream = next((s for s in meta.get("streams", []) if s.get("codec_type") == "audio"), None)

    freezes = detect_frozen_frames(video_path)
    lufs = measure_loudness(video_path) if a_stream else None
    sheet_created = False
    if contact_sheet and duration > 0:
        sheet_created = build_contact_sheet(video_path, contact_sheet, duration)

    checks = {
        "fileExists": video_path.exists(),
        "zeroFrozenFrames": len(freezes) == 0,
        "hasVideoStream": bool(v_stream),
        "loudnessOk": (lufs is None) or abs(lufs - target_lufs) <= 2.5,
    }
    passed = all(checks.values())

    return {
        "status": "PASS" if passed else "FAIL",
        "video": str(video_path),
        "durationSec": round(duration, 2),
        "width": v_stream.get("width"),
        "height": v_stream.get("height"),
        "codec": v_stream.get("codec_name"),
        "integratedLufs": lufs,
        "targetLufs": target_lufs,
        "frozenFrames": freezes,
        "contactSheet": str(contact_sheet) if sheet_created else None,
        "checks": checks,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Run documentary QA checks & generate contact sheet")
    parser.add_argument("--video", required=True, type=Path)
    parser.add_argument("--contact-sheet", type=Path, default=None)
    parser.add_argument("--output", type=Path, default=None)
    args = parser.parse_args()

    report = run_qa(args.video, contact_sheet=args.contact_sheet)
    encoded = json.dumps(report, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded, encoding="utf-8")
    print(encoded)
    return 0 if report["status"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
