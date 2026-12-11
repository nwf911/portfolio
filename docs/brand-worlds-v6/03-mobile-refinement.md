# Brand Worlds V6.3 · Phase 03 — Mobile responsive architecture

Branch `feature/brand-worlds-v6`. Builds on phases 01 and 02. Not deployed.

## 1. Current mobile architecture (verified)

The structural occlusion described historically (an opaque 44svh sticky stage over scrolling text) **is gone** at `31a64e0`. V5 replaced it with per-chapter bands, and Phase 01 measured 0 occlusion frames. This phase keeps that architecture and corrects what was still wrong with it.

Below 900 px the five layers are separate:

| Layer | Element | Behaviour |
|---|---|---|
| 1. Animated visual region | `.journey-scene > .journey-slot` at the head of each article (plus the intro's and the close's) | Normal flow. The band is `clamp(9rem, 29svh, 16rem)` high (≈ 25–30 % of the viewport, inside the suggested 24–32 %) and holds at the top for a `--run` of 16svh while its organization forms, then scrolls away with the page. It can't overlap its own text, because the text starts below the band's container. |
| 2. Authentic logo reveal | `.journey-reveal` overlay inside the one stage, docked into the band of the requested chapter | Shown only when its organization owns the hosting band (Phase 02). Clear of the floating menu button (below). |
| 3. Reading region | `.journey-copy` | `position: static`, natural height per chapter. No fixed heights; AMMN's four bullets extend as long as they need. |
| 4. Supporting artifacts | `.journey-artifacts` inside the copy | In flow, never under a sticky layer (verified at 320, 390, 768). |
| 5. Navigation | `.journey-nav` | One 44 px row (2.75rem + safe-area inset), sticky to the bottom of the journey section; it leaves with the section. |

## 2. Fixes in this phase

| Problem | Evidence (baseline) | Fix | File |
|---|---|---|---|
| Floating menu button over the logo in the holding band | SDAIA and AMMN at 320 and 375 px, top-right in EN, top-left in AR | `placeOf()` (phones) computes the button's box (`clamp(54px, 6vw, 76px)` at `1.1rem`) and the frame gutter. It sizes and places each mark either **below** the button or **between** the two side margins it leaves, whichever allows the larger mark. Overlay and fragments share the same box, so registration is unchanged. | `public/js/journey/journey.js` |
| "Skip to projects" drawn on the progress rule | All phone widths | `.is-live .journey-nav p a { display: inline-flex }` centres the label in its 2.75rem target | `styles/journey.css` |
| Number and name run together ("01MOE") | All phone widths | `gap: .3em` on the chapter links | `styles/journey.css` |
| Projects under "NA." at the finale | Projects at 72–75 % of the viewport with NA. at rest | The closing band is larger (`--slot: clamp(11rem, 40svh, 21rem)`, so NA. gets its emphasis) and the 30svh tail is reduced to 6svh. NA. is now requested when its band reaches 55 % of the screen, when Projects is still ≈ 117 % down, so the identity forms before Projects scrolls in. At rest Projects starts at 54–62 % (see §4). *Superseded in Phase 06: the trigger moved to 70 % and the tail to 18svh, because at 55 % NA. formed before its band was in view; see `06-cinematic-refinement.md` §2.* | `styles/journey.css` |
| Keyboard focus could come to rest under the bottom bar | — | `html:has(.journey.is-live) { scroll-padding-block-end: calc(4rem + safe-area) }` | `styles/journey.css` |
| Still ↔ Moving switch lost the chapter when clicked during the site's smooth scroll | Moving View came back at y = 310 instead of AMMN (390×844) | Jumps that only compensate for a layout change (view swap, deep link, focus bring-in, dialog close) use `behavior: 'instant'`. Chapter links keep their smooth scroll. | `public/js/journey/journey.js` (`jump()`) |

Carried from Phase 02 and part of the mobile result: no static band copies, transparent bands with no colour rectangles, and phone overlays gated by host band.

Not changed, on purpose: band height (already 25–30 %), the 55 % chapter trigger line, typography, gutters, fonts and content.

## 3. Modified files (this phase)

- `public/js/journey/journey.js`: compact branch of `placeOf()` (menu clearance); `jump()` for layout-compensating scrolls.
- `styles/journey.css`: closing band and tail, nav link alignment and gap, scroll padding.
- `templates/layout.mjs`: cache version.

## 4. Test results

Headless Chromium with SwiftShader WebGL2, emulated phones (`is_mobile`, touch, DPR 2). **Not a physical device.**

### Rest, sweep and rapid matrix

Evidence in `evidence/03-mobile/`.

| Run | Frames | Mismatch | Two organizations | Text under stage | Menu over logo | Overflow | Console |
|---|---|---|---|---|---|---|---|
| Rest: 320×568, 375×667, 390×844, 393×852, 414×896, 430×932, 768×1024 × EN/AR | 98 | 0 (baseline 33) | 0 (baseline 37) | 0 | 0 (baseline: SDAIA/AMMN at 320–375) | 0 | 0 |
| Slow sweep 320×568 and 390×844, EN/AR | 207 | 0 | 0 | 0 | — | 0 | 0 |
| Rapid / reverse / interrupted at 375×667 and 430×932, EN/AR | 120 | 0 | 0 | 0 | — | 0 | 0 |

"Under-nav" frames (text passing beneath the 44 px bottom bar mid-scroll) are expected for a sticky bar. At every rest the reading text is clear of it, and focused elements are kept above it by scroll padding.

Projects with NA. at rest, as % of viewport height:

| Width | 320 | 375 | 390 | 393 | 414 | 430 | 768 |
|---|---|---|---|---|---|---|---|
| Baseline | 75 | 75 | 75 | 75 | 75 | 74 | 71 |
| Now | 61 | 62 | 61 | 61 | 59 | 58 | 54 |

### Interaction checks

Results:

- `evidence/03-mobile/interact/results.json`: first run, 24/26. The two failures were the Still/Moving switch at 390.
- `evidence/03-mobile/interact-mode/results.json`: re-run after the `jump()` fix, 4/4.

All 26 checks now pass.

| Check | Result |
|---|---|
| Orientation 390×844 → 844×390 → 390×844 keeps Tuwaiq (EN, AR), no errors | Pass |
| Still View keeps AMMN in view with 4 plates; Moving View returns to AMMN (390, 1440) | Pass (failed at 390 before the `jump()` fix) |
| Each chapter heading focused: on screen, unobstructed, nav follows (390 EN, 390 AR, 1440 EN) | Pass |
| Focused links never covered by the stage or the bar | Pass |
| Tuwaiq certificate fully visible and hit-testable (320 EN, 390 AR, 768 EN, 1280 EN, 1440 AR) | Pass |
| Reduced motion: Still View, 4 plates, mode button hidden (EN, AR) | Pass |
| No WebGL: Still View with all plates and text | Pass |
| Skip to Projects lands on Projects (390, 1440) | Pass |
| Language link carries the chapter; Arabic opens on it | Pass |

`node --test`: 28/28.

### Before and after

- `evidence/03-mobile/sheets/before-after-390x844-en.jpg`, `-390x844-ar.jpg`, `-320x568-en.jpg`: top row baseline, bottom row now. Intro, MOE, SDAIA, Tuwaiq, AMMN, NA. and Projects.
- `sheets/phone-390-en-sweep-end.jpg`: AMMN reading, departure, NA. formation, then Projects.

## 5. Limitations

- **Emulation only.** iOS Safari's dynamic toolbar, the home indicator and notch were not observed on hardware. The page has no `viewport-fit=cover`, so Safari keeps content inside the safe area and `env(safe-area-inset-bottom)` is 0; the bar's inset fallback is in place if that ever changes. Adding `viewport-fit=cover` is a site-wide decision and was not made here.
- When the next chapter's band crosses the 55 % line, its organization starts forming in the lower part of the screen while the end of the previous chapter's text (or Tuwaiq's certificate on a tall tablet) is still visible above it. The band is directly above its own heading, and no official file of another organization is ever shown beside a chapter's text. Moving the line would trade this against the band forming later than the reader arrives.
- The finale's band holds NA. at the top while Projects rises beneath it, which is the release the brief describes. Its pacing is reviewed in Phase 06.
