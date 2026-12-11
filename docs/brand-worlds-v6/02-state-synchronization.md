# Brand Worlds V6.3 · Phase 02 — Rendering ownership and chapter synchronization

Branch `feature/brand-worlds-v6` (from `31a64e0`). Builds on `01-baseline-audit.md`. Not deployed.

## 1. Goal

No organization's mark may be presented beside another organization's professional information, during rest, slow, rapid, reverse or interrupted scrolling. One engine, one track, one stage.

## 2. Root causes addressed

| Baseline defect | Root cause | Correction |
|---|---|---|
| D3b, D14: intermediate organizations shown during catch-up; desktop text blank for ~1.75 s | `tick()` played `shown` along the fixed track through every hold between the current state and the goal, and `draw()` revealed each hold's mark | **Change of course** (`retarget()`, `route`): see §3 |
| D3c: outgoing file drawn in the incoming phone band | `dock()` moves the stage by raw scroll; overlay opacity followed the track | On phones an overlay is drawn only when its organization owns the band hosting the stage (`hostIndex()`) |
| D1, D2: future logos and duplicates | Every phone band carried a static `.journey-slot-mark` copy of the official file | Static band copies removed from markup, CSS and `arrange()`; the only official file in Moving View is the overlay on the one stage |
| D4: rectangles of other chapters' colours | `.journey-slot { background: var(--slot-bg) }` per band | Bands are transparent; the stage inside paints the scene's current ground, which is also the page colour, so no block shows |
| D13: overlays caught by the site's reveal observer | Overlays used `data-reveal` | Renamed to `data-mark`, so `site.js` no longer touches them |

The semantic article tree, Still View plates, the `<nav>` and the dialog are unchanged.

## 3. Shared chapter state

`journey.js` now keeps the state that was previously implicit:

```js
const journeyState = { requested, presented, from, to, phase, visualProgress, scrollProgress };
```

| Field | Meaning | Source |
|---|---|---|
| `requested` | The state the page position asks for (0 intro, 1–4 chapters, 5 NA.) | `chosen(scrollY)` (unchanged rule) |
| `presented` | The state whose identity is on screen: the one holding, or the nearer end of a stretch | `draw()` |
| `from` / `to` | The stretch being travelled; equal while holding. For a change of course, the snapshot's presented state | `locate()` + `route` |
| `phase` | `arrival`, `formation` (d < .6), `reveal` (.6–.97), `reading`, `departure` (travel < .12), `transit` | hold progress `d`, `travel` |
| `visualProgress` | The shared track position `shown` | `tick()` |
| `scrollProgress` | The page position through the journey (also `--journey-p`) | `range` |

`requested`, `presented` and `phase` are mirrored on the section as `data-requested`, `data-presented` and `data-phase`, for styles and tests. `aria-current` and the language link's chapter hash follow `requested`, because they describe where the reader is.

### Change of course (no parallel engine)

The existing track remains the only timeline. When the requested state is **not adjacent** to where the scene is, or a change of course is already running:

1. `remember()` already holds, per fragment, exactly what the previous frame drew: position, size, OKLab colour, outline weights, visibility and facing. It also holds the camera eye and target, screen shift, ground, overlay opacities, text opacities and network lines.
2. `retarget()` copies that frame into `route.snap` and places `shown` at the start (going forward) or end (going back) of the **track stretch next to the goal**.
3. `draw()` renders that stretch with its far end replaced by the snapshot. The camera Bézier starts from, or ends at, the snapshot's eye, moving along its own line of sight. The snapshot's overlays and text fade over the first 10–12 % of the stretch, and the fragments interpolate from their drawn state to the goal's picture.
4. Once the scene re-enters a hold, `route` is cleared and the normal hold logic forms the goal's mark and reveals its file.

Results:

- **No intermediate hold is ever played.** A jump from the intro to AMMN forms AMMN directly.
- **Nothing jumps.** The first frame of the new course equals the last frame of the old one.
- **Nothing is queued.** A new request during a change of course takes a fresh snapshot and redirects at once; outdated stretches are discarded.
- Adjacent requests (normal reading) still use the original track, so slow forward and reverse choreography is unchanged.

When the fragment count changes (phone ↔ wide grid), `arrange()` discards the snapshot and settles on the requested state.

### Cinematic sequence per chapter (unchanged, now guaranteed)

Arrival (travel > .72) → geometry formation (hold d 0–.6) → authentic file reveal (d .6–.97, same box as the fragments) → editorial reading (d ≥ .97; desktop text fades in at d .85–1.15) → departure (travel < .12: file fades, fragments take over) → transit.

The only overlap between fragments and file is the hand-over inside one registered box. Native scrolling is never locked, delayed or snapped.

## 4. Modified files

| File | Change |
|---|---|
| `public/js/journey/journey.js` | `journeyState`; `remember()`/`copyOf()` frame memory; `camera()` accepts snapshot ends; `draw()` builds per-state `marks` and `text` maps instead of single values, supports snapshot ends and gates phone overlays by host band; `retarget()` and `route` in `tick()`; `hostIndex()` shared by `dock()` and `draw()`; band copies removed from `arrange()`; `[data-mark]` |
| `templates/journey.mjs` | Overlays use `data-mark`; `.journey-slot-mark` removed from the bands |
| `styles/journey.css` | `.journey-slot-mark` rules and per-band `--slot-bg` removed; bands transparent |
| `templates/layout.mjs` | Cache version of `journey.css`/`journey.js` bumped |
| `test/worker.test.mjs` | New test: each logo file appears once in the section, no band copies, overlays carry `data-mark` and not `data-reveal` |
| `.gitignore` | Local evidence folder excluded |

## 5. Browser evidence and tests

`docs/brand-worlds-v6/evidence/02-sync/` (local), same probe and method as Phase 01 (headless Chromium, SwiftShader WebGL2).

| Run | Baseline (Phase 01) | After Phase 02 |
|---|---|---|
| Rapid intro → AMMN, reverse AMMN → MOE, interrupted SDAIA → MOE → Tuwaiq; 390×844 and 1440×900, EN and AR (120 frames) | Tuwaiq at full opacity in the AMMN band; SDAIA at full opacity in the MOE band; 7 frames without readable desktop text | **0 mismatches, 0 double-organization frames** |
| Slow sweep 390×844 and 1440×900, EN and AR (200 frames) | 18 mismatches, 17 double-organization frames (phones) | **0 and 0** |
| Text under the stage | 0 | 0 |
| Horizontal overflow, console errors | 0, 0 | 0, 0 |
| `node --test` | 27/27 | **28/28** |

State traces (`rapid/state-rapid.json`, field `state`):

- **Jump to AMMN:** `transit → arrival → formation → reveal → reading`, with `presented` 4 throughout. Desktop AMMN text is readable at the sixth 250 ms sample (~1.5 s). At baseline, AMMN text was still not readable after 2.5 s, and Tuwaiq's text and logo were shown on the way.
- **Reverse to MOE:** `transit → departure → reading`. Only the MOE file appears.
- **Interrupted:** settles on Tuwaiq with no SDAIA or MOE file shown in between.

Contact sheets: `02-sync/sheets/phone-390-en-sweep.jpg` (every band forms only its own organization) and `phone-390-en-rapid.jpg`.

## 6. Remaining limitations (carried to later phases)

- Phones: when the next chapter's band rises past the 55 % line it starts forming while the end of the previous chapter's text is still above it. The band belongs to the article below it (its heading follows directly), but the proximity remains. Spacing is tuned in Phase 03.
- Phones: Projects is still visible under "NA." (D12). Phase 03.
- Desktop composition and optical sizes (D6, D7): Phase 04. Certificates (D8, D9): Phase 05.
- A change of course interpolates facing linearly between the snapshot and the goal, without the edge-on flip of the normal path. This is intentional, because a flip from an arbitrary snapshot facing could invert fragments; it is visible only during jumps.
- Emulated GPU only; no physical-device evidence yet.
