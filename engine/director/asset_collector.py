#!/usr/bin/env python3
"""
Copyright-safe Visual Asset Collector.
Sources ONLY from:
  1. Wikimedia Commons API (public domain / CC-BY / CC-BY-SA)
  2. Pexels API (free commercial license, when PEXELS_API_KEY is configured)
  3. Structured archival news-card metadata (rendered natively in Remotion DocumentSpotlight)

Strictly avoids scraping copyrighted agency photos (Getty, AP, Reuters, Shutterstock).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

import requests

WIKIMEDIA_API = "https://commons.wikimedia.org/w/api.php"
PEXELS_API = "https://api.pexels.com/v1/search"
USER_AGENT = "evergreen-doc-engine/1.0 (https://github.com/h56222965-ai/evergreen-doc-engine)"


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:48] or "asset"


def search_wikimedia(query: str, limit: int = 3) -> list[dict[str, Any]]:
    """Query Wikimedia Commons for licensed/public-domain photography or portraits."""
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": f"{query} filetype:bitmap",
        "gsrnamespace": 6,
        "gsrlimit": limit,
        "prop": "imageinfo",
        "iiprop": "url|size|extmetadata",
        "iiurlwidth": 1600,
    }
    resp = requests.get(WIKIMEDIA_API, params=params, headers={"User-Agent": USER_AGENT}, timeout=15)
    resp.raise_for_status()
    pages = resp.json().get("query", {}).get("pages", {})
    results: list[dict[str, Any]] = []
    for page in pages.values():
        info_list = page.get("imageinfo") or []
        if not info_list:
            continue
        info = info_list[0]
        ext = info.get("extmetadata", {})
        license_short = ext.get("LicenseShortName", {}).get("value", "Unknown")
        url = info.get("thumburl") or info.get("url")
        if not url:
            continue
        results.append(
            {
                "source": "wikimedia_commons",
                "title": page.get("title", ""),
                "url": url,
                "license": license_short,
                "attribution": re.sub(r"<[^>]+>", "", ext.get("Artist", {}).get("value", "")).strip(),
                "width": info.get("thumbwidth") or info.get("width"),
                "height": info.get("thumbheight") or info.get("height"),
            }
        )
    return results


def search_pexels(query: str, api_key: str, limit: int = 3) -> list[dict[str, Any]]:
    """Query Pexels API for copyright-safe documentary photography."""
    resp = requests.get(
        PEXELS_API,
        params={"query": query, "per_page": limit, "orientation": "landscape"},
        headers={"Authorization": api_key, "User-Agent": USER_AGENT},
        timeout=15,
    )
    resp.raise_for_status()
    results: list[dict[str, Any]] = []
    for photo in resp.json().get("photos", []):
        src = photo.get("src", {})
        url = src.get("large2x") or src.get("large")
        if not url:
            continue
        results.append(
            {
                "source": "pexels",
                "title": photo.get("alt") or query,
                "url": url,
                "license": "Pexels License",
                "attribution": photo.get("photographer", "Pexels"),
                "width": photo.get("width"),
                "height": photo.get("height"),
            }
        )
    return results


def download_file(url: str, dest: Path) -> bool:
    try:
        r = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=20, stream=True)
        r.raise_for_status()
        dest.parent.mkdir(parents=True, exist_ok=True)
        with dest.open("wb") as f:
            for chunk in r.iter_content(chunk_size=16384):
                if chunk:
                    f.write(chunk)
        return True
    except Exception:  # noqa: BLE001
        return False


def collect_for_scenes(
    scenes_path: Path,
    out_dir: Path,
    download: bool = False,
) -> dict[str, Any]:
    """Resolve safe visual references + attribution ledger for an episode scenes.json."""
    manifest = json.loads(scenes_path.read_text(encoding="utf-8"))
    pexels_key = os.getenv("PEXELS_API_KEY", "").strip()
    ledger: list[dict[str, Any]] = []

    for scene in manifest.get("scenes", []):
        query = scene.get("payload", {}).get("imageQuery") or scene.get("headline") or ""
        if not query or scene.get("backgroundImage"):
            continue
        candidates: list[dict[str, Any]] = []
        if pexels_key:
            try:
                candidates.extend(search_pexels(query, pexels_key, limit=2))
            except Exception as exc:  # noqa: BLE001
                print(f"[asset_collector] Pexels search skipped for '{query}': {exc}")
        if not candidates:
            try:
                candidates.extend(search_wikimedia(query, limit=2))
            except Exception as exc:  # noqa: BLE001
                print(f"[asset_collector] Wikimedia search skipped for '{query}': {exc}")

        if candidates:
            best = candidates[0]
            local_rel = None
            if download:
                ext = Path(best["url"].split("?")[0]).suffix or ".jpg"
                if ext.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                    ext = ".jpg"
                dest = out_dir / f"{scene['id']}-{_slugify(query)}{ext}"
                if download_file(best["url"], dest):
                    local_rel = str(dest)
            ledger.append(
                {
                    "sceneId": scene["id"],
                    "query": query,
                    "selected": best,
                    "localPath": local_rel,
                }
            )
            scene["backgroundImage"] = local_rel or best["url"]

    out_dir.mkdir(parents=True, exist_ok=True)
    ledger_path = out_dir / "asset_attributions.json"
    ledger_path.write_text(json.dumps({"assets": ledger}, indent=2), encoding="utf-8")
    scenes_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return {"resolved": len(ledger), "ledger": str(ledger_path)}


def main() -> int:
    parser = argparse.ArgumentParser(description="Collect copyright-safe visuals for an episode")
    parser.add_argument("--scenes", required=True, type=Path, help="Path to scenes.json")
    parser.add_argument("--out-dir", required=True, type=Path, help="Directory for media & attribution ledger")
    parser.add_argument("--download", action="store_true", help="Download images locally")
    args = parser.parse_args()

    result = collect_for_scenes(args.scenes, args.out_dir, download=args.download)
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
