# `evergreen-doc-engine`

Pure-code, audio-driven, **MagnatesMedia-caliber 2.5D Motion Graphics & Documentary Studio** built with **Remotion 4 + React 19 + FFmpeg + Python 3.12 + GitHub Actions**.

Designed to run completely on **CPU-only GitHub Actions runners**, produce cinema-grade parallax documentaries with **zero frozen frames**, extract **3 high-retention 9:16 Funnel Shorts** pointing to the Long-Form video, optionally publish via YouTube Data API v3 (`DRY_RUN=true` by default), and immediately purge heavy artifacts so storage never fills up.

---

## Architecture

```text
evergreen-doc-engine/
├── .github/workflows/
│   ├── produce_episode.yml        # Full pipeline: Script -> Safety -> TTS -> Assets/SFX -> Render -> QA -> Shorts -> Upload -> Cleanup
│   ├── daily_cleanup.yml          # Scheduled failsafe (04:00 UTC) to purge stale Actions artifacts
│   └── render_preview.yml         # Fast 720p preview & 4x3 contact-sheet QA workflow
├── engine/
│   ├── core/
│   │   ├── CameraRig.tsx          # Overlapping Null-Camera (X/Y/Z parallax + continuous micro-drift)
│   │   ├── DepthLayerStack.tsx    # 4-layer depth stack with Gaussian DOF blur & drop shadows
│   │   ├── ThemeProvider.tsx      # 5 adaptive brand color-grading palettes
│   │   └── OpticalPolish.tsx      # Animated 35mm grain, paper fibers, chromatic fringe, light leaks, vignette
│   ├── triggers/
│   │   ├── InkSplashReveal.tsx    # Organic SVG displacement ink-bleed reveal
│   │   ├── GlassPassThrough.tsx   # Aperture zoom-through with dynamic blur & glass light sweep
│   │   ├── DocumentSpotlight.tsx  # 3D-tilted BBC/news/SEC S-1/tweet card + highlighter sweep
│   │   ├── CounterRoll.tsx        # Rolling numbers ($0 -> $47B) + crash drop + sparkline
│   │   ├── BarChartRace.tsx       # Comparison bar race with shimmer
│   │   ├── RedStrikeStamp.tsx     # Brush-stroke red X + slamming stamp + recoil shake
│   │   ├── WaveformQuote.tsx      # Portrait/monogram + live animated waveform quote
│   │   ├── FilmstripSlide.tsx     # Perforated 35mm timeline filmstrip + line connector draws
│   │   └── SilhouetteFallback.tsx # Rim-lit silhouette figure + volumetric spotlight cone
│   ├── director/
│   │   ├── safety_gate.py         # Pre-TTS YouTube monetization & defamation checker
│   │   ├── voice_and_align.py     # edge-tts (-14 LUFS loudnorm) + word-level timestamps.json
│   │   ├── asset_collector.py     # Copyright-safe Wikimedia Commons / Pexels visuals
│   │   ├── freesound_sfx.py       # Freesound API v2 real SFX fetcher (NO synthetic Python beeps!)
│   │   ├── scene_director.py      # script + timestamps -> anti-repetition scenes.json
│   │   ├── shorts_extractor.py    # Selects 3 non-overlapping 9:16 Funnel Shorts
│   │   └── qa_check.py            # freezedetect, ebur128 (-14 LUFS), 4x3 contact sheet
│   ├── DocumentaryComposition.tsx # Full 16:9 composition
│   ├── ShortsComposition.tsx      # Vertical 9:16 Funnel Short composition
│   ├── KineticCaptions.tsx        # Word-synced highlighted captions
│   ├── SceneRenderer.tsx          # Maps scene triggers -> 2.5D rig + SFX cues
│   └── Root.tsx                   # Registers Documentary & FunnelShort + demo episode
├── publish/
│   ├── youtube_uploader.py        # Resumable YouTube Data API v3 uploader (DRY_RUN=true default)
│   ├── telegram_notifier.py       # Optional Telegram Bot status alerts
│   └── cleanup_artifacts.py       # Local heavy-file & GitHub Actions artifact purger
├── shared_assets/                 # Lightweight persistent textures, fonts, LUTs, SFX cache
├── references/                    # Drop MagnatesMedia editing reference notes/clips here
├── episodes/sample-wework/        # Lightweight episode JSON + narration script
└── tests/test_pipeline.py         # Pytest suite for director & publish modules
```

---

## Quick Start (Local)

```bash
# 1. Install Node & Python dependencies
npm install
pip install -r requirements.txt

# 2. Type-check & launch Remotion Studio (built-in 9-trigger demo!)
npm run typecheck
npm run studio

# 3. Run Python director pipeline tests
pytest -q

# 4. Run dry-run pipeline on the sample episode
python3 engine/director/safety_gate.py --script episodes/sample-wework/script.txt --title "The $47 Billion Illusion"
python3 engine/director/voice_and_align.py --script episodes/sample-wework/script.txt --out-audio out/vo.mp3 --out-timestamps out/timestamps.json --estimate-only
python3 engine/director/scene_director.py --episode-id sample-wework --title "The $47 Billion Illusion" --theme wework_gold --script episodes/sample-wework/script.txt --timestamps out/timestamps.json --output out/scenes.json
python3 engine/director/shorts_extractor.py --scenes out/scenes.json --output out/shorts_manifest.json
```

---

## GitHub Actions Secrets (Optional until Live Publish)

| Secret | Purpose |
| --- | --- |
| `FREESOUND_API_KEY` | Real CC0/CC-BY SFX previews from Freesound API v2 (**no synthetic beeps are ever generated if unset**) |
| `PEXELS_API_KEY` | Optional stock photos (falls back to Wikimedia Commons public domain) |
| `YOUTUBE_CLIENT_ID` | YouTube Data API v3 OAuth2 Client ID |
| `YOUTUBE_CLIENT_SECRET` | YouTube Data API v3 OAuth2 Client Secret |
| `YOUTUBE_REFRESH_TOKEN` | YouTube Data API v3 OAuth2 Refresh Token (`youtube.upload` scope) |
| `TELEGRAM_BOT_TOKEN` | Optional Telegram Bot status notifications |
| `TELEGRAM_CHAT_ID` | Optional Telegram target chat ID |

---

## Safety, Motion & Storage Guarantees

- **Locked deterministic motion**: All transforms, blurs, masks, and opacities are driven strictly by Remotion's `useCurrentFrame()`, `interpolate()`, and `spring()` — **no** real-time GSAP tickers, `setTimeout`, or `requestAnimationFrame`.
- **Locked motion specs** (`engine/core/motionSpecs.ts`): default easing `cubic-bezier(0.22, 1, 0.36, 1)`, parallax multipliers (`bg: 0.25`, `mid: 0.60`, `fg: 1.00`, `overlay: 1.25`), background DOF blur strictly `4px–8px` (foreground always sharp), and `12–18 frame` (@ 30 FPS) overlapping transitions in `engine/core/TransitionLibrary.tsx` (`glass_pass_through`, `zoom_through`, `paper_tear`, `ink_splash`, `whip_pan`, `match_cut`).
- **`DRY_RUN=true` & `privacyStatus=private` by default** on `publish/youtube_uploader.py` and `produce_episode.yml`. **Google API verification is required before automated `public` uploads** (unverified YouTube Data API projects automatically lock uploaded videos to `private`).
- **Zero synthetic SFX**: `freesound_sfx.py` never creates sine waves or Python beeps.
- **Zero frozen frames**: `CameraRig` drives continuous multi-frequency parallax drift, and `qa_check.py` gates every render with FFmpeg `freezedetect`.
- **Automatic cleanup**: Every production run deletes local MP4/cache files and purges stale GitHub Actions artifacts (`if: always()`), backed up by `daily_cleanup.yml`.
