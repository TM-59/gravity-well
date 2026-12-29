# Records and evolving title hero (#131)

## Catalog (15 items, 4 shelves)

- **Scenes Read (`scenes`, 7)**: `scene.dock`, `scene.route`, `scene.beacon`, `scene.flare`, `scene.ilse`, `scene.silence`, `scene.quay`. Spoilers (`flare`, `ilse`, `silence`) use generic non-spoiler locked hints.
- **Endings Reached (`endings`, 2)**: `ending.turned`, `ending.held`.
- **Buoy Paths (`routes`, 2)**: `route.lark`, `route.wick`.
- **Flight Feats (`feats`, 4)**: `feat.first_leg`, `feat.clean_run`, `feat.hohmann`, `feat.manual_burn`.

## Percentage, redaction, and persistence

- Completion percentage is `floor(unlocked * 100 / total)` and reaches `100%` only when all 15 items are unlocked (`<= 99%` with any 1 item missing; `0%` on a fresh start).
- Locked entries never pass real titles or descriptions into the view model or DOM: they render dark geometric inline SVG silhouettes with geometric padlocks (zero emoji), `???`, and spoiler-free hints.
- Persistence uses `localStorage['gravity-well.collection.v1']`, independent from URL language parameters and gameplay state. Unknown IDs survive round-trips; malformed JSON degrades safely.
- The 5-stage evolving title hero (`assets/art/title-stage-0.jpg` .. `title-stage-4.jpg`, derived from `assets/art/observatory.jpg` and documented in `docs/art-direction.md`) is computed strictly from the same collection state, progresses monotonically, and loads only the active stage image on startup.

## Verification

- `make web && node scripts/records-test.mjs`: verifies catalog uniqueness, EN/JA i18n coverage, percentage bounds (`0%`, `<= 99%`, `100%`), strict non-leakage on locked cards, unknown-ID persistence, malformed-JSON fallback, monotonic 5-stage progression, and a real compiled-WASM automated playthrough reaching `15 / 15` (`100%`).
- `make check-style`, `make test`, `make bench`, `make help-check`, `make smoke`, playability gate, and desktop (`1280x720`), mobile portrait (`390x844`), and mobile landscape (`812x375`) EN/JA screenshots + text-hidden hero stage screenshots.
