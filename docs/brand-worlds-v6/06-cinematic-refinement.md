# Phase 06: Cinematic Choreography and Grand Finale

Branch `feature/brand-worlds-v6`. Builds on Phases 02–05.

This phase kept the existing engine, track, concept, assets and typography. It reviewed every transition frame by frame and changed three things, all on phones:

1. faint outgoing logo shapes appeared in the next chapter's band;
2. the NA. finale formed off-screen;
3. on the shortest screens, the band held too briefly during continuous scrolling.

Environment: headless Chromium 156.0.8078.4 with SwiftShader software WebGL2, through Playwright on Windows. This is **browser emulation only**; no physical device or Safari was available.

## 1. Method

`transitions.py` polls the page every frame while it scrolls slowly through each hand-over, and classifies each frame from the shared `journeyState` (`requested`, `presented`, `phase`, `visualProgress`). For every pair (intro→MOE, MOE→SDAIA, SDAIA→Tuwaiq, Tuwaiq→AMMN, AMMN→NA.) it keeps one frame per phase:

| Column | Meaning |
|---|---|
| departure | the previous organization is still presented; the next chapter has just been requested |
| transit | fragments travelling between the two shapes |
| arrival | fragments arriving at the new organization's viewpoint |
| formation | the fragments are lined up along the new viewpoint's lines of sight |
| formation-late | the fragments are settling into the logo's cells |
| reveal | the official file fading in over the fragments |
| reading | the settled logo with the chapter's text |

The first row has no departure frame, because the intro has no organization mark to leave.

Contact sheets:

| Sheet | Viewport |
|---|---|
| [`sheets/06-transitions-1440x900-en.jpg`](sheets/06-transitions-1440x900-en.jpg) | desktop, English |
| [`sheets/06-transitions-390x844-en.jpg`](sheets/06-transitions-390x844-en.jpg) | phone, English (after) |
| [`sheets/06-transitions-390x844-ar.jpg`](sheets/06-transitions-390x844-ar.jpg) | phone, Arabic (after) |
| [`sheets/06-transitions-390x844-en-before.jpg`](sheets/06-transitions-390x844-en-before.jpg) | phone, English, before this phase's fixes |

The individual frames are in `evidence/06-cinematic/transitions-v2/`. Recordings are listed in §4.

## 2. Findings and changes

| # | Finding (before) | Cause | Change | File |
|---|---|---|---|---|
| C1 | Phones, MOE→SDAIA and Tuwaiq→AMMN: in the departure and transit frames, the incoming chapter's band showed a faint MOE dot grid or Tuwaiq mosaic, so the next organization's band briefly carried the previous one's shape. | On phones the stage docks into the *requested* chapter's band as soon as that band takes over. The outgoing fragments still start from the previous logo's cells and became visible at `travel` 0.01–0.09, before they had scattered. | When the stage sits in a band that does not belong to the outgoing organization (`foreign`), the outgoing fragments' fade-in moves to `travel` 0.14–0.40. By then they have dispersed, so the band never shows the other organization's shape. Desktop, and phones where the band does belong to the leaving organization, keep 0.01–0.09. | `public/js/journey/journey.js` (`draw()`) |
| C2 | Phones, AMMN→NA.: no column showed NA. on screen. The mark formed and revealed while its band was still below the fold, and the reader arrived to a mark that had already finished. | Phase 03 requested NA. when its band was still ≈ 85 % down, so the 0.74-paced formation ran out of view. | NA. is now requested when its band's top reaches 70 % of the viewport (`early = view * 0.15` on top of the 55 % line). The closing tail is 18svh instead of 6svh, so the finale has room to complete before Projects scrolls in. | `public/js/journey/journey.js` (`measure()`), `styles/journey.css` (`.journey-end`) |

| C3 | Phones, 320×568: during a continuous 276 px/s scroll, MOE–AMMN finished forming after their bands had left the screen. | The band holds for `--run: 16svh`, only 91 px on a 568 px screen, against a fixed-duration formation. | The run has a floor: `--run: max(16svh, 8.5rem)`. Short screens now get the same 136 px hold as a 390×844 phone; taller screens are unchanged, and landscape keeps its own run. See §5 for the remaining limit. | `styles/journey.css` |

C2 supersedes the Phase 03 finale values; `03-mobile-refinement.md` is annotated to say so.

Cache versions were bumped to `journey.css?v=13` and `journey.js?v=12` (`templates/layout.mjs`). Nothing else changed. In particular:

- the shared track, `PACE`, the hold phases (settle, mark, veil), the formation geometry and the colour mixing are untouched;
- no effect was added, no wait is forced, and no scroll is captured;
- no replacement mark was invented. NA. is formed from the existing `na` motif, and no shield or other drawn device was added.

## 3. Transition review (after)

### Desktop, 1440×900 EN

The sequence is continuous: departure, transit, arrival, formation, formation-late, reveal, reading.

- **Intro→MOE:** the scattered field draws into MOE's dot rows, contracts into the dot crest, then the official file fades in over it.
- **MOE→SDAIA:** the dots leave as the background moves to SDAIA navy. Triangles arrive, stand in columns, then gather into the hexagonal mark.
- **SDAIA→Tuwaiq:** triangles become squares on the lavender ground, stack into a stepped pyramid, then fold into the Tuwaiq chevron.
- **Tuwaiq→AMMN:** squares become lines of nodes (the "connected ecosystem"), then knot into the shield.
- **AMMN→NA.:** the nodes become square tiles spelling NA., with the blue full stop; then the type settles.

Throughout:

- the text appears only at reading, so text and mark never disagree;
- one organization is on the stage at a time;
- the background changes at departure, before the next mark forms.

### Phone, 390×844 EN and AR

Same order and the same single-owner rule.

- After C1, the departure and transit frames for MOE→SDAIA, SDAIA→Tuwaiq and Tuwaiq→AMMN show an empty incoming band, then the new organization's fragments arriving. Only an almost invisible dispersal remains in the transit frames.
- After C2, the AMMN→NA. row shows the tiles arriving, forming, settling and revealing NA. in view, at the bottom of the screen.
- Arabic mirrors the reading layout (right-aligned text, reversed nav order) but **not the logos**: MOE, SDAIA, Tuwaiq, AMMN and NA. appear in their official orientation.

### Background continuity

Each chapter's ground colour changes once, at departure: intro white, MOE teal, SDAIA navy, Tuwaiq lavender, AMMN pale grey, NA. white. It never changes back mid-transition, and the incoming fragments are always drawn against their own organization's ground.

## 4. Recordings

Recorded with Playwright video capture, in headless Chromium with SwiftShader. The motion in these files is software-rendered and **slower and choppier than on real hardware**; it shows ordering and ownership, not smoothness.

Files are in `evidence/06-cinematic/recordings/` (git-ignored; WebM, VP8). Each one was checked by sampling 12 frames, and every session logged 0 console errors.

| File | Viewport | Content | Length |
|---|---|---|---|
| `desktop-en.webm` | 1440×900 EN | slow wheel scroll, intro → Projects | 21.2 s |
| `desktop-ar.webm` | 1440×900 AR | same, Arabic | 20.8 s |
| `phone-en.webm` | 390×844 EN | slow scroll, intro → Projects | 15.0 s |
| `phone-ar.webm` | 390×844 AR | same, Arabic | 15.0 s |
| `rapid-desktop.webm` | 1440×900 EN | fast flicks forward ×3, fast reverse ×2, interrupted direction changes, nav jumps 04 → 01 → 03 → 02 | 26.4 s |
| `rapid-phone.webm` | 390×844 AR | same on a phone, Arabic | 24.4 s |
| `cert-desktop.webm` | 1440×900 EN | pointer preview over the certificate, click to open, Escape, keyboard Enter to open, Escape | 13.5 s |
| `cert-phone.webm` | 390×844 AR | tap to open the certificate, Escape | 8.8 s |

The phone "slow" passes scroll at about 400 px/s, faster than the probe in §5, so the video shows NA. still forming as Projects enters. §5 has the measured handoff at a reading pace.

## 5. Finale and Projects handoff (after)

`finale.py` scrolls steadily (30 px every 120 ms, ≈ 207 px/s measured including overhead) from the Tuwaiq chapter to Projects. It logs the state, each official mark's opacity, and where Projects sits.

| Viewport | Rate (px/s) | AMMN mark fully shown | AMMN held before NA. requested (px) | NA. fully shown | Projects top when NA. revealed (% of viewport) | Projects top with NA. band at the top (%) |
|---|---|---|---|---|---|---|
| 320×568 EN | 207 | yes | 420 | yes | 68.1 | 78.7 |
| 375×667 AR | 207 | yes | 300 | yes | 79.2 | 74.7 |
| 390×844 EN | 207 | yes | 360 | yes | 87.7 | 73.5 |
| 390×844 AR | 207 | yes | 330 | yes | 90.3 | 72.5 |
| 430×932 EN | 207 | yes | 360 | yes | 91.1 | 68.5 |
| 768×1024 EN | 207 | yes | 270 | yes | 90.0 | 66.6 |
| 1440×900 EN | 207 | yes | 450 | yes | 106.8 (below the fold) | n/a (sticky stage) |
| 1440×900 AR | 207 | yes | 450 | yes | 107.7 (below the fold) | n/a |

So during normal slow scrolling, NA. completes its reveal while Projects is still in the lower third of the screen or below it. Projects never interrupts the reveal, and it follows naturally without any hold or forced wait.

### Continuous-scroll speed limit (all chapters)

`seen.py` scrolls the whole page at a constant speed and records whether each official mark reached full opacity while at least 60 % of it was on screen:

| Viewport | 140 px/s | 180 | 220 | 250 | 276 |
|---|---|---|---|---|---|
| 320×568 | all 5 | all 5 | all 5 | Tuwaiq 0.56 | MOE only |
| 375×667 | all 5 | all 5 | all 5 | all 5 | Tuwaiq 0.75 |
| 390×844 | all 5 | all 5 | all 5 | all 5 | all 5 |
| 768×1024 | all 5 | – | – | – | all 5 |
| 1440×900 | all 5 | – | – | – | all 5 |

The scene plays in time and scrolling only chooses the chapter. On a short phone, a band passes in fewer pixels, so at the same speed it has less time on screen.

C3 below raises the hold on short screens. Above ≈ 220 px/s on a 320×568 screen, a mark can still finish forming after its band has left. It is never shown in the wrong band, and it appears in full as soon as the reader pauses. This is recorded as a known limit rather than solved by speeding up the formation, which would change the approved choreography.

The software renderer may run the clock slower than real hardware, so these thresholds are conservative.

## 6. Regression run

This run was made before C3; Phase 07 repeats it on the final build.

`cap.py` runs three modes (chapter rest, slow sweep and rapid/reverse) on 320×568, 375×667, 390×844, 430×932, 768×1024 and 1440×900, in EN and AR. The run covered 1,039 frames, and `analyze.py` found:

| Check | Count |
|---|---|
| wrong organization's official mark (mismatch) | 0 |
| two organizations' marks at once | 0 |
| chapter text under the visual stage | 0 |
| horizontal overflow | 0 |
| console / page errors | 0 |

"Under the nav" frames (260) are text passing beneath the fixed bottom bar while scrolling, which is expected for a fixed bar. At rest it occurs only for the AMMN chapter at 320 and 375 px wide, where the chapter is longer than one screen and its list continues below the bar. The baseline showed the same. Focused elements clear the bar through `scroll-padding-block-end`.

`node --test`: 28 pass, 0 fail.

## 7. Limitations

- Emulation only. No physical iPhone, Android device or Safari was available.
- Timings and smoothness come from a software renderer. They establish order and ownership, not frame rate.
- The Tuwaiq mark and the certificate's QR, signature and verification code are still pending owner approval (see Phases 04 and 05).
