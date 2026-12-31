# Shared Lightweight Assets

Keep only **small, persistent, reusable** studio assets here:
- `fonts/` — Optional `.woff2` / `.ttf` display & serif fonts (e.g., Oswald, Playfair Display, Inter, JetBrains Mono)
- `luts/` — Optional lightweight color-grading metadata or `.cube` LUT files
- `sfx_cache/` — Optional real CC0 sound effects (`.mp3` / `.wav`) downloaded once from Freesound so repeated CI runs don't re-fetch them

> Do **not** commit raw 1080p B-roll clips or rendered MP4s into this directory.
