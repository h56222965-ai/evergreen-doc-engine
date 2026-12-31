#!/usr/bin/env python3
"""
Scene Director: Converts narration script.txt + word-level timestamps.json
into a complete Remotion EpisodeManifest (scenes.json).

Applies MagnatesMedia-style pacing & ANTI-REPETITION rules:
  1. Never uses the exact same visual trigger back-to-back.
  2. Rotates camera pan/zoom/drift vectors so adjacent cuts feel dynamic.
  3. Maps semantic cues automatically:
     - Dollar amounts / billions / percentages -> counter_roll
     - Quoted speech / "said" -> waveform_quote
     - SEC / filing / BBC / report / article -> document_spotlight
     - Fired / resigned / bankrupt / collapsed / failed -> red_strike_stamp
     - Years timeline / decade / evolution -> filmstrip_slide
     - Compare / faster / vs / growth -> bar_chart_race
     - Opening hook / secret / truth -> ink_splash_reveal
     - Reveal / inside / behind -> glass_pass_through
     - Anonymous / insider / board / mysterious -> silhouette_fallback
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

ALL_TRIGGERS = [
    "ink_splash_reveal",
    "counter_roll",
    "document_spotlight",
    "glass_pass_through",
    "bar_chart_race",
    "waveform_quote",
    "filmstrip_slide",
    "silhouette_fallback",
    "red_strike_stamp",
]

TRANSITION_TYPES = [
    "ink_splash",
    "glass_pass_through",
    "paper_tear",
    "zoom_through",
    "whip_pan",
    "match_cut",
]

CAMERA_PRESETS = [
    {"startX": 0, "endX": -22, "startY": 0, "endY": -8, "startZoom": 1.0, "endZoom": 1.12, "startRotate": -0.3, "endRotate": 0.25},
    {"startX": 18, "endX": -14, "startY": -8, "endY": 10, "startZoom": 1.03, "endZoom": 1.14, "startRotate": 0.25, "endRotate": -0.2},
    {"startX": -16, "endX": 14, "startY": 10, "endY": -6, "startZoom": 1.0, "endZoom": 1.10, "startRotate": -0.2, "endRotate": 0.3},
    {"startX": 8, "endX": -18, "startY": 6, "endY": -10, "startZoom": 1.04, "endZoom": 1.15, "startRotate": 0.35, "endRotate": -0.15},
]


def _extract_money(text: str) -> float | None:
    match = re.search(r"\$\s*([\d,]+(?:\.\d+)?)\s*(billion|million|thousand|[bmk])?", text, re.IGNORECASE)
    if not match:
        return None
    raw = float(match.group(1).replace(",", ""))
    unit = (match.group(2) or "").lower()
    if unit in {"billion", "b"}:
        return raw * 1_000_000_000
    if unit in {"million", "m"}:
        return raw * 1_000_000
    if unit in {"thousand", "k"}:
        return raw * 1_000
    return raw


def _choose_trigger(text: str, idx: int, prev_trigger: str | None) -> str:
    lower = text.lower()
    scores: list[tuple[str, int]] = []

    if idx == 0:
        scores.append(("ink_splash_reveal", 10))
    if re.search(r"\$\s*\d|billion|million|valuation|revenue|percent|%", lower):
        scores.append(("counter_roll", 9))
    if re.search(r"\b(bankrupt|fired|resigned|collapsed|shut down|chapter 11|ousted|killed)\b", lower):
        scores.append(("red_strike_stamp", 9))
    if re.search(r"\b(sec|s-1|filing|report|bbc|article|nytimes|journal|tweet|headline|document)\b", lower):
        scores.append(("document_spotlight", 8))
    if re.search(r"[\"“”].{8,}[\"“”]|\b(said|told|claimed|quote|warned)\b", lower):
        scores.append(("waveform_quote", 7))
    if len(re.findall(r"\b(19\d\d|20\d\d)\b", lower)) >= 2 or re.search(r"\b(timeline|decade|by 20\d\d|years later)\b", lower):
        scores.append(("filmstrip_slide", 8))
    if re.search(r"\b(faster|compare|versus|vs\.?|growth|users|chart|outpaced|race)\b", lower):
        scores.append(("bar_chart_race", 8))
    if re.search(r"\b(inside|behind closed doors|window|glass|secret|revealed|truth)\b", lower):
        scores.append(("glass_pass_through", 7))
    if re.search(r"\b(insider|board|anonymous|enabler|shadow|advisor|backer|investors)\b", lower):
        scores.append(("silhouette_fallback", 7))

    # Fallback rotation across unused triggers to guarantee visual diversity
    fallback_order = ALL_TRIGGERS[idx % len(ALL_TRIGGERS) :] + ALL_TRIGGERS[: idx % len(ALL_TRIGGERS)]
    scores.sort(key=lambda pair: pair[1], reverse=True)

    for candidate, _ in scores:
        if candidate != prev_trigger:
            return candidate
    for candidate in fallback_order:
        if candidate != prev_trigger:
            return candidate
    return "ink_splash_reveal"


def _build_payload(trigger: str, sentence: str, headline: str) -> dict[str, Any]:
    if trigger == "ink_splash_reveal":
        return {"kicker": "DEEP DIVE", "headline": headline, "subheadline": sentence}
    if trigger == "counter_roll":
        money = _extract_money(sentence) or 47_000_000_000
        has_crash = bool(re.search(r"\b(crash|drop|lost|vanish|collapse|plunged|fell)\b", sentence, re.IGNORECASE))
        return {
            "label": headline,
            "prefix": "$",
            "fromValue": 0,
            "toValue": money,
            "crashToValue": round(money * 0.17) if has_crash else None,
            "crashAtProgress": 0.62,
            "caption": sentence,
        }
    if trigger == "document_spotlight":
        return {
            "docType": "filing" if re.search(r"\b(sec|s-1|filing)\b", sentence, re.IGNORECASE) else "news",
            "source": "SEC FORM S-1" if re.search(r"\b(sec|s-1|filing)\b", sentence, re.IGNORECASE) else "ARCHIVED PRESS",
            "date": "PRIMARY RECORD",
            "headline": headline,
            "excerpt": sentence,
            "highlightPhrase": " ".join(sentence.split()[:7]),
        }
    if trigger == "red_strike_stamp":
        stamp = "BANKRUPT"
        for word, label in [
            ("fired", "FIRED"),
            ("resigned", "RESIGNED"),
            ("ousted", "OUSTED"),
            ("collapsed", "COLLAPSED"),
            ("bankrupt", "BANKRUPT"),
            ("failed", "FAILED"),
        ]:
            if word in sentence.lower():
                stamp = label
                break
        return {
            "subjectTitle": headline,
            "subjectSubtitle": sentence,
            "stampText": stamp,
            "showRedX": True,
        }
    if trigger == "waveform_quote":
        return {
            "speaker": "RECORDED STATEMENT",
            "role": "ARCHIVE AUDIO",
            "quote": sentence,
        }
    if trigger == "filmstrip_slide":
        years = re.findall(r"\b(19\d\d|20\d\d)\b", sentence)
        if len(years) >= 2:
            events = [{"year": y, "label": f"Phase {i + 1}", "detail": "Key milestone"} for i, y in enumerate(years[:4])]
        else:
            events = [
                {"year": "PHASE 1", "label": "The Pitch", "detail": "Rapid narrative growth"},
                {"year": "PHASE 2", "label": "Hyper-Scale", "detail": "Capital pours in"},
                {"year": "PHASE 3", "label": "Scrutiny", "detail": "Cracks exposed"},
                {"year": "PHASE 4", "label": "Reckoning", "detail": "Market resets"},
            ]
        return {"title": headline, "events": events}
    if trigger == "glass_pass_through":
        return {"badgeText": "BEHIND THE CURTAIN", "title": headline, "detailText": sentence}
    if trigger == "silhouette_fallback":
        return {"alias": "INSIDER FILE", "name": headline, "tagline": sentence}
    return {"title": headline, "unit": "COMPARATIVE METRIC", "footnote": sentence}


def _headline_from_sentence(sentence: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9$%.,'\- ]+", "", sentence).strip()
    words = clean.split()
    return " ".join(words[:6]).upper() if words else "KEY MOMENT"


def _act_for_progress(progress: float) -> str:
    if progress < 0.2:
        return "ACT I // THE HOOK"
    if progress < 0.45:
        return "ACT II // THE RISE"
    if progress < 0.72:
        return "ACT III // THE CRACKS"
    if progress < 0.9:
        return "ACT IV // THE FALL"
    return "ACT V // VERDICT"


def _split_beats(script_text: str, max_words_per_beat: int = 24) -> list[str]:
    raw_sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", script_text.strip()) if s.strip()]
    beats: list[str] = []
    for sent in raw_sentences:
        words = sent.split()
        if len(words) <= max_words_per_beat:
            beats.append(sent)
        else:
            for i in range(0, len(words), max_words_per_beat):
                chunk = " ".join(words[i : i + max_words_per_beat]).strip()
                if chunk:
                    beats.append(chunk)
    return beats


def direct_episode(
    episode_id: str,
    title: str,
    theme: str,
    script_text: str,
    timestamps_data: dict[str, Any],
    subtitle: str = "",
    voiceover_file: str | None = None,
    fps: int = 30,
) -> dict[str, Any]:
    beats = _split_beats(script_text)
    words = timestamps_data.get("words", [])
    total_duration = float(timestamps_data.get("durationSec") or max(len(beats) * 4.5, 5.0))

    # Map beats sequentially to word timestamps for exact audio synchronization
    total_beat_words = sum(max(1, len(b.split())) for b in beats) or 1
    cursor_sec = 0.0
    word_cursor = 0
    prev_trigger: str | None = None
    scenes: list[dict[str, Any]] = []

    for idx, beat in enumerate(beats):
        beat_word_count = max(1, len(beat.split()))
        if words and word_cursor < len(words):
            start_sec = float(words[word_cursor]["start"]) if idx > 0 else 0.0
            end_idx = min(len(words) - 1, word_cursor + beat_word_count - 1)
            end_sec = float(words[end_idx]["end"]) + 0.35
            word_cursor = end_idx + 1
            dur_sec = max(2.8, end_sec - start_sec)
        else:
            share = beat_word_count / total_beat_words
            start_sec = cursor_sec
            dur_sec = max(2.8, total_duration * share)

        if idx == len(beats) - 1:
            dur_sec = max(dur_sec, total_duration - start_sec)

        trigger = _choose_trigger(beat, idx, prev_trigger)
        prev_trigger = trigger
        headline = _headline_from_sentence(beat)
        payload = _build_payload(trigger, beat, headline)
        progress = start_sec / max(total_duration, 1.0)
        midground = headline.split()[0][:10] if headline else "DOC"

        scenes.append(
            {
                "id": f"scene-{idx + 1:02d}",
                "startSec": round(start_sec, 3),
                "durationSec": round(dur_sec, 3),
                "act": _act_for_progress(progress),
                "headline": headline,
                "subheadline": beat,
                "narration": beat,
                "trigger": trigger,
                "transition": TRANSITION_TYPES[idx % len(TRANSITION_TYPES)],
                "transitionFrames": 15,
                "midgroundLabel": midground,
                "dofFocus": "fg",
                "camera": CAMERA_PRESETS[idx % len(CAMERA_PRESETS)],
                "payload": payload,
                "sfx": [],
            }
        )
        cursor_sec = start_sec + dur_sec

    final_duration = round(max(total_duration, scenes[-1]["startSec"] + scenes[-1]["durationSec"]), 3) if scenes else 10.0

    manifest: dict[str, Any] = {
        "episodeId": episode_id,
        "title": title,
        "subtitle": subtitle,
        "theme": theme,
        "fps": fps,
        "width": 1920,
        "height": 1080,
        "durationSec": final_duration,
        "words": words,
        "scenes": scenes,
        "ctaLabel": "WATCH THE FULL DOCUMENTARY",
        "aspectMode": "16:9",
    }
    if voiceover_file:
        manifest["voiceoverFile"] = voiceover_file
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert script + timestamps into anti-repetition scenes.json")
    parser.add_argument("--episode-id", required=True)
    parser.add_argument("--title", required=True)
    parser.add_argument("--subtitle", default="")
    parser.add_argument("--theme", default="crimson_empire")
    parser.add_argument("--script", required=True, type=Path)
    parser.add_argument("--timestamps", required=True, type=Path)
    parser.add_argument("--voiceover", default=None)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--fps", type=int, default=30)
    args = parser.parse_args()

    script_text = args.script.read_text(encoding="utf-8")
    timestamps_data = json.loads(args.timestamps.read_text(encoding="utf-8"))

    manifest = direct_episode(
        episode_id=args.episode_id,
        title=args.title,
        subtitle=args.subtitle,
        theme=args.theme,
        script_text=script_text,
        timestamps_data=timestamps_data,
        voiceover_file=args.voiceover,
        fps=args.fps,
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(
        json.dumps(
            {
                "episodeId": manifest["episodeId"],
                "sceneCount": len(manifest["scenes"]),
                "durationSec": manifest["durationSec"],
                "triggersUsed": list(dict.fromkeys(s["trigger"] for s in manifest["scenes"])),
            }
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
