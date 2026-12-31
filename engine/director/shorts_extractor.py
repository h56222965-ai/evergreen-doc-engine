#!/usr/bin/env python3
"""
High-Retention Funnel Shorts Extractor.
Scores every window of the documentary manifest for hook intensity
(numbers, collapse verbs, conflict terms, trigger variety) and picks the
top 3 non-overlapping 9:16 Funnel Shorts (15–55 seconds each) pointing viewers
to the Related Long-Form Documentary.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

HIGH_RETENTION_TERMS = re.compile(
    r"(\$\s*\d|billion|million|vanish|bankrupt|fired|secret|truth|fraud|collapse|never|shock|crash|insane|cult|s-1)",
    re.IGNORECASE,
)


def _score_window(scenes: list[dict[str, Any]]) -> float:
    text = " ".join(s.get("narration", "") + " " + s.get("headline", "") for s in scenes)
    keyword_hits = len(HIGH_RETENTION_TERMS.findall(text))
    unique_triggers = len({s.get("trigger") for s in scenes})
    has_money = 2.5 if re.search(r"\$\s*\d|billion|million", text, re.IGNORECASE) else 0.0
    has_stamp = 2.0 if any(s.get("trigger") == "red_strike_stamp" for s in scenes) else 0.0
    has_counter = 2.0 if any(s.get("trigger") == "counter_roll" for s in scenes) else 0.0
    return round(keyword_hits * 1.4 + unique_triggers * 1.8 + has_money + has_stamp + has_counter, 2)


def extract_top_shorts(
    manifest: dict[str, Any],
    count: int = 3,
    target_duration_sec: float = 28.0,
) -> list[dict[str, Any]]:
    scenes = manifest.get("scenes", [])
    if not scenes:
        return []

    total_dur = float(manifest.get("durationSec", 0))
    candidates: list[dict[str, Any]] = []

    for i in range(len(scenes)):
        start_sec = float(scenes[i]["startSec"])
        window: list[dict[str, Any]] = []
        end_sec = start_sec
        for j in range(i, len(scenes)):
            sc = scenes[j]
            sc_end = float(sc["startSec"]) + float(sc["durationSec"])
            if window and (sc_end - start_sec) > 56.0:
                break
            window.append(sc)
            end_sec = sc_end
            if (end_sec - start_sec) >= min(target_duration_sec, total_dur):
                break

        dur = max(10.0, min(58.0, end_sec - start_sec))
        hook = window[0].get("headline") or manifest.get("title", "THE TRUTH")
        candidates.append(
            {
                "startSec": round(start_sec, 3),
                "durationSec": round(dur, 3),
                "score": _score_window(window),
                "hookText": hook[:46].upper(),
                "sceneIds": [s["id"] for s in window],
            }
        )

    # Greedily select non-overlapping highest-scoring windows
    candidates.sort(key=lambda c: c["score"], reverse=True)
    selected: list[dict[str, Any]] = []
    for cand in candidates:
        if len(selected) >= count:
            break
        overlaps = any(
            not (
                cand["startSec"] + cand["durationSec"] <= s["startSec"]
                or cand["startSec"] >= s["startSec"] + s["durationSec"]
            )
            for s in selected
        )
        if not overlaps:
            idx = len(selected) + 1
            selected.append(
                {
                    "shortId": f"{manifest.get('episodeId', 'ep')}-short-{idx:02d}",
                    "title": f"{cand['hookText'].title()} #Shorts",
                    "hookText": cand["hookText"],
                    "startSec": cand["startSec"],
                    "durationSec": cand["durationSec"],
                    "score": cand["score"],
                    "sceneIds": cand["sceneIds"],
                    "ctaText": "TAP RELATED VIDEO FOR FULL DOC",
                    "theme": manifest.get("theme", "crimson_empire"),
                }
            )

    # Sort chronologically for clean publishing schedule
    selected.sort(key=lambda s: s["startSec"])
    return selected


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract top 3 high-retention 9:16 Funnel Shorts")
    parser.add_argument("--scenes", required=True, type=Path, help="Input scenes.json")
    parser.add_argument("--output", required=True, type=Path, help="Output shorts_manifest.json")
    parser.add_argument("--count", type=int, default=3)
    parser.add_argument("--target-sec", type=float, default=28.0)
    args = parser.parse_args()

    manifest = json.loads(args.scenes.read_text(encoding="utf-8"))
    shorts = extract_top_shorts(manifest, count=args.count, target_duration_sec=args.target_sec)
    payload = {
        "episodeId": manifest.get("episodeId"),
        "longFormTitle": manifest.get("title"),
        "shortsCount": len(shorts),
        "shorts": shorts,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
