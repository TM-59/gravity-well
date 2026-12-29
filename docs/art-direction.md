# M4 art direction and decisions on the artwork

Style: **ink-coloured space, ivory hulls and copper machinery, unified as precise hard-SF artwork with quiet instrument displays.**

## Observations before the change

The old screen had only an enlarged-text star, moon, ship and trail, with no scales, units or colour legend on screen.
Frame 45 of the GIF output by the old C renderer is saved as `images/before.png`.
The original terminal, GIF and CSV/SVG remain, and a browser display was added on top of the same C integration.
There are no characters or enemies, so the visibility of the spacecraft and orbit observation came first.

## Production and decisions

On 2026-10-25, 2 images were generated with Codex built-in image_gen and both adopted. They were made without referring to existing works or third-party images.

| Artwork | Output and actual use | Visual check and decision |
|---|---|---|
| `assets/art/observatory.jpg` | 1600×534 / 94,114 B. Shown directly with the header's img | the hull, tanks and radiators are readable, with no garbled text, people or logos. The horizon looks like an illustration of a fictional body rather than a photo of a star, so it is adopted as decorative art labelled ARTIST'S IMPRESSION |
| `assets/art/tug-sprite.png` | 384×576 RGBA / 187,118 B. Drawn with Canvas drawImage at the ship's position and heading | visually checked the nose up, the engines down and the asymmetry of tanks and radiators. Adopted with its transparent alpha. The heading is readable on the real screen even when scaled down |

Only compression and scaling were applied; the design of the artwork was not redrawn.
Not relying on colour alone, the moon is a ring, the ship a top view, the trail a solid line, the reference circles dashed and the velocity an arrow.
The ship size and the star symbol are enlarged for visibility. The artwork is not used for gravity, collision or numbers.

## Prompts (final, in English)

### Header

Use case: stylized-concept. Asset type: decorative panoramic header illustration for an orbital mechanics simulator called Gravity Well. Original hard-science spacecraft art, painterly precision, restrained cinematic concept painting with clear shapes, deep ink blue space, warm ivory hulls, oxidised copper accents and subtle cold cyan engine light. A small asymmetric uncrewed research tug with twin cylindrical fuel tanks, compact docking nose, thin antenna and a long radiator passes above the curved shadowed limb of an amber sun; a tiny gray moon far in the upper distance. Wide 3:1 composition, spaceship in the right half, generous dark negative space left for typeset interface text added separately. The light creates beautiful fine rim edges and readable hull panels; quiet sense of orbital scale. No people, no explosion, no orbital tracks, no diagram, no text, no lettering, no insignias, no logo, no watermark, no recognizable existing spacecraft/IP. This is illustrative decoration; it must not present a scientific plot.

### Top-down ship sprite

Use case: stylized-concept. Asset type: top-down spacecraft sprite for the orbital map of a scientific simulator. One single original uncrewed orbital research tug, straight orthographic overhead view, with its nose pointing exactly toward the TOP of the image, engine bells to the BOTTOM. Long compact central ivory docking nose, a pair of cylindrical cream fuel tanks flanking the spine, small asymmetrical dark radiator fins and copper mechanical hardware, tiny cyan lights. Match a precise painterly hard-science illustration, realistic engineering without borrowing any existing spacecraft design. Entire silhouette fully contained, ample transparent margin on all sides, crisp readable silhouette at small sizes, balanced near the center. No floor, no stars, no planets, no perspective, no shadow outside silhouette, no thrust flame, no people, no labels, no letters, no watermark. Transparent background.

## Basis for the scientific display

[NASA: Chapter 4 — Trajectories](https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/)
was checked on 2026-10-25 and used as the basis for showing the transfer via an ellipse and the speed matching on the target orbit.
No text or images were copied. The dimensionless values and the moon's circular orbit in this work are an original simplified model.
Manual mode has the moon's pull and the Hohmann demo the star only; the difference between modes is stated on screen.

## Verification and limits

Real screens are `images/observatory.jpg`, `manual-flight.jpg`, `transfer.jpg`, `circularized.jpg` and `mobile.jpg`.
The measurements and checks are in [validation.md](validation.md) and [validation.json](validation.json).
The art score is a proxy metric for the materials and does not measure how good the pictures are or how fun the play is. A person's first play and real devices are unverified.

## Progress-responsive title hero stages (#131)

Five lighting and atmosphere stages (`assets/art/title-stage-0.jpg` through `assets/art/title-stage-4.jpg`, 1600 × 534 progressive JPEG, 42–87 KB each) are derived directly from the original `assets/art/observatory.jpg` illustration using Pillow color-channel relighting and screen-blended bloom masks (no external APIs, no third-party assets, and no bare geometric placeholders):

| Stage | File | Trigger (from `gravity-well.collection.v1`) | Visual change |
|---|---|---|---|
| 0 | `assets/art/title-stage-0.jpg` | Initial state (`0%`) | Deep eclipse: cold shadowed space, dark limb, engines off |
| 1 | `assets/art/title-stage-1.jpg` | First unlock (`>= 1` record) | Cyan ion engine plumes and blue hull rim-light flare against dark space |
| 2 | `assets/art/title-stage-2.jpg` | Early progress (`>= 25%` or buoy/beacon) | Golden amber sun limb illuminating the ivory and copper tug |
| 3 | `assets/art/title-stage-3.jpg` | Late crisis (`>= 55%` or `flare`/`ilse`/`silence`) | Crimson-orange solar flare corona sweeping over the horizon and hull |
| 4 | `assets/art/title-stage-4.jpg` | Any ending reached or `>= 85%` | Radiant golden-white sunrise over Lamp Quay flooding the upper sky |

Only the single active stage image is loaded on entry; advancing a stage crossfades smoothly (`1.4s`, instant under `prefers-reduced-motion: reduce`).
