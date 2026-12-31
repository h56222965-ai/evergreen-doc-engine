#!/usr/bin/env python3
"""
Real Sound Effects (SFX) Fetcher using Freesound API v2.

STRICT POLICY: ZERO synthetic Python beeps, sine waves, or procedural noise fallbacks.
- When FREESOUND_API_KEY is configured, downloads real HQ MP3 previews (`preview-hq-mp3`)
  without requiring OAuth2, favoring CC0 / CC-BY sounds and logging attributions.
- When FREESOUND_API_KEY is absent, checks `shared_assets/sfx_cache/` for real local audio
  files. If none match, leaves the cue file unset and logs a clear warning.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

import requests

FREESOUND_SEARCH_URL = "https://freesound.org/apiv2/search/text/"

# Curated editorial documentary search queries keyed by scene trigger
TRIGGER_SFX_QUERIES: dict[str, list[dict[str, Any]]] = {
    "ink_splash_reveal": [
        {"query": "cinematic whoosh deep hit", "offsetSec": 0.0, "volume": 0.42},
        {"query": "ink brush splash paper", "offsetSec": 0.15, "volume": 0.28},
    ],
    "glass_pass_through": [
        {"query": "glass whoosh transition sweep", "offsetSec": 0.0, "volume": 0.40},
    ],
    "document_spotlight": [
        {"query": "paper slide folder desk", "offsetSec": 0.0, "volume": 0.35},
        {"query": "marker highlighter paper", "offsetSec": 0.65, "volume": 0.30},
    ],
    "counter_roll": [
        {"query": "mechanical ticker counter clicks", "offsetSec": 0.1, "volume": 0.28},
        {"query": "low sub bass drop impact", "offsetSec": 1.8, "volume": 0.36},
    ],
    "bar_chart_race": [
        {"query": "subtle digital rise whoosh", "offsetSec": 0.1, "volume": 0.26},
    ],
    "red_strike_stamp": [
        {"query": "heavy rubber stamp slam", "offsetSec": 0.72, "volume": 0.52},
    ],
    "waveform_quote": [
        {"query": "vintage tape recorder click", "offsetSec": 0.0, "volume": 0.30},
    ],
    "filmstrip_slide": [
        {"query": "35mm film projector reel", "offsetSec": 0.0, "volume": 0.24},
        {"query": "camera shutter click", "offsetSec": 0.55, "volume": 0.32},
    ],
    "silhouette_fallback": [
        {"query": "dark suspense riser drone", "offsetSec": 0.0, "volume": 0.28},
    ],
}


def _safe_filename(query: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", query.lower()).strip("_")[:36]
    digest = hashlib.sha1(query.encode("utf-8")).hexdigest()[:8]
    return f"{slug}_{digest}.mp3"


def search_freesound(
    query: str,
    api_key: str,
    max_duration_sec: float = 8.0,
) -> dict[str, Any] | None:
    """Search Freesound API v2 and return top CC-friendly result with preview-hq-mp3 URL."""
    params = {
        "query": query,
        "token": api_key,
        "fields": "id,name,username,license,duration,previews,avg_rating,num_downloads",
        "filter": f"duration:[0.2 TO {max_duration_sec}]",
        "sort": "rating_desc",
        "page_size": 5,
    }
    resp = requests.get(FREESOUND_SEARCH_URL, params=params, timeout=15)
    resp.raise_for_status()
    results = resp.json().get("results", [])
    if not results:
        return None

    # Prefer Creative Commons 0 (public domain) when available
    cc0 = [r for r in results if "zero" in str(r.get("license", "")).lower() or "cc0" in str(r.get("license", "")).lower()]
    chosen = cc0[0] if cc0 else results[0]
    previews = chosen.get("previews") or {}
    preview_url = previews.get("preview-hq-mp3") or previews.get("preview-lq-mp3")
    if not preview_url:
        return None

    return {
        "id": chosen["id"],
        "name": chosen.get("name", ""),
        "username": chosen.get("username", ""),
        "license": chosen.get("license", ""),
        "duration": chosen.get("duration", 0),
        "previewUrl": preview_url,
    }


def download_preview(url: str, dest: Path) -> bool:
    try:
        r = requests.get(url, timeout=20, stream=True)
        r.raise_for_status()
        dest.parent.mkdir(parents=True, exist_ok=True)
        with dest.open("wb") as f:
            for chunk in r.iter_content(chunk_size=16384):
                if chunk:
                    f.write(chunk)
        return dest.stat().st_size > 1024
    except Exception:  # noqa: BLE001
        return False


def find_local_cached_sfx(query: str, cache_dir: Path) -> Path | None:
    """Look for a real audio file already cached locally (never generates synthetic audio)."""
    target = cache_dir / _safe_filename(query)
    if target.exists() and target.stat().st_size > 1024:
        return target
    keywords = [w for w in re.findall(r"[a-z]+", query.lower()) if len(w) > 3]
    for ext in ("*.mp3", "*.wav", "*.ogg", "*.m4a"):
        for candidate in cache_dir.glob(ext):
            name_lower = candidate.stem.lower()
            if any(k in name_lower for k in keywords):
                return candidate
    return None


def attach_sfx_to_manifest(
    scenes_path: Path,
    out_dir: Path,
    cache_dir: Path,
) -> dict[str, Any]:
    """Resolve and attach real Freesound SFX previews to every scene cue."""
    api_key = os.getenv("FREESOUND_API_KEY", "").strip()
    manifest = json.loads(scenes_path.read_text(encoding="utf-8"))
    attributions: list[dict[str, Any]] = []
    downloaded = 0
    cache_hits = 0
    skipped = 0

    for scene in manifest.get("scenes", []):
        cues = scene.get("sfx") or []
        if not cues:
            defaults = TRIGGER_SFX_QUERIES.get(scene.get("trigger", ""), [])
            cues = [
                {
                    "id": f"{scene['id']}-sfx-{i + 1}",
                    "query": d["query"],
                    "offsetSec": d["offsetSec"],
                    "volume": d["volume"],
                }
                for i, d in enumerate(defaults)
            ]
            scene["sfx"] = cues

        for cue in cues:
            query = cue.get("query", "").strip()
            if not query or cue.get("file"):
                continue

            # 1) Check real local cache first
            cached = find_local_cached_sfx(query, cache_dir)
            if cached:
                cue["file"] = str(cached)
                cache_hits += 1
                continue

            # 2) Fetch from Freesound API v2 if key exists
            if not api_key:
                skipped += 1
                continue

            try:
                hit = search_freesound(query, api_key)
                if not hit:
                    skipped += 1
                    continue
                dest = out_dir / _safe_filename(query)
                if download_preview(hit["previewUrl"], dest):
                    cue["file"] = str(dest)
                    downloaded += 1
                    attributions.append(
                        {
                            "sceneId": scene["id"],
                            "query": query,
                            "freesoundId": hit["id"],
                            "name": hit["name"],
                            "author": hit["username"],
                            "license": hit["license"],
                            "localFile": str(dest),
                        }
                    )
                else:
                    skipped += 1
            except Exception as exc:  # noqa: BLE001
                print(f"[freesound_sfx] Lookup failed for '{query}': {exc}")
                skipped += 1

    out_dir.mkdir(parents=True, exist_ok=True)
    attr_path = out_dir / "sfx_attributions.json"
    attr_path.write_text(json.dumps({"attributions": attributions}, indent=2), encoding="utf-8")
    scenes_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    if not api_key and skipped > 0:
        print(
            f"[freesound_sfx] FREESOUND_API_KEY not set — skipped {skipped} cues "
            "(strictly NO synthetic Python beeps generated)."
        )

    return {
        "apiKeyConfigured": bool(api_key),
        "downloaded": downloaded,
        "cacheHits": cache_hits,
        "skipped": skipped,
        "attributionLedger": str(attr_path),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch real SFX from Freesound API v2")
    parser.add_argument("--scenes", required=True, type=Path, help="Path to scenes.json")
    parser.add_argument("--out-dir", required=True, type=Path, help="Output directory for SFX previews")
    parser.add_argument(
        "--cache-dir",
        default=Path("shared_assets/sfx_cache"),
        type=Path,
        help="Optional local cache of real CC0 SFX files",
    )
    args = parser.parse_args()

    summary = attach_sfx_to_manifest(args.scenes, args.out_dir, args.cache_dir)
    print(json.dumps(summary))
    return 0


if __name__ == "__main__":
    sys.exit(main())
