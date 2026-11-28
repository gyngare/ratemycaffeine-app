# Mobile checkpoint 4, 28 Nov 2026 (after phases 5 and 4: install, offline, engagement)

Page and flow suite: 84 of 84 clean on 5 phone sizes (dev server).
PWA suite against `next start` (Pixel 7, Chromium): manifest and icons, offline from cache, offline screen,
passport never cached. 3 of 3 passing, twice in a row.
Migration 0004 tested on PGlite: runs twice cleanly, votes record the device id, Elo unchanged.
Push endpoints: cron refuses without CRON_SECRET, dry runs return counts. Real delivery needs migration
0004 and a real phone (see MANUAL.md).
