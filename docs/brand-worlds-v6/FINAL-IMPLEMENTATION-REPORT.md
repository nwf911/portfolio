# Brand Worlds V6.3: Final Implementation Report

| | |
|---|---|
| Branch | `feature/brand-worlds-v6` (local; **not pushed, not merged, not deployed**) |
| Baseline | `31a64e0` "Experience V5: optical balance, phone bands, chapter artifacts" |
| Implementation commit | `6831eeda91f9d89cfad550c964866ab5d94bfe3b` |
| Report commit | the docs-only commit that follows it on the same branch (adds this file) |
| Staging URL | none. Deploying to staging or production was not authorized, so nothing was deployed. |
| Test environment | Headless Chromium 156.0.8078.4 (Playwright), SwiftShader software WebGL2, Windows 11. **Browser emulation only**; no physical iPhone, Android or Safari was available. |

## 1. Result

**Recommendation: technically accepted at 95/100, with no critical defects open.**

Release still depends on three things:

- the owner approvals in §8;
- a check on a physical iPhone in Safari, which this environment could not do;
- an explicit decision to deploy.

On the final build, 2,103 captured frames across 24 viewport/language combinations show:

- no wrong-organization logo;
- no two logos at once;
- no stage over text;
- no horizontal overflow;
- no console error.

Unit tests pass 28/28. Contrast meets WCAG AA throughout, and the load-time layout shift that existed before this work is gone.

## 2. What changed, by phase

| Phase | Outcome | Report |
|---|---|---|
| 01 Audit | 14 defects recorded at `31a64e0`. On phones: 33 wrong-logo and 37 double-logo frames at rest, and more in sweeps and rapid scrolling; the menu covered logos; Projects arrived early; nav spacing was off. No source changes. | [01-baseline-audit.md](01-baseline-audit.md) |
| 02 State | One shared chapter state (`requested`, `presented`, `from`, `to`, `phase`, `visualProgress`, `scrollProgress`) drives the marks, text, nav and background. A change of course travels straight from where the scene is, with no queued stale transitions and no scroll hijacking. The duplicate band logos are removed, and the reveal attribute that collided with the site's global observer is renamed (`data-mark`). | [02-state-synchronization.md](02-state-synchronization.md) |
| 03 Mobile | Each band holds one official mark, gated to the band the stage sits in. Added: menu clearance, nav alignment and spacing, safe-area padding, instant layout jumps, and a fixed finale/Projects handoff. | [03-mobile-refinement.md](03-mobile-refinement.md) |
| 04 Desktop | Organization-specific fit and ink-centroid centring on the 5/1/6 grid; one shared geometry for fragments and the overlay. Tuwaiq high-resolution search was done (see §8). AMMN uses its exact file. No mirroring. | [04-optical-alignment.md](04-optical-alignment.md) |
| 05 Evidence | Reusable artifact rows (zero, one or many), backed by `content/qualifications.mjs` ids. The Tuwaiq certificate appears as an editorial row with the site's original pointer preview and an expanded dialog. Nothing was invented or associated without evidence. | [05-interactive-evidence.md](05-interactive-evidence.md) |
| 06 Choreography | Every transition reviewed frame by frame (contact sheets and recordings). Three phone fixes: outgoing shapes stay hidden in a foreign band; NA. is requested at 70 % with an 18svh tail, so it forms in view before Projects; a run floor holds the band longer on short screens. | [06-cinematic-refinement.md](06-cinematic-refinement.md) |
| 07 QA | Three defects found and fixed during QA (§3). This report. | — |

The engine, the shared animation track, `PACE`, the concept, the organization identities, the typography and the WebGL transformations are unchanged.

## 3. Defects fixed during Phase 07

| # | Defect | Measured before | Fix | After |
|---|---|---|---|---|
| Q1 | Inactive journey-nav labels, "Skip to projects", and the artifact "Certificate" label were under AA on light chapters. | 4.29:1 (Tuwaiq), 4.32:1 (AMMN), 4.45:1 (intro), against 4.5 required | Opacity .60 → .64 (`styles/journey.css`) | Lowest 4.86:1; 0 failures across 4 chapters × 2 viewports × 2 languages |
| Q2 | Layout shift at load (EN), **present at baseline**: the page title rewrapped to two lines when the heading font arrived. | CLS 0.37 (1440), 0.36 (1920), 0.49 (2560) | Preload `host-grotesk.woff2` (`templates/layout.mjs`) | CLS 0 |
| Q3 | Layout shift at load (AR, and EN on some runs), **present at baseline**: the Still layout painted first, then the journey went live and moved the first chapter. | CLS 0.12–0.24 | While the script decides, the chapter list keeps its place unseen (`visibility: hidden` under `@media (scripting: enabled)`). It appears once `still()` or `move()` runs, or after 2.5 s if the script never runs. | CLS ≤ 0.007. Verified: reduced motion, journey script blocked (chapters appear at 2.5 s), scripting disabled (full Still view at once). |

## 4. Test results (final build)

### Visual matrix: `cap.py` + `analyze.py`

Three modes per combination: rest at each chapter, slow sweep, and rapid forward/reverse.

| Set | Viewports | Frames | Wrong logo | Two logos | Stage over text | Overflow | Console errors |
|---|---|---|---|---|---|---|---|
| Mobile/tablet | 320×568, 375×667, 390×844, 393×852, 414×896, 430×932, 768×1024 × EN/AR | 1,205 | 0 | 0 | 0 | 0 | 0 |
| Desktop | 1280×720, 1440×900, 1536×864, 1920×1080, 2560×1440 × EN/AR | 898 | 0 | 0 | 0 | 0 | 0 |

Baseline, for comparison: 33 wrong-logo and 37 double-logo frames in the rest matrix alone, 43 in the rapid run and 18 in the sweep.

"Under the nav" counts (391 on phones, 2 on desktop) are text passing beneath the fixed bottom bar while scrolling. At rest this happens only in the AMMN chapter at 320 and 375 px wide, whose list is longer than one screen and continues below the bar. Focused elements clear the bar (`scroll-padding-block-end`; see the focus checks below).

The "rectangles" visible around chapter titles in `evidence/07-qa/matrix-*` screenshots are the browser's keyboard focus ring. The capture script navigates with scripted clicks, which Chromium treats as non-pointer input. With a real mouse click or touch tap no ring appears (`:focus-visible` false; checked); with the keyboard it does, as it should.

### Interactions: `interact.py`, 49 checks

Groups: orientation, mode switch, focus, certificate, reduced motion, no WebGL, skip link, language switch, pointer preview, dialog, touch.

- Final suite run: 47 passed, 2 failed. Both failures came from one step: on the 390 px mode-switch test, the scripted nav jump to AMMN did not arrive (page left at y=310), so both checks that depend on it failed.
- Re-run 7 times, including 3 in parallel under CPU load: 24/24 passed.
- The failure could not be reproduced. It is recorded as an intermittent harness-timing event, not a confirmed product defect; see §9.

Passing checks include:

- the certificate is visible and reachable at 320, 390, 768, 1280 and 1440;
- the pointer preview follows the pointer, enlarges the thumbnail and hides on leave (EN/AR × Still/Moving);
- a tap opens the certificate with no hover residue;
- Enter or Escape open and close the dialog, and focus and scroll position are restored;
- reduced motion gives the Still view with the mode button hidden;
- with no WebGL, the Still view shows all plates and text;
- orientation changes keep the chapter;
- the language switch carries the chapter;
- skip to Projects works;
- focused headings and links are never covered.

### Accessibility: `a11y.py`, no third-party checker installed

| Check | Result |
|---|---|
| `lang`/`dir` | `en`/`ltr`, `ar`/`rtl` |
| Headings | one `h1`; no skipped levels |
| Images | all have `alt`. Official marks use `alt=""` because each chapter's heading names the organization; the canvas is hidden from assistive technology. |
| Journey nav | labelled ("Experience journey" / "رحلة الخبرات"); `aria-current` follows the chapter (0, 1, 2, 3) |
| Interactive elements without a name | 0 |
| Contrast (all visible journey text at each chapter rest) | 0 failures; lowest 4.86:1 |
| Keyboard | DOM order: header → certificate → 4 chapter links → Still view → Skip to projects → Projects. A focus ring is shown on every stop, and every stop scrolls into view. |
| Reduced motion | Still view; no animation; mode button hidden |
| No WebGL | Still view, all content |

### Performance: `perf.py`, measured, not estimated

These are scripted slow scrolls through the whole journey. Frame figures describe **SwiftShader software rendering on this machine**, not a phone GPU or a desktop GPU. `performance.memory` is quantized by Chromium, so the heap figure is coarse.

| Viewport | rAF frames | Median interval (ms) | p95 (ms) | Frames > 33 ms | CLS | Long tasks | JS heap (MB) | FCP (ms) | Errors |
|---|---|---|---|---|---|---|---|---|---|
| 320x568-en | 538 | 16.7 | 16.8 | 0.0 % | 0 | 0 | 9.5 | 160 | 0 |
| 320x568-ar | 526 | 16.7 | 16.7 | 0.0 % | 0 | 0 | 9.5 | 104 | 0 |
| 390x844-en | 568 | 16.7 | 16.8 | 0.2 % | 0.0016 | 0 | 9.5 | 72 | 0 |
| 390x844-ar | 584 | 16.7 | 16.7 | 0.0 % | 0.001 | 0 | 9.5 | 108 | 0 |
| 768x1024-en | 602 | 16.7 | 16.8 | 0.0 % | 0.0005 | 0 | 9.5 | 84 | 0 |
| 768x1024-ar | 612 | 16.7 | 16.8 | 0.0 % | 0.0003 | 0 | 9.5 | 128 | 0 |
| 1440x900-en | 656 | 16.7 | 16.7 | 0.0 % | 0 | 0 | 9.5 | 108 | 0 |
| 1440x900-ar | 646 | 16.7 | 16.7 | 0.0 % | 0.0066 | 0 | 9.5 | 124 | 0 |
| 1920x1080-en | 752 | 16.7 | 16.8 | 0.0 % | 0 | 0 | 9.5 | 112 | 0 |
| 1920x1080-ar | 733 | 16.7 | 16.8 | 0.0 % | 0.0045 | 0 | 9.5 | 124 | 0 |
| 2560x1440-en | 723 | 16.7 | 50 | 8.2 % | 0 | 0 | 9.5 | 108 | 0 |
| 2560x1440-ar | 716 | 16.7 | 33.4 | 6.8 % | 0.0018 | 0 | 9.5 | 108 | 0 |

At 2560×1440 the software renderer drops some frames (p95 33–50 ms). Whether a GPU does so was not measured, and no frame-rate claim is made for real devices.

### Unit tests

`node --test`: 28 pass, 0 fail. That includes the new "one brand, one stage" test and the artifact assertions.

### Scroll behaviour

Slow, rapid, reverse, interrupted and direct (nav) scrolling are covered by the matrix modes above and by the recordings below.

Continuous-speed check (`seen.py`), counting whether every official mark reaches full opacity in view:

| Viewport | Highest continuous speed tested at which all 5 marks complete in view |
|---|---|
| 320×568 | 220 px/s (about 0.4 screens/s) |
| 375×667, 390×844 | 250 px/s and above |
| 768×1024, 1440×900 | 276 px/s (the highest tested) |

Finale at a steady ≈ 207 px/s: NA. reaches full opacity while Projects is still at 68–91 % of the viewport on phones, and below the fold on desktop. AMMN is held for 270–450 px before NA. is requested (06 §5).

## 5. Quality rubric

| Area | Weight | Score | Deduction |
|---|---|---|---|
| Brand ownership and state synchronization | 20 | 20 | — |
| Mobile architecture (bands, nav, safe area, handoff) | 15 | 14 | On 320×568, a mark can finish forming after its band has left when the reader scrolls continuously faster than about 220 px/s. It completes as soon as they pause. |
| Desktop optical alignment and asset quality | 10 | 9 | The Tuwaiq mark is still a 296 px raster; no approved vector exists. |
| Cinematic choreography and finale | 15 | 14 | Same short-screen speed limit as above. |
| Interactive evidence | 10 | 10 | — |
| Accessibility | 10 | 10 | — |
| Performance | 10 | 9 | Measured only on a software renderer; 2560 px frame pacing is unverified on a GPU. |
| Robustness (fallbacks, language, orientation, errors) | 10 | 9 | One intermittent, unreproduced harness failure (§4). |
| **Total** | **100** | **95** | Critical defects open: **0** |

## 6. Modified files (`31a64e0..6831eed`)

| File | Change |
|---|---|
| `public/js/journey/journey.js` | shared `journeyState`; frame snapshots and change of course; per-band overlay gating; foreign-band fragment ramp; ink-centroid placement; phone menu clearance; instant layout jumps; NA. trigger; `is-decided` flag |
| `styles/journey.css` | band copies removed; artifact rows; nav spacing; safe-area scroll padding; finale tail; run floor; AA opacity; decide-before-paint rule |
| `templates/journey.mjs` | `data-mark` overlays; band copies removed; artifact row markup |
| `templates/layout.mjs` | heading-font preload; cache versions (`journey.css?v=15`, `journey.js?v=13`) |
| `content/journey.mjs` | per-organization fit; Tuwaiq status note; artifact type labels |
| `content/qualifications.mjs` | intrinsic image sizes |
| `test/worker.test.mjs` | "one brand, one stage" test; artifact assertions |
| `.gitignore` | `docs/brand-worlds-v6/evidence/` (bulk captures kept local) |
| `docs/brand-worlds-v6/` | reports 01–06, this report, contact sheets in `sheets/` |

## 7. Evidence

**Committed** (`docs/brand-worlds-v6/sheets/`):

| File | Shows |
|---|---|
| `07-before-after-390x844-en.jpg` | rest at each chapter, before and after: the second logo is gone from every band |
| `07-before-after-320x568-ar.jpg` | the same at 320×568, Arabic |
| `07-before-after-1440x900-en.jpg` | desktop, English |
| `07-before-after-1920x1080-ar.jpg` | desktop, Arabic |
| `06-transitions-1440x900-en.jpg` | desktop transition contact sheet: departure, transit, arrival, formation, formation-late, reveal, reading |
| `06-transitions-390x844-en.jpg` | phone transition sheet, English, after |
| `06-transitions-390x844-ar.jpg` | phone transition sheet, Arabic, after |
| `06-transitions-390x844-en-before.jpg` | phone transition sheet, English, before |

**Local only** (`docs/brand-worlds-v6/evidence/`, git-ignored, about 115 MB):

| Folder | Contents |
|---|---|
| `01-baseline/` | baseline matrix, sweep and rapid captures with state logs |
| `02-sync/` … `04-optical/` | per-phase captures |
| `06-cinematic/transitions-v2/` | individual transition frames and logs |
| `06-cinematic/recordings/` | WebM screen recordings, listed below |
| `07-qa/matrix-mobile/`, `07-qa/matrix-desktop/` | final screenshots, state logs (`state-all.json`) and `analysis.txt` |
| `07-qa/interact/` | interaction screenshots |
| `07-qa/a11y.json`, `07-qa/perf.json` | raw accessibility and performance results |

Recordings in `06-cinematic/recordings/`:

| File | Viewport | Content |
|---|---|---|
| `desktop-en.webm` | 1440×900 EN | slow scroll, full journey (21 s) |
| `desktop-ar.webm` | 1440×900 AR | slow scroll, full journey (21 s) |
| `phone-en.webm` | 390×844 EN | slow scroll, full journey (15 s) |
| `phone-ar.webm` | 390×844 AR | slow scroll, full journey (15 s) |
| `rapid-desktop.webm` | 1440×900 EN | rapid, reverse, interrupted and nav jumps (26 s) |
| `rapid-phone.webm` | 390×844 AR | rapid, reverse, interrupted and nav jumps (24 s) |
| `cert-desktop.webm` | 1440×900 EN | certificate: pointer preview, click, Escape, keyboard (14 s) |
| `cert-phone.webm` | 390×844 AR | certificate: tap, Escape (9 s) |

The recordings were made after Phase 06 fixes C1 and C2, before C3 (the short-screen run floor, which does not affect 390 px or desktop) and before the three Phase 07 load-time fixes, which change nothing after load.

The test scripts are kept in the session scratchpad, not in the repository: `cap.py`, `analyze.py`, `transitions.py`, `interact.py`, `a11y.py`, `perf.py`, `seen.py`, `finale.py` and `record.py`. They can be added under `tools/` if wanted.

## 8. Asset inventory and pending owner approvals

| Mark | File | Status |
|---|---|---|
| MOE | `public/images/logos/moe.svg` | official vector from `moe.gov.sa` |
| SDAIA | `public/images/logos/sdaia.svg` | official vector from `sdaia.gov.sa` |
| Tuwaiq | `public/images/logos/tuwaiq-symbol.webp` (296 × 207 raster) | byte-identical to `tuwaiq.edu.sa/img/logo-v2/logo.webp`; no vector published |
| AMMN | `public/images/logos/ammn-lockup.svg` | exact file from `ammn.com.sa` |
| NA. | site masthead type | the site's own; no replacement mark invented |

Full measurements and hashes are in 01 §6 and 04.

**Decisions needed from the owner:**

1. **Logo display permission** for MOE, SDAIA, Tuwaiq and AMMN. `brandProfiles[*].status` records it as unconfirmed.
2. **Tuwaiq high-resolution source.** The only larger official file (`tuwaiq.edu.sa/img/logo.svg`) wraps a 3037 × 1311 PNG lockup whose symbol carries an extra inscription. Owner options:
   - approve cropping it;
   - obtain a vector from the academy;
   - keep the current raster.

   Nothing was redrawn or AI-upscaled.
3. **Certificate content.** `tuwaiq.webp` is shown enlarged. The national ID is already blank, but the issuer's signature, QR code and verification code `8YM9K8y` are readable. The owner should confirm these may be displayed. The file was not modified.
4. **Other credentials as chapter evidence.** Jira, IBM (×2) and Cisco are independent courses. They are not linked to MOE, SDAIA or AMMN unless the owner says so. No employer evidence exists in the repository.
5. **Deployment.** Pushing the branch, staging and production all need explicit approval. None was done.

## 9. Known limitations

- **Emulation only.** No physical iPhone, Android or Safari was used. The following are unverified on hardware:
  - iOS URL-bar resizing (`svh`/`dvh`);
  - real safe-area insets;
  - touch inertia;
  - GPU frame pacing.

  A physical Safari pass is the main open test.
- **Software renderer.** SwiftShader may run the scene clock slower than a GPU, so the speed thresholds in §4 are conservative.
- **Short-screen speed limit.** On 320×568, during continuous scrolling faster than about 220 px/s, a mark may finish forming after its band has left. It is never shown in the wrong band, and it completes as soon as the reader pauses. Speeding up formation was rejected because it would alter the approved choreography.
- **Intermittent harness failure.** The mode-switch step failed in one full-suite run; 7 re-runs afterwards (24 checks) all passed.
- **Load-time rule.** The decide-before-paint rule depends on `@media (scripting)` (Chrome 120+, Safari 17+, Firefox 113+). Older browsers ignore it and behave as before, with the possible shift.
- **Font timing on slow networks.** On a slow network the heading font can still arrive after first paint despite the preload, and the title may then rewrap once. Measured here on a local server only.
- **Multi-artifact layout.** Verified in markup and CSS, but only one approved artifact exists.
- **Tuwaiq raster.** On 2× displays it is softer than the vector marks (see §8).
