#!/usr/bin/env python3
"""
YouTube Data API v3 Resumable OAuth2 Uploader (Long-Form + Funnel Shorts).

SAFE BY DEFAULT: `DRY_RUN=true` unless explicitly overridden (`--live` or `DRY_RUN=false`).
Supports:
  - Resumable chunked uploads (`videos.insert`, 8 MB chunks)
  - Long-Form documentary metadata & tags
  - Shorts funnel linking (auto-injects #Shorts and full documentary URL in description)
  - Unlisted/private default privacy until audited by YouTube
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

YOUTUBE_UPLOAD_SCOPE = ["https://www.googleapis.com/auth/youtube.upload"]
TOKEN_URI = "https://oauth2.googleapis.com/token"


def _is_dry_run(cli_live: bool) -> bool:
    if cli_live:
        return False
    return os.getenv("DRY_RUN", "true").strip().lower() not in {"0", "false", "no"}


def build_metadata(
    title: str,
    description: str,
    tags: list[str],
    privacy: str,
    category_id: str,
    is_short: bool,
    long_form_url: str | None = None,
) -> dict[str, Any]:
    final_title = title.strip()
    final_desc = description.strip()
    final_tags = list(dict.fromkeys([t.strip() for t in tags if t.strip()]))

    if is_short:
        if "#shorts" not in final_title.lower() and "#shorts" not in final_desc.lower():
            final_title = f"{final_title[:89].strip()} #Shorts"
        if "shorts" not in [t.lower() for t in final_tags]:
            final_tags.append("Shorts")
        if long_form_url:
            funnel_footer = f"\n\n▶ Watch the FULL documentary here:\n{long_form_url}\n"
            if long_form_url not in final_desc:
                final_desc = f"{final_desc}{funnel_footer}"

    return {
        "snippet": {
            "title": final_title[:100],
            "description": final_desc[:5000],
            "tags": final_tags[:30],
            "categoryId": str(category_id),
        },
        "status": {
            "privacyStatus": privacy,
            "selfDeclaredMadeForKids": False,
        },
    }


def upload_resumable(video_path: Path, body: dict[str, Any]) -> dict[str, Any]:
    """Perform authenticated resumable YouTube Data API v3 upload with backoff retries."""
    from google.oauth2.credentials import Credentials  # type: ignore
    from googleapiclient.discovery import build  # type: ignore
    from googleapiclient.errors import HttpError  # type: ignore
    from googleapiclient.http import MediaFileUpload  # type: ignore

    client_id = os.getenv("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.getenv("YOUTUBE_CLIENT_SECRET", "").strip()
    refresh_token = os.getenv("YOUTUBE_REFRESH_TOKEN", "").strip()

    if not (client_id and client_secret and refresh_token):
        raise RuntimeError(
            "Missing YouTube OAuth secrets (YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN)."
        )

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri=TOKEN_URI,
        client_id=client_id,
        client_secret=client_secret,
        scopes=YOUTUBE_UPLOAD_SCOPE,
    )
    youtube = build("youtube", "v3", credentials=creds, cache_discovery=False)

    media = MediaFileUpload(
        str(video_path),
        mimetype="video/mp4",
        chunksize=8 * 1024 * 1024,
        resumable=True,
    )
    request = youtube.videos().insert(
        part=",".join(body.keys()),
        body=body,
        media_body=media,
    )

    response = None
    attempt = 0
    while response is None:
        try:
            _, response = request.next_chunk()
        except HttpError as err:
            if err.resp.status in {500, 502, 503, 504} and attempt < 5:
                attempt += 1
                time.sleep(min(2 ** attempt, 30))
                continue
            raise

    video_id = response["id"]
    return {
        "mode": "live",
        "videoId": video_id,
        "url": f"https://www.youtube.com/watch?v={video_id}",
        "privacyStatus": body["status"]["privacyStatus"],
        "title": body["snippet"]["title"],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Upload documentary or Funnel Short to YouTube")
    parser.add_argument("--video", required=True, type=Path, help="Rendered MP4 path")
    parser.add_argument("--title", required=True)
    parser.add_argument("--description", default="")
    parser.add_argument("--tags", default="documentary,business,history")
    parser.add_argument(
        "--privacy",
        default=os.getenv("YOUTUBE_DEFAULT_PRIVACY", "private"),
        choices=["private", "unlisted", "public"],
        help="Default is 'private' (Google API verification is required before automated 'public' uploads).",
    )
    parser.add_argument("--category-id", default=os.getenv("YOUTUBE_CATEGORY_ID", "27"))
    parser.add_argument("--is-short", action="store_true")
    parser.add_argument("--long-form-url", default=None)
    parser.add_argument("--output", type=Path, default=None, help="Save upload receipt JSON")
    parser.add_argument("--live", action="store_true", help="Disable DRY_RUN and execute live upload")
    args = parser.parse_args()

    if args.privacy == "public":
        print(
            "[youtube_uploader] NOTE: Automated 'public' uploads require a Google-verified "
            "YouTube API OAuth project; unverified projects are locked to 'private'.",
            file=sys.stderr,
        )

    dry_run = _is_dry_run(args.live)
    body = build_metadata(
        title=args.title,
        description=args.description,
        tags=args.tags.split(","),
        privacy=args.privacy,
        category_id=args.category_id,
        is_short=args.is_short,
        long_form_url=args.long_form_url,
    )

    if dry_run:
        receipt = {
            "mode": "dry_run",
            "status": "SIMULATED",
            "videoExists": args.video.exists(),
            "videoPath": str(args.video),
            "isShort": args.is_short,
            "url": "https://www.youtube.com/watch?v=DRY_RUN_VIDEO_ID",
            "metadata": body,
        }
    else:
        if not args.video.exists():
            print(f"Error: video file not found: {args.video}", file=sys.stderr)
            return 1
        receipt = upload_resumable(args.video, body)
        receipt["status"] = "UPLOADED"
        receipt["isShort"] = args.is_short

    encoded = json.dumps(receipt, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded, encoding="utf-8")
    print(encoded)
    return 0


if __name__ == "__main__":
    sys.exit(main())
