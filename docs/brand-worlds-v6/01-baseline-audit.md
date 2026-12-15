# Brand Worlds V6.3 · Phase 01 — Technical audit and visual baseline

Experience & Projects page (`/experience`, `/ar/experience`). Read-only audit. No application source was changed in this phase.

## 1. Repository state

| Item | Value |
|---|---|
| Remote | `https://github.com/nwf911/portfolio.git` |
| Audited branch | `feature/experience-v5`, in sync with `origin/feature/experience-v5` |
| Audited commit | `31a64e0273e19ee69d39dde5d12df4cde20248bf` "Experience V5: optical balance, phone bands, chapter artifacts" (10 Dec 2026) |
| Uncommitted work at start | None (clean tree, no stash) |
| Work branch for phases 02–07 | `feature/brand-worlds-v6`, created from `31a64e0` |
| Build and tests at baseline | `node build.mjs` → 22 pages, 44 assets. `node --test` → 27/27 pass |

Other material in the parent folder (now under `_archive/`): `EXPERIENCE-PAGE-AUDIT.md` (an earlier audit of `feature/timed-journey`) and `journey-preview/` (V4/V5 QA). They were read for context only. Every finding below was re-verified against `31a64e0`.

## 2. Architecture (verified current)

The historical description still holds.

- **Build and runtime.** Node 24 ES modules. `build.mjs` renders `templates/` and bundles `public/` and `styles/` into `dist/worker.mjs`, served by a Cloudflare Worker (`worker.mjs`, `wrangler.jsonc`, name `personal-portfolio-staging`). No package manifest and no runtime dependencies.
- **Markup.** `templates/profile.mjs` `experiencePage()` → heading + `templates/journey.mjs` `journeySection()` + `#projects`. The journey is four semantic `<article class="journey-chapter">` with an inline SVG still plate each, one `.journey-stage` (a canvas plus `.journey-reveal` logo overlays), a `.journey-lead` and `.journey-end`, the chapter `<nav>`, and a `<dialog class="journey-viewer">`.
- **Engine.** `public/js/journey/journey.js`: native WebGL2, one canvas, 144 fragments on wide screens and 84 on phones (`grid()`). `public/js/journey/motifs.js` supplies the intermediate pictures and `compose()`.
- **Shared animation track.** The track is the scalar `shown`, with `holds` (one stretch per state) and `rest(k)`. `tick()` integrates `shown` toward `rest(chosen(scrollY))`. `draw(y)` → `locate(y)` gives `[from, to, travel]`. Within a hold, the fragments settle onto cells sampled from the logo file (`read()` → `cellsOf()`), the official file fades in over them (`mark`) and they clear (`veil`).
- **Source-image geometry sampling.** `read()` draws each logo at 440 px and reads its alpha. `cellsOf()` makes blobs (MOE) or a mosaic (SDAIA, Tuwaiq, AMMN) over the `emblem` box.
- **Sticky layout.**
  - Wide screens: the stage is `position: sticky; 100svh` behind the copy. The copy is `position: sticky` at `--journey-top`, measured per chapter.
  - Phones (< 900 px): the 44svh opaque stage no longer exists. Each chapter has a `.journey-slot` band, `clamp(9rem, 29svh, 16rem)` high and sticky for a `--run` of 16svh. `dock()` moves the stage into the band of `chosen(scrollY)`.
- **Still View.** The plain markup, shown without JS, without WebGL2, with reduced motion, or by choice (sessionStorage `journey-still`).

### Historical conditions re-checked

| Condition from previous audit | Status at `31a64e0` |
|---|---|
| Opaque 44svh sticky stage covering mobile text | **No longer present.** Replaced by per-chapter bands; 0 frames of stage-over-text in all sweeps (§5). |
| Compact content moving independently from the animation track | **Still present.** The phone stage docks by raw scroll (`dock()` → `chosen(scrollY)`) while the overlay opacity follows the track (`draw()` → `mark`). The two diverge during catch-up (§4, D3). |

## 3. Method and evidence

- Local server: `dist/worker.mjs` served through a 15-line `node:http` shim kept in the session scratchpad. No Wrangler download, nothing installed.
- Browser: Playwright (already installed) driving Chromium headless with SwiftShader WebGL2. WebGL2 was available in every run. **This is emulation, not a physical device.**
- A probe runs on each frame (in the page) and records:
  - visible official marks: overlay with its opacity, band copy, or plate;
  - which chapter text is on screen, the active nav item, and which band hosts the stage;
  - text painted over by another layer (`elementFromPoint` on every heading, role, date, bullet and artifact);
  - nav height, Projects position, horizontal overflow, console errors.
- Runs:
  - **Rest:** each chapter reached through its own nav link, 12 viewports × 2 languages.
  - **Slow:** continuous sweep, 12 % of the viewport per step, 450 ms dwell.
  - **Rapid forward:** intro → AMMN.
  - **Rapid reverse:** AMMN → MOE.
  - **Interrupted:** SDAIA → MOE → Tuwaiq within 900 ms.

Evidence (local, not committed): `docs/brand-worlds-v6/evidence/01-baseline/`

- `matrix/` holds 192 screenshots (`<w>x<h>-<lang>-<n>-<state>.jpg`) and `state-chapters.json`.
- `sweep/` holds slow-scroll frames for 390×844 and 1440×900 in EN and AR, with `state-sweep.json`.
- `rapid/` holds rapid/reverse/interrupted frames and `state-rapid.json`.
- `sheets/` holds contact sheets.

Viewports: 320×568, 375×667, 390×844, 393×852, 414×896, 430×932, 768×1024, 1280×720, 1440×900, 1536×864, 1920×1080, 2560×1440.

### Baseline totals

| Run | Frames | Logo/content mismatch | Two organizations' logos at once | Text under stage | Overflow | Console errors |
|---|---|---|---|---|---|---|
| Rest matrix (24 configs) | 168 | 33 (all ≤ 768 px) | 37 (all ≤ 768 px) | 0 | 0 | 0 |
| Slow sweep 390×844 EN/AR | 94 | 18 | 17 | 0 | 0 | 0 |
| Slow sweep 1440×900 EN/AR | 106 | 0 | 0 | 0 | 0 | 0 |
| Rapid/reverse 390 + 1440, EN/AR | 120 | see D3 | see D3 | 0 | 0 | 0 |

## 4. Confirmed defects and root causes

The numbers match the 13 known issues.

| # | Defect | Confirmed | Root cause | Where |
|---|---|---|---|---|
| D1 (1) | Future organization logos appear early | Yes, phones and tablet. At rest on MOE, SDAIA and Tuwaiq the next chapter's full logo is on screen under the current text. At the intro, the MOE logo shows under the lede. | Every band renders a static `.journey-slot-mark` (the official file) at all times, not only when its chapter is presented. | `templates/journey.mjs` (slot markup), `styles/journey.css` `.is-live .journey-slot-mark`, `journey.js` `arrange()` sets `--mark-*` per band |
| D2 (2) | Duplicate static and animated logos | Yes (37 rest frames). A static band copy and the live overlay are on screen together, and on reverse scroll the same organization can appear twice (band copy + overlay). | Same as D1, plus `dock()` and the overlay don't know about each other. | as D1 |
| D3 (3, 4) | SDAIA art with MOE text; AMMN art with Tuwaiq text | Yes, two ways: (a) static next-band copies (D1); (b) during catch-up the scene plays every intermediate hold. Rapid intro → AMMN shows the **full Tuwaiq logo** (opacity 1) in the AMMN band beside AMMN text. Reverse AMMN → MOE shows the **full SDAIA logo** in the MOE band beside MOE text. Phones also show the outgoing logo in the incoming band for ~1 s after docking (AMMN logo in the NA band, user's frame 18.0). | (b) `tick()` integrates `shown` along the fixed track and `draw()` reveals `mark` for any hold it passes through. (c) `dock()` uses raw scroll (`chosen(scrollY)`), but the overlay opacity uses the track (`a.name`), so the outgoing file is drawn in the incoming chapter's band. | `journey.js` `tick()`, `draw()` (`mark`, `veil`), `dock()` |
| D4 (5) | Unintended rectangular backgrounds | Yes, phones. Each band paints `background: var(--slot-bg)`, the chapter's own scene colour, so a navy SDAIA block sits under teal MOE text, a pale Tuwaiq block under navy SDAIA text, and so on. Desktop: none. | `.is-live .journey-slot { background: var(--slot-bg, …) }` with `--slot-bg` set per band in `arrange()`. | `styles/journey.css`, `journey.js` `arrange()` |
| D5 (6) | Mobile stage covering text | **Not reproduced at `31a64e0`** (0 occlusion frames). Remaining overlap is the floating menu button over the logo in the sticky band: SDAIA and AMMN at 320–375 px, top-right in EN and top-left in AR. | The band centres the mark at `down/2` with no clearance for `.menu-toggle.is-floating` (54 px at `max(1.1rem, safe-area)`). | `journey.js` `placeOf()` compact branch |
| D6 (7) | Oversized and unbalanced desktop logos | Yes, optical. At 1440×900 the painted ink is SDAIA ≈ 27.3k px² and AMMN ≈ 25.4k against MOE ≈ 15.6k and Tuwaiq ≈ 17.1k: the two horizontal lockups dominate. Tuwaiq is drawn at ~272 CSS px from a 296 px raster (cap 370). | `logo.fit` (`wide` .58/.80/.42/.74) is a share of the 6-column scene. No mass or visual-centre correction (SDAIA ink centroid x = .45, AMMN x = .57). | `content/journey.mjs` `brandProfiles[*].logo.fit`, `journey.js` `placeOf()` |
| D7 (8) | Excessive whitespace | Yes. Desktop: each chapter is `min-block-size: 100svh` with short copy, so the lower ~40 % of the screen is empty at rest. Phones: the empty band of the next chapter under the current text, and a 30svh tail after "NA.". | `.is-live .journey-chapter { min-block-size: 100svh }`, `.journey-lead` 45svh, `.journey-end` 100svh (desktop) / `padding-block-end: 30svh` (phones). | `styles/journey.css` |
| D8 (9) | Missing supporting certificates | Partly. Only Tuwaiq has a confirmed artifact. The Jira, IBM and Cisco credentials have no documented link to MOE, SDAIA or AMMN, and assigning them would be fabrication. **Pending owner approval** (§7). | Data, not code: `journey.chapters[*].artifacts` is empty for three chapters by design. | `content/journey.mjs` |
| D9 (10) | Inconsistent certificate hover | Partly. The Tuwaiq artifact uses `[data-pointer-preview]` (site preview, 18 px offset, clamp, .23s in / .16s out, scale .94 → 1 / 1 → .97) and `.tile-mark` scales 1.045. The thumbnail is small (7rem) and the hit area is only the link. | Reuse is correct; size and hit area are the inconsistency. | `templates/journey.mjs` `evidence()`, `styles/journey.css` `.journey-artifact`, `public/js/site.js` 290–335 |
| D10 (11) | Low-resolution Tuwaiq logo | Yes. `tuwaiq-symbol.webp` is 296 × 207 and byte-identical (sha256 `d59c3714…`) to `https://tuwaiq.edu.sa/img/logo-v2/logo.webp`. No official vector found (§6). | Asset availability. | `public/images/logos/tuwaiq-symbol.webp` |
| D11 (12) | Navigation wrapping and overlap | Wrapping: **not reproduced** (bar is 44 px at every phone width, including 320). Overlap: **yes**, "Skip to projects" is drawn at the top of its 2.75rem box, over the progress rule; the number and name run together ("01MOE"). | `.is-live .journey-nav p a { display: inline }` (more specific) blockifies inside the flex row and keeps the text top-aligned within `min-block-size: 2.75rem`. `inline-flex` on the chapter links drops the space between the number and the name. | `styles/journey.css` compact nav rules |
| D12 (13) | Projects during the final NA. reveal | Yes, phones. At the NA. rest, Projects starts at 72–75 % of the viewport height (e.g. 633 of 844). Desktop: Projects starts exactly at the fold. | `.is-live .journey-end { padding-block-end: 30svh }` after a 29svh band. | `styles/journey.css` |
| D13 (new) | Site scroll-reveal observer catches the logo overlays | Yes. `site.js` observes every `[data-reveal]`. The overlays use `data-reveal="<key>"`, so they get `translate: 0 1.5rem` with a .62s transition until first intersecting, which can put the overlay out of registration with the fragments on its first reveal. | Attribute name collision. | `templates/journey.mjs`, `public/js/site.js` 25–35, `styles/site/10-transitions.css` |
| D14 (new) | Desktop text blank during catch-up | Yes. Rapid intro → AMMN at 1440: no chapter text is readable for ~1.75 s while the scene plays through SDAIA and Tuwaiq. | Same as D3 (b). Copy opacity follows the track. | `journey.js` `draw()` `--journey-text` |

## 5. Browser evidence (selected)

- `sheets/phone-390-en-chapters.jpg`, `phone-390-ar-chapters.jpg`: next-chapter band visible at every rest (D1, D2, D4).
- `sheets/phone-320-en-chapters.jpg`: menu button over the SDAIA and AMMN logos (D5); Projects under "NA." (D12).
- `matrix/390x844-en-2-moe.jpg`: full SDAIA lockup on a navy block under MOE bullets; "SKIP TO PROJECTS" on the progress line; "01MOE".
- `rapid/state-rapid.json`:
  - `fwd` 5–6 at 390 EN: Tuwaiq overlay opacity 1.0 while AMMN text is read.
  - `rev` 4 at 390 EN: SDAIA overlay 1.0 in the MOE band (D3b).
  - `fwd` 0–6 at 1440 EN: no readable text (D14).
- `sheets/desktop-1440x900-en.jpg`, `-ar.jpg`: desktop composition and mirroring; lockup dominance; empty lower half (D6, D7).

## 6. Asset inventory

Painted coverage and alpha bounds were measured by drawing each file at 800 px in Chromium.

| Chapter | File | Intrinsic | Aspect | Painted area | Alpha bounds | Ink centroid (x, y) | Provenance |
|---|---|---|---|---|---|---|---|
| MOE | `public/images/logos/moe.svg` | 54 × 42 (viewBox) | 1.286 | 14.2 % | full box | .505, .442 | `moe.gov.sa/assets/logos/moe-logo-white.svg`, sha `8c7ee68b…` |
| SDAIA | `public/images/logos/sdaia.svg` | 300 × 104 (rendered) | 2.885 | 29.3 % | full box | .450, .413 | `sdaia.gov.sa/…/sdaia2.svg`, sha `6d1aaa90…` |
| Tuwaiq | `public/images/logos/tuwaiq-symbol.webp` | 296 × 207 raster | 1.430 | 33.1 % | full box | .489, .544 | `tuwaiq.edu.sa/img/logo-v2/logo.webp`, sha `d59c3714…` (re-verified identical today) |
| AMMN | `public/images/logos/ammn-lockup.svg` | 115 × 48 | 2.396 | 26.5 % | .01–.998 × .039–.955 | .573, .413 | `ammn.com.sa/assets/home/nav-logo.svg`, sha `f7649772…` |
| NA. | site masthead type (`.brand`), drawn in the page font | — | — | — | — | — | site's own |

**Tuwaiq higher-resolution search.** `tuwaiq.edu.sa/img/logo-v2/logo.svg` returns 404. `tuwaiq.edu.sa/img/logo.svg` (90 KB) is **not a vector**: it wraps a 3037 × 1311 PNG of the full bilingual lockup. Its symbol has an extra small calligraphic inscription inside the notch that the current symbol file doesn't have. Using it would require cropping an official file and would show a different variant, so it is recorded as a candidate needing owner approval, not adopted. No AI upscaling or redrawing was done.

**Credentials** (`public/images/credentials/`, referenced from `content/qualifications.mjs` by stable `id`):

| id | File | Size | Linked to a chapter |
|---|---|---|---|
| `tuwaiq-agile-scrum-master` | `tuwaiq.webp` | 900 × 623 | **Tuwaiq**, confirmed (the chapter's own facts) |
| `jira-learning-path` | `jira.webp` | 694 × 760 | none, independent learning |
| `ibm-technical-support` | `ibm-support.webp` | 484 × 374 | none |
| `cisco-cybersecurity` | `cisco.webp` | 600 × 600 | none |
| `ibm-data-fundamentals` | `ibm-data.webp` | 600 × 600 | none |
| — | `public/nawaf-resume.pdf` | — | not chapter evidence |

**Sensitive content in `tuwaiq.webp`.** The national ID number is already blank. Still visible and readable in the enlarged dialog: the issuer's handwritten signature, a QR code and the verification code `8YM9K8y`. These are the issuer's verification features, not private identifiers, but the owner should confirm they may be displayed enlarged (§7).

## 7. Pending owner decisions

1. Whether any Jira, IBM or Cisco credential is evidence for MOE, SDAIA or AMMN. Default: none associated.
2. Whether the Tuwaiq certificate may be shown enlarged with its signature, QR code and verification code.
3. Whether the high-resolution Tuwaiq lockup (with its inscription) may be cropped to the symbol, or a vector master can be obtained from the academy.
4. Logo display permission for all four marks (`brandProfiles[*].status` already records this as unconfirmed).

## 8. Existing successful features (to preserve)

- One continuous WebGL2 scene, one camera, per-fragment depth along each viewpoint's lines of sight (the "perspective shift"), outline morph disc → triangle → block, OKLab colour mixing.
- Fragments resolve onto cells sampled from the authentic files, and the untouched file fades in over the same box (`arrange()` shares one box for the overlay and the fragments).
- Semantic articles with focusable headings, chapter links with `aria-current`, the language link carrying the chapter hash, Still View with a remembered choice, the reduced-motion fallback, WebGL context-loss fallback, and the `journey-viewer` dialog with Escape, backdrop and focus return.
- Phone bands never cover text (the V5 fix holds). No horizontal overflow and no console errors in any run.
- Arabic mirrors the desktop composition (copy right, scene left), and the logos are never mirrored.

## 9. Risks and limitations of this audit

- Headless Chromium with SwiftShader only. No physical iPhone/Safari, so iOS URL-bar resizing and safe areas were not observed on hardware.
- Frame timing under SwiftShader is slower than a real GPU, so transition timings are indicative only.
- "Optical balance" is judged from measured ink area and centroid plus visual review, not from brand guidelines (none of the identity manuals could be obtained; see `brandProfiles[*].status`).
- The probe marks a logo as "visible" from its overlay opacity (> 0.5) and band copies from their layout. Fragments shaped like a logo are not counted as a logo.
