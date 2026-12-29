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

## The Ice Run: scene pictures and portraits (#133)

Four key scenes have pictures of their own (Lamp Quay one per ending), the other three share the view from your seat, and each speaker has a portrait. All but the flare are original designs made for this game with the open model FLUX.2 [klein] 4B (Apache-2.0) from the prompts below. There is no reference image, no third-party material and no named style or work.

Size 1152 × 656 (the portraits of Ilse and Pell 768 × 768), 4 steps. The outer 3 % was cut off, the scenes were saved as progressive JPEG and the portraits are 256 × 256 crops.

Every prompt starts with "Painterly science fiction concept art illustration, deep navy and warm amber light, weathered industrial spacecraft interiors, soft film grain" and ends with "Main subject in the centre of the frame, wide cinematic composition, dark calm lower edge. No text, no letters, no logo, no border."

| File in `assets/art/` | Shown in | Prompt (the part of its own) | Seed |
|---|---|---|---|
| `scene-dock.jpg` | Inner Dock, last shift | a woman of sixty with cropped white hair and a worn orange work suit stands with one hand on a large round pump wheel in a small space dock, frost covered pipes, blocks of blue ice in an open cargo hold, a round window shows a glowing orange star | 11 |
| `scene-beacon.jpg` | The buoy | a young man with curly dark hair and a patched teal quilted jacket lifts a lit amber lantern onto a hook at the end of a long dim space quay, a round radar board with one bright green dot | 11 |
| `scene-flare.jpg` | The flare | the right part of `title-stage-3.jpg` above, the same tug under the same flare, cropped to 16:9 | none |
| `scene-quay-pod.jpg` | Lamp Quay, turned back | the same young man in an open round airlock door holding one lit lantern in each hand, facing the viewer with a quiet sad face | 11 |
| `scene-quay-early.jpg` | Lamp Quay, held the heading | in a warm space canteen the same young man stands at a large round window beside one lit lantern, his back turned, two small children at a table hold metal cups of water | 11 |
| `scene-cockpit.jpg`, `face-you.jpg` | The other scenes, and you | no face: two hands in worn grey space gloves hold the control levers of a small dark tug cockpit, a small orange star through the front window | 11 |
| `face-ilse.jpg` | Ilse | head and shoulders portrait of the woman, calm tired face, orange glow from one side, plain dark metal wall behind | 11 |
| `face-pell.jpg` | Pell | head and shoulders portrait of the young man, open hopeful face, amber lamp light, plain dark window behind | 11 |

Each picture was opened at full size before it was taken: hands, faces, stray letters and broken shapes. One picture was made for each prompt. The one for the flare was turned down: "tug" had become a harbour boat floating in space, so that scene uses the title's own flare picture instead. The others passed.

None of them is part of the first load. A scene asks for its picture when it opens, the picture fades in when it has arrived, and the words never wait for it. With the pictures blocked, the scene reads on the plain panel (`node scripts/voices-smoke.mjs` reads a run that way too).
