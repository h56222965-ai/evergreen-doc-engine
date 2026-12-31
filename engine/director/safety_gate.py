#!/usr/bin/env python3
"""
YouTube Monetization, Advertiser-Friendliness & Policy Safety Gate.
Runs BEFORE TTS synthesis so risky scripts never waste compute or risk channel strikes.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

# Hard-block patterns (YouTube Community Guidelines / severe demonetization)
BLOCK_PATTERNS: list[tuple[str, str]] = [
    (r"\b(kill yourself|commit suicide|how to make a bomb)\b", "severe_harm"),
    (r"\b(guaranteed return|get rich quick guaranteed|100% risk[- ]free investment)\b", "financial_deception"),
    (r"\b(hack into|steal passwords|credit card dump)\b", "cyber_harm"),
    (r"\b(f\*ck|sh\*t|motherfucker|nigger|faggot)\b", "severe_profanity_or_slur"),
]

# Soft-warning patterns (Limited ads / defamation risk if unattributed)
WARN_PATTERNS: list[tuple[str, str]] = [
    (r"\b(is a criminal|stole billions|committed fraud)\b", "unattributed_legal_claim"),
    (r"\b(scammer|ponzi scheme|con artist)\b", "defamation_review_needed"),
    (r"\b(assassination|terrorism|mass shooting|bloodbath)\b", "advertiser_sensitivity"),
    (r"\b(fuck|shit|bitch|damn)\b", "profanity_in_hook"),
]

# Hedging/attribution cues that lower legal risk near warning terms
ATTRIBUTION_CUES = re.compile(
    r"\b(allegedly|according to|prosecutors|lawsuit|filing|sec|reported|accused|claimed|charged)\b",
    re.IGNORECASE,
)


def evaluate_script(script_text: str, title: str = "") -> dict[str, Any]:
    """Inspect title + narration script and return a structured safety verdict."""
    combined = f"{title}\n{script_text}".strip()
    words = combined.split()
    blockers: list[dict[str, str]] = []
    warnings: list[dict[str, Any]] = []

    for pattern, category in BLOCK_PATTERNS:
        for match in re.finditer(pattern, combined, re.IGNORECASE):
            blockers.append(
                {
                    "category": category,
                    "phrase": match.group(0),
                    "severity": "BLOCK",
                }
            )

    for sentence in re.split(r"(?<=[.!?])\s+", combined):
        for pattern, category in WARN_PATTERNS:
            match = re.search(pattern, sentence, re.IGNORECASE)
            if not match:
                continue
            is_attributed = bool(ATTRIBUTION_CUES.search(sentence))
            warnings.append(
                {
                    "category": category,
                    "phrase": match.group(0),
                    "attributed": is_attributed,
                    "severity": "LOW" if is_attributed else "REVIEW",
                    "excerpt": sentence[:160],
                }
            )

    # Opening 15 seconds (~40 words) hook profanity check
    hook_text = " ".join(words[:40])
    hook_profanity = bool(re.search(r"\b(fuck|shit|bitch|murder|suicide)\b", hook_text, re.IGNORECASE))
    if hook_profanity:
        blockers.append(
            {
                "category": "hook_advertiser_violation",
                "phrase": "Sensitive/profane term in opening 15 seconds",
                "severity": "BLOCK",
            }
        )

    # Minimum substance check (avoid "reused/thin content")
    if len(words) < 25:
        warnings.append(
            {
                "category": "short_script",
                "phrase": f"Only {len(words)} words detected",
                "attributed": False,
                "severity": "REVIEW",
                "excerpt": "Verify episode has substantive original documentary commentary.",
            }
        )

    unattributed_reviews = sum(1 for w in warnings if w["severity"] == "REVIEW")
    status = "FAIL" if blockers else ("WARN" if unattributed_reviews else "PASS")
    monetization_score = max(0, 100 - len(blockers) * 40 - unattributed_reviews * 8)

    return {
        "status": status,
        "monetization_score": monetization_score,
        "word_count": len(words),
        "estimated_duration_sec": round(len(words) / 2.55, 1),
        "blockers": blockers,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Pre-TTS YouTube Safety & Monetization Gate")
    parser.add_argument("--script", required=True, type=Path, help="Path to script.txt")
    parser.add_argument("--title", default="", help="Episode title to check alongside script")
    parser.add_argument("--output", required=False, type=Path, help="Write JSON report path")
    parser.add_argument("--strict", action="store_true", help="Treat WARN as failure")
    args = parser.parse_args()

    script_text = args.script.read_text(encoding="utf-8")
    report = evaluate_script(script_text, title=args.title)

    encoded = json.dumps(report, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded, encoding="utf-8")

    print(encoded)
    if report["status"] == "FAIL":
        return 1
    if args.strict and report["status"] == "WARN":
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
