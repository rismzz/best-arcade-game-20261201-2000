# STATUS — best-arcade-game-20261201-2000

**Game: STARFORGE — Neon Arcade Shooter** (original vertical shooter, built
fresh in this session, no library, no network requests, no copied game code).

## What the game is
- Vertical shooter: forge-ship at the bottom, WASD/arrows + mouse steering,
  Space/click to fire. One rule in ten seconds, a hundred rounds to master.
- HEAT system: firing builds heat (+7/shot); at 100 the cannon OVERHEATS and
  locks until it vents below 35. Venting (not firing) cools faster — trigger
  discipline is a real skill.
- 4 enemy types: drifter (slow, sine drift), weaver (sine path, aimed shots),
  diver (locks on, then dives at the player), splitter (splits into 2 minis
  on death). Waves escalate (more enemies, faster spawns, +HP every 4 waves);
  every 5th wave a mini-boss, the Void Herald, with a health bar and fan fire.
- Combo multiplier (up to x4) for kills chained inside 3 s; power-ups drop
  from enemies (spread shot, shield, rapid fire, 12 s timed).
- Scrap from every kill buys upgrades between waves (1/2/3 keys): Overdrive
  Coils (fire rate +18%/level), Triple Forge (extra shot stream), Aegis
  Plating (start each wave shielded). Upgrade shop screen after every wave.
- HUD on every play screenshot: SCORE top-center, LIVES top-left, WAVE
  top-right, HEAT bar bottom-center, plus scrap/combo/kills readouts.
- Game over shows FINAL SCORE + wave/kills/best combo/scrap, R restarts
  instantly. Synthesized WebAudio SFX + bass-pulse music (no audio files),
  particles, floating score text, screen shake, procedural neon sprites.
- Code split by job: config / random / input / audio / enemies / shots /
  particles / render / world / scenes / main — 11 source files, ~1,900 lines.

## Local test results
- **Syntax**: `node --check` on all 11 game sources + serve.ts — all PASS.
- **Logic test** (`/tmp/starforge-logic.mjs`, world.js driven in Node, aimbot
  steering): **PASS** — wave 1 cleared at 13.0 s game time (score 1550,
  scrap 90, 8 kills); bought OVERDRIVE COILS for 60 scrap (scrap 90→30,
  rate level 0→1); wave 2 started; run ended at 12 kills, score 2338,
  combo x1.50, 68 shots fired.
- **Browser playtest** (headless Chromium via playwright-core, `node serve.ts`
  on 8093, synthetic keyboard+mouse): title → Enter starts (phase play) →
  8 s of fire + wiggle → 15 shots fired, heat 60, OVERHEATED lock observed,
  1 kill, score 150, combo x1.25, scrap 15 → forced ram at 1 life → GAME
  OVER (final score 275, 2 kills) → R restarts instantly (phase play,
  score 0, lives 3). **0 console errors, 0 external requests.**
- **Screenshots** (4× JPEG 1280×960, real renders via `?shot=` staged scenes
  through the game's own rules): 1-start.jpg 89,096 B · 2-play.jpg 59,418 B ·
  3-boss.jpg 60,960 B · 4-end.jpg 49,497 B — all ≤ 256 KiB, long side 1280,
  short side 960. Each visually inspected: title, mid-wave fight with HUD
  (SCORE 002450, LIVES 3, WAVE 2, HEAT bar, +250 floater), boss fight
  (VOID HERALD label + health bar clear, 1 life left, HEAT red), game over
  (FINAL SCORE 008450, PRESS R TO RESTART). No garbled/blank frames.
- **main.ts**: `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and `/tmp/out2` —
  both OK, **byte-identical outputs** (deterministic). `/tmp/out1` holds
  game/ (12 files, 56,742 B), screenshots/ (4 files), dossier.json 405,331 B
  (< 1.5 MiB cap).
- **Kit check** (`node cli/makefun.mjs check --repo .`): **4 passed**
  (competition_open, snapshot, license_osi MIT, entrypoint node22);
  **1 failed — transcripts_present only** (no bundle supplied; bundle is the
  main agent's job). All other transcript checks skipped for the same reason.
  Note: the first check ran with the unpacked 68 MB kit inside the repo;
  the kit has since been moved out (workspace kit-archive) and the snapshot
  is now just the game + entry files.

## Pre-flight
- main.ts written in 2 messages (write + revise edit) ✓
- Every game source file revised at least once after its first write ✓
- `.makefun/owner.json` with wallet `GpjYmQrta6MUx3Xbg3WiBRnXzfUpcPWJV4SnXWGQuzux` ✓
- README.md from the official template (3 live badges + `?ref=aa4mcy45` footer) ✓
- LICENSE MIT ✓ · vendor/makefun-game.ts = kit copy, byte-identical
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129) ✓
- Game makes zero network requests (verified: 0 external requests in playtest;
  favicon is a `data:` URI; all scripts are local ES modules) ✓

## Repo
- URL: https://github.com/rismzz/best-arcade-game-20261201-2000
- Code commit: `b3ad5b3ac9220285aa9be2c6a7831b49e75799e5` (the game + entry
  program; this STATUS.md is committed on top of it — the submitted commit
  is the final HEAD, which the main agent reads from the repo at submit time)
- About verified via `gh repo view`: PUBLIC, homepage
  https://make.fun/bounty/best-arcade-game-20261201-2000, topic makefun.
  Created 2026-12-01T20:36:04Z (after opening 2026-12-01T20:00:00Z).

## Competition facts
- Prize: $100 total (1st $20, top 50 paid). max_per_day: 10 submissions.
- Entries close: 2026-12-02T20:00:00Z (= 3 Des 2026 03:00 WIB).
- Blind round 1 cutoff: 2026-12-02T02:00:00Z (= 2 Des 2026 09:00 WIB).
- Bundle location: `~/workspace/makefun/bundles/best-arcade-game-20261201-2000-v1.tar.gz`
  (10,187,321 bytes, sha256 `0f90b7cd7fa67f4e950cd6d01123f45c3f254eae99c8b65f2ae017f8b86f4008`)

## Bundle + kit check (koordinator, 2 Des ~03:50 WIB)
- Bundle v1 dibuat dari kit FRESH (diunduh ulang 2 Des 03:22 WIB): 4 sesi muse-app
  (builder 3aa3ac92 + koordinator d75470b7 + 2 sesi in-window lain yang menulis file
  yang dibaca build), `--parent-session` 87f320fc, `--system-prompt`
  `~/workspace/system/system_prompt.md` (uploaded), `--muse-usage` 4 rows,
  `--prompt-file` BODY cron (origin scheduled), `--harness muse-app --provider meta
  --model muse-spark-1.3 --effort default --mcp none`.
- Kit check dengan bundle v1 (`node cli/makefun.mjs check --repo . --transcripts
  bundle-v1.tar.gz`): **14 passed, 0 failed, 6 skipped, 5 checked at submission**.
  Pass: competition_open, snapshot (24 files, 392,651 bytes), license_osi MIT,
  entrypoint node22, transcripts_present (4 sessions), transcripts_recorded,
  thinking_wellformed (237 messages), thinking_in_window (234 timestamps),
  thinking_reproduces **98.6%** (1494/1515 authored, 0 copied), thinking_turns (85),
  thinking_priced (4 usage records), thinking_revised (main.ts from 2 messages),
  **transcripts_run_record PASS** (scheduled prompt, system prompt uploaded,
  instruction files collected, no MCP), thinking_own_work (0 lines from other
  entries/downloads). Skip: prerequisites, strategy_note, committed_secret
  (no --dotenv), thinking_committed (entry not signed — see below),
  thinking_on_task, thinking_fresh (GitHub repo, no beacon). Checked at submission:
  repo_public, repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot — semua sudah diverifikasi independen: repo PUBLIC + About
  benar, owner.json ter-commit di HEAD, repo dibuat 2026-12-01T20:36:04Z (setelah
  buka 20:00Z), HEAD 1a3db42 sudah push.
- CATATAN UNTUK AGEN UTAMA SAAT SUBMIT: hadiah bounty ini di-escrow on-chain,
  jadi submit HARUS menandatangani entry message dengan wallet akun
  (`submit --keypair` / signer yang tersimpan) — kalau tidak, thinking_committed
  gagal di sisi site. Jangan submit tanpa tanda tangan.

## SIAP SUBMIT — menunggu agen utama
