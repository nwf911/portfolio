# Brand Worlds V6.3 · Phase 04 — Desktop optical alignment and brand asset quality

Branch `feature/brand-worlds-v6`. Builds on phases 01–03. Not deployed.

## 1. Editorial layout (verified, kept)

Wide screens use the site frame (`--frame`, `--gutter`) in 12 columns: **text 5, separation 1, artwork 6**, mirrored in Arabic.

- `.journey-copy` is `calc(100% * 5 / 12)`, max 34rem, on the reading side.
- `.journey-frame > .journey-visual` (`grid-column: 7 / -1`, invisible) is the measurable **visual-stage rectangle**. `placeOf()` reads it with `getBoundingClientRect()` on every layout.

Browser inspection at five sizes confirmed this proportion, so it was not changed.

## 2. One destination box for everything

For each organization `arrange()` computes one box in CSS pixels (`spot.x`, `spot.y`, `spot.mark`) and uses it for:

- **the camera projection:** `state.shift` slides the picture's centre to `spot` without changing perspective;
- **the formation coordinates:** each fragment's cell on the emblem, in the logo's own pixels scaled by `spot.mark`, at the depth it already has;
- **the official overlay:** `left/top/width/height` of the `<img>`;
- **the stable reveal:** the same overlay, faded in over the fragments.

The final logo is never positioned independently.

Hand-over crops (`evidence/04-optical/handoff/handoff-1440x900-en.jpg`; rows MOE, SDAIA, Tuwaiq, AMMN; columns formation, mid-reveal, reading) show the fragment mosaic under the half-faded file in exactly the same place and scale for all four. There is no jump between the reveal and reading columns.

## 3. Optical corrections

### 3.1 Measured diagnostics

Each file was drawn at 800 px in Chromium.

| | MOE | SDAIA | Tuwaiq | AMMN |
|---|---|---|---|---|
| Painted area of its box | 14.2 % | 29.3 % | 33.1 % | 26.5 % |
| Ink centroid (x, y) | .505, .442 | .450, .413 | .489, .544 | .573, .413 |
| Character | sparse dots, bilingual name below | horizontal lockup, emblem left | one solid connected symbol | horizontal lockup, shield right |

### 3.2 Configuration (`content/journey.mjs` → `brandProfiles[*].logo.fit`)

| | MOE | SDAIA | Tuwaiq | AMMN |
|---|---|---|---|---|
| `wide` (share of the 6-column scene) | .58 → **.62** | .80 → **.66** | .42 → **.39** | .74 → **.62** |
| `tall` (share of screen height × aspect) | .44 → **.46** | .30 → **.26** | .32 → **.30** | .30 → **.27** |
| `most` (px cap) | — | — | 370 → **296** (native) | — |
| Width at 1440×900, before → after | 376 → 402 | 518 → 428 | 272 → 253 | 480 → 402 |
| Painted ink at 1440×900, before → after (px²) | 15.6k → 17.8k | 27.3k → 18.6k | 17.1k → 14.8k | 25.4k → 17.9k |

Reasons, per organization:

- **MOE.** The sparse dotted seal reads lighter than its area and sits beside the longest heading ("Ministry of Education" on two lines), so it is slightly larger. The white bilingual lockup is untouched.
- **SDAIA.** The horizontal lockup dominated, so it is reduced. Emblem and wordmark stay one file, undistorted.
- **Tuwaiq.** The solid symbol reads heavier than its area, so it is slightly smaller. It is also never wider than its native 296 px, which removes the upscaling blur at 1920 and 2560 (it was 336 px before).
- **AMMN.** Reduced to match SDAIA. The original blue and green paths, negative spaces and both wordmarks come from the untouched file.

The values bring the four marks' painted areas within about 15–19k px² of each other; they were not forced equal.

### 3.3 Visual centring (`journey.js`)

`read()` now computes each mark's alpha-weighted ink centroid from the same pixels already sampled for the fragment cells. On wide screens `placeOf()` moves the shared box by **half** of the centroid's offset from the box centre, so the visual middle sits on the column's axis and level with the text's middle:

- SDAIA moves about 11 px toward the wordmark;
- AMMN moves about 15 px toward the wordmark;
- MOE and AMMN move down slightly, because their ink sits high.

Because the box is shared (§2), fragments and file move together. Phones keep the band centre, because the menu-clearance rule from Phase 03 depends on symmetric margins. NA. is the site's own type and stays exactly centred.

## 4. Asset provenance and quality

| | File | Status |
|---|---|---|
| MOE | `moe.svg` (vector) | Unchanged; official, sha `8c7ee68b…` |
| SDAIA | `sdaia.svg` (vector) | Unchanged; official, sha `6d1aaa90…` |
| Tuwaiq | `tuwaiq-symbol.webp` (296 × 207 raster) | **Not replaced.** Re-verified byte-identical to `tuwaiq.edu.sa/img/logo-v2/logo.webp`. `…/logo-v2/logo.svg` → 404. `tuwaiq.edu.sa/img/logo.svg` is a 3037 × 1311 PNG wrapped in SVG (not a vector), showing the full lockup, and its symbol carries an extra inscription. Cropping it would modify an official file and change the variant, so it awaits owner approval. No redrawing, tracing or AI upscaling. Mitigation: shown at most at native size. The manifest `status` records this. |
| AMMN | `ammn-lockup.svg` (vector) | Unchanged; official, sha `f7649772…` |

No logo was mirrored, recoloured, cropped or redrawn. Arabic mirrors the layout, never the marks.

## 5. Tests

Evidence in `evidence/04-optical/`; headless Chromium with SwiftShader.

| Run | Frames | Mismatch | Two organizations | Text under stage | Overflow | Console |
|---|---|---|---|---|---|---|
| Desktop rest: 1280×720, 1440×900, 1536×864, 1920×1080, 2560×1440 × EN/AR | 70 | 0 | 0 | 0 | 0 | 0 |
| Phone recheck after desktop changes: 320×568, 390×844, 768×1024 × EN/AR | 42 | 0 | 0 | 0 | 0 | 0 |

Logo box against text centre, from `matrix/state-chapters.json`, as width and vertical centre in px:

| 1440×900 EN | MOE | SDAIA | Tuwaiq | AMMN |
|---|---|---|---|---|
| Before | 376 w, cy 385 | 518 w, cy 380 | 272 w, cy 378 | 480 w, cy 388 |
| After | 402 w, cy 394 | 428 w, cy 386 | 253 w, cy 374 | 402 w, cy 396 |
| Text block centre | 377 | 371 | 370 | 380 |

The box centres sit 4–17 px below the text centre by design: the ink centres (box + optical offset) sit on it.

Before/after sheets:

- `sheets/before-after-1440x900-en.jpg`, `-1440x900-ar.jpg`, `-1920x1080-en.jpg`, `-1280x720-ar.jpg`: top row baseline, bottom row now.
- `handoff/handoff-1440x900-en.jpg`: registration.

`node --test`: 28/28.

## 6. Limitations

- The judgement of optical weight is visual plus measured. None of the four identity manuals (clear space, minimum size) could be obtained, so brand clear-space rules are approximated by the column margins.
- Tuwaiq remains a raster. On 2× displays at 296 CSS px it is upscaled 2×, softer than the vector marks. A vector master from the academy is the only clean fix.
- Desktop whitespace below short chapters (D7) remains partly: each chapter still occupies about one screen of scroll, because the scene needs that distance to play. Scroll pacing is reviewed in Phase 06.
