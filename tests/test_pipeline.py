"""Unit tests for the evergreen-doc-engine Python director & publish pipeline."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.director.freesound_sfx import attach_sfx_to_manifest
from engine.director.safety_gate import evaluate_script
from engine.director.scene_director import direct_episode
from engine.director.shorts_extractor import extract_top_shorts
from engine.director.voice_and_align import estimate_word_timestamps
from publish.cleanup_artifacts import cleanup_local_paths
from publish.youtube_uploader import build_metadata


def test_safety_gate_passes_sample_script() -> None:
    script = (ROOT / "episodes/sample-wework/script.txt").read_text(encoding="utf-8")
    report = evaluate_script(script, title="The $47 Billion Illusion")
    assert report["status"] in {"PASS", "WARN"}
    assert report["blockers"] == []
    assert report["monetization_score"] >= 80


def test_safety_gate_blocks_severe_violation() -> None:
    report = evaluate_script("Here is a guaranteed return 100% risk-free investment scheme.")
    assert report["status"] == "FAIL"
    assert len(report["blockers"]) >= 1


def test_scene_director_anti_repetition_and_word_sync() -> None:
    script = (ROOT / "episodes/sample-wework/script.txt").read_text(encoding="utf-8")
    words = estimate_word_timestamps(script)
    assert len(words) > 40
    assert words[-1]["end"] > words[0]["start"]

    manifest = direct_episode(
        episode_id="sample-wework-47b",
        title="The $47 Billion Illusion",
        theme="wework_gold",
        script_text=script,
        timestamps_data={"words": words, "durationSec": words[-1]["end"] + 0.5},
    )
    scenes = manifest["scenes"]
    assert len(scenes) >= 8

    # Anti-repetition rule: never same trigger twice in a row
    for prev, curr in zip(scenes, scenes[1:]):
        assert prev["trigger"] != curr["trigger"], (
            f"Back-to-back duplicate trigger {curr['trigger']} between {prev['id']} and {curr['id']}"
        )

    # First scene should be high-impact ink reveal
    assert scenes[0]["trigger"] == "ink_splash_reveal"
    # Dollar amounts should map to counter_roll
    assert any(s["trigger"] == "counter_roll" for s in scenes)
    # Every scene should declare a locked 12-18 frame TransitionLibrary transition
    valid_transitions = {
        "glass_pass_through",
        "zoom_through",
        "paper_tear",
        "ink_splash",
        "whip_pan",
        "match_cut",
    }
    for sc in scenes:
        assert sc["transition"] in valid_transitions
        assert 12 <= sc["transitionFrames"] <= 18


def test_shorts_extractor_selects_three_non_overlapping_shorts() -> None:
    script = (ROOT / "episodes/sample-wework/script.txt").read_text(encoding="utf-8")
    words = estimate_word_timestamps(script)
    manifest = direct_episode(
        episode_id="sample-wework-47b",
        title="The $47 Billion Illusion",
        theme="wework_gold",
        script_text=script,
        timestamps_data={"words": words, "durationSec": words[-1]["end"] + 0.5},
    )
    shorts = extract_top_shorts(manifest, count=3, target_duration_sec=14.0)
    assert 1 <= len(shorts) <= 3
    for a, b in zip(shorts, shorts[1:]):
        assert a["startSec"] + a["durationSec"] <= b["startSec"] + 0.01


def test_freesound_sfx_never_synthesizes_beeps(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.delenv("FREESOUND_API_KEY", raising=False)
    scenes_file = tmp_path / "scenes.json"
    scenes_file.write_text(
        json.dumps({"episodeId": "t", "scenes": [{"id": "s1", "trigger": "red_strike_stamp", "sfx": []}]}),
        encoding="utf-8",
    )
    out_dir = tmp_path / "sfx"
    cache_dir = tmp_path / "empty_cache"
    cache_dir.mkdir()
    summary = attach_sfx_to_manifest(scenes_file, out_dir, cache_dir)
    assert summary["downloaded"] == 0
    assert summary["skipped"] == 1
    assert list(out_dir.glob("*.mp3")) == []
    assert list(out_dir.glob("*.wav")) == []


def test_youtube_metadata_links_short_to_long_form() -> None:
    meta = build_metadata(
        title="How $39 Billion Vanished",
        description="Quick breakdown.",
        tags=["finance"],
        privacy="private",
        category_id="27",
        is_short=True,
        long_form_url="https://www.youtube.com/watch?v=ABC123",
    )
    assert "#Shorts" in meta["snippet"]["title"]
    assert "https://www.youtube.com/watch?v=ABC123" in meta["snippet"]["description"]
    assert meta["status"]["privacyStatus"] == "private"


def test_cleanup_removes_heavy_temp_files(tmp_path: Path) -> None:
    dummy = tmp_path / "episode.mp4"
    dummy.write_bytes(b"0" * 4096)
    res_dry = cleanup_local_paths([dummy], dry_run=True)
    assert dummy.exists()
    assert len(res_dry["removedFiles"]) == 1

    res_real = cleanup_local_paths([dummy], dry_run=False)
    assert not dummy.exists()
    assert len(res_real["removedFiles"]) == 1
