# ratemycaffeine

Work friendly cafes in Jakarta Selatan, plus head to head drink battles.

- **Cafes** are pre-loaded from OpenStreetMap (free), so users never add places themselves.
- **Work scores** (wifi, plugs, quiet) come from user check ins.
- **Photos** come from check ins: the newest check-in photo becomes the cafe's cover.
- **Drink battles** rank drinks with Elo. Drinks come from owner menus and check ins.
- **Story cards** (9:16 PNGs) for sharing ranks, cafe badges and passports to Instagram or TikTok.

## Setup

```bash
corepack enable
pnpm install
cp .env.example .env   # fill it in
```

1. **Database:** run `supabase/migrations/0001_jaksel_mvp.sql`, then `0002_checkin_photos.sql`, in the Supabase SQL editor.
2. **Import cafes (free):** `pnpm import:osm --dry-run` to preview, then `pnpm import:osm`. Use `--from-cache` to re-save without contacting OpenStreetMap.
3. **Run:** `pnpm dev`.

Without Supabase keys, local dev shows clearly labeled demo data so every page can be worked on.

### Optional, paid: Google Places

`pnpm seed:cafes` and `pnpm score:cafes` use Google Places (billed per call) and Claude. They are off by default: `GOOGLE_MAPS_API_KEY` is not set.
Before turning them on, set a daily quota on Places API (New) in Google Cloud. Seeding stops at 300 calls per run (`--max-calls`), scoring at 100 cafes (`--limit`).

## Operations

- **Approve an owner claim** after checking the owner (for example by DM from the cafe Instagram):
  `select approve_claim('<claim id>');` in the SQL editor. This links the owner and imports their menu into battles.
- **Pending claims:** `select * from cafe_claims where status = 'pending';`
- **Take down a photo:** delete it in Storage > `checkin-photos`, then clear it with the two `update` lines at the end of `0002_checkin_photos.sql`.

## Notes

- OpenStreetMap data is © OpenStreetMap contributors (ODbL). Keep the credit in the site footer.
- Google Places terms limit how long Places content can be stored, if you use the Google scripts.
- Rate limits and the battle token replay guard are in memory, per server instance. Move them to a shared store (for example Upstash Redis) if you run several instances.