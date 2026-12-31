#!/usr/bin/env python3
"""
Optional Telegram Bot Notifier for pipeline status alerts.
Sends title, content type (LONG-FORM / SHORT / PREVIEW), URL, and status.
Gracefully skips when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is unset.
"""

from __future__ import annotations

import argparse
import html
import json
import os
import sys
from typing import Any

import requests


def send_telegram_alert(
    title: str,
    content_type: str,
    status: str,
    url: str = "",
    notes: str = "",
) -> dict[str, Any]:
    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.getenv("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        return {"sent": False, "reason": "telegram_secrets_unset"}

    lines = [
        f"<b>evergreen-doc-engine</b> · <code>{html.escape(status.upper())}</code>",
        f"<b>Title:</b> {html.escape(title)}",
        f"<b>Type:</b> {html.escape(content_type)}",
    ]
    if url:
        lines.append(f"<b>URL:</b> {html.escape(url)}")
    if notes:
        lines.append(f"<b>Notes:</b> {html.escape(notes)}")

    resp = requests.post(
        f"https://api.telegram.org/bot{token}/sendMessage",
        json={
            "chat_id": chat_id,
            "text": "\n".join(lines),
            "parse_mode": "HTML",
            "disable_web_page_preview": False,
        },
        timeout=15,
    )
    resp.raise_for_status()
    return {"sent": True, "statusCode": resp.status_code}


def main() -> int:
    parser = argparse.ArgumentParser(description="Send optional Telegram status alert")
    parser.add_argument("--title", required=True)
    parser.add_argument("--type", dest="content_type", default="LONG-FORM")
    parser.add_argument("--status", default="OK")
    parser.add_argument("--url", default="")
    parser.add_argument("--notes", default="")
    args = parser.parse_args()

    result = send_telegram_alert(
        title=args.title,
        content_type=args.content_type,
        status=args.status,
        url=args.url,
        notes=args.notes,
    )
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
