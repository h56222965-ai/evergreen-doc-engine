#!/usr/bin/env python3
"""
Post-Publish Artifact & Local Media Cleanup.
1. Deletes heavy rendered MP4/MOV/WAV/MP3/cache files locally so runners stay lean.
2. Purges stale or completed GitHub Actions artifacts via the GitHub REST API
   so repository storage quota never fills up.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import requests

HEAVY_EXTENSIONS = {".mp4", ".mov", ".mkv", ".webm", ".wav", ".aac", ".flac", ".raw.mp3"}


def cleanup_local_paths(targets: list[Path], dry_run: bool = False) -> dict[str, Any]:
    removed_files: list[str] = []
    removed_dirs: list[str] = []
    freed_bytes = 0

    for target in targets:
        if not target.exists():
            continue
        if target.is_dir():
            size = sum(p.stat().st_size for p in target.rglob("*") if p.is_file())
            freed_bytes += size
            if not dry_run:
                shutil.rmtree(target, ignore_errors=True)
            removed_dirs.append(str(target))
        else:
            size = target.stat().st_size
            freed_bytes += size
            if not dry_run:
                target.unlink(missing_ok=True)
            removed_files.append(str(target))

    return {
        "removedFiles": removed_files,
        "removedDirs": removed_dirs,
        "freedMB": round(freed_bytes / (1024 * 1024), 2),
        "dryRun": dry_run,
    }


def sweep_heavy_media(root: Path, dry_run: bool = False) -> dict[str, Any]:
    targets = [p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in HEAVY_EXTENSIONS]
    return cleanup_local_paths(targets, dry_run=dry_run)


def purge_github_artifacts(
    repo: str,
    token: str,
    older_than_hours: float = 0.0,
    dry_run: bool = False,
) -> dict[str, Any]:
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    url = f"https://api.github.com/repos/{repo}/actions/artifacts?per_page=100"
    resp = requests.get(url, headers=headers, timeout=20)
    resp.raise_for_status()
    artifacts = resp.json().get("artifacts", [])

    cutoff = datetime.now(timezone.utc) - timedelta(hours=older_than_hours)
    deleted: list[str] = []
    skipped = 0

    for art in artifacts:
        if art.get("expired"):
            continue
        created_str = art.get("created_at", "")
        created_dt = datetime.fromisoformat(created_str.replace("Z", "+00:00")) if created_str else cutoff
        if older_than_hours > 0 and created_dt > cutoff:
            skipped += 1
            continue
        art_id = art["id"]
        art_name = art.get("name", str(art_id))
        if not dry_run:
            del_resp = requests.delete(
                f"https://api.github.com/repos/{repo}/actions/artifacts/{art_id}",
                headers=headers,
                timeout=20,
            )
            if del_resp.status_code in {204, 200}:
                deleted.append(f"{art_name} ({art_id})")
        else:
            deleted.append(f"[DRY_RUN] {art_name} ({art_id})")

    return {"deletedArtifacts": deleted, "skippedRecent": skipped, "dryRun": dry_run}


def main() -> int:
    parser = argparse.ArgumentParser(description="Purge rendered media and GitHub Actions artifacts")
    parser.add_argument("--paths", nargs="*", type=Path, default=[], help="Specific files or dirs to delete")
    parser.add_argument("--sweep-root", type=Path, default=None, help="Sweep all heavy media under path")
    parser.add_argument("--purge-gh-artifacts", action="store_true")
    parser.add_argument("--older-than-hours", type=float, default=24.0)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    summary: dict[str, Any] = {}
    if args.paths:
        summary["local"] = cleanup_local_paths(args.paths, dry_run=args.dry_run)
    if args.sweep_root:
        summary["sweep"] = sweep_heavy_media(args.sweep_root, dry_run=args.dry_run)

    if args.purge_gh_artifacts:
        repo = os.getenv("GITHUB_REPOSITORY", "").strip()
        token = os.getenv("GITHUB_TOKEN", "").strip()
        if not repo or not token:
            summary["githubArtifacts"] = {"skipped": True, "reason": "GITHUB_REPOSITORY or GITHUB_TOKEN missing"}
        else:
            summary["githubArtifacts"] = purge_github_artifacts(
                repo=repo,
                token=token,
                older_than_hours=args.older_than_hours,
                dry_run=args.dry_run,
            )

    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
