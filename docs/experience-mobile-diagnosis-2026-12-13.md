# Experience mobile navigation diagnosis

Scope covers the recording from an iPhone 17 Pro and a read-only test of Staging release `5f9deb71-4de3-4624-81ef-3d9a6969e8f5`. The recording shows what rendered. It does not expose touch coordinates, gesture events, or the running build fingerprint.

## Recording

| Time | Observation |
|---|---|
| 0?4 s | The four cover cards and Explore control are already visible. |
| 5?6 s | The station indicator advances from 03 to 04. The screen shows fragments, then the chapter background with no readable content. |
| 7?9 s | Projects enters the viewport, then the view returns to AMMN. Browser chrome changes height during the sequence. |
| 10?12 s | The AMMN text and header move in and out of the visible viewport with scrolling. The complete text can render. |
| 13?16 s | The view goes back through 03 and 02. There is a visible interval with little or no text before SDAIA and then MOE render. |
| 17?20 s | The viewport returns through the first chapter to the cover. |

## Findings

1. **Confirmed: scroll position and reading state diverge.** [Journey draw loop](../public/js/journey/journey.js#L593) fades the chapter text according to the camera's interpolated position. The selected station follows the document's scroll position. When the document moves ahead of the camera, the new chapter can be physically visible but still transparent. This also applies to links inside the chapter because the same animation sets `data-unseen` and disables pointer events below 50% opacity.
2. **Confirmed: Projects has a second content gate.** [The handoff styles](../styles/project-track.css#L224) leave the entire Projects frame transparent until its scroll progress exceeds about 58%. Only the background is visible at first. The header and project controls therefore depend on page position and the animation schedule, even though the mobile project layout uses ordinary vertical reading.
3. **Confirmed: Safari has to reconcile global mandatory snapping with changing geometry.** [The Journey stylesheet](../styles/journey.css#L237) applies document-level mandatory snapping to the masthead, chapter text, Projects and footer. [The layout handler](../public/js/journey/journey.js#L802) recalculates the chapter bands and destinations on resize and after content loads. Physical iOS toolbar movement is visible in the recording. Snapping and remeasurement are plausible contributors to the Projects-to-AMMN rebound. The capture alone cannot distinguish that from a reverse gesture or a tap.
4. **Confirmed: previous verification missed the failure window.** [The browser gate](../test/browser/smoke.py#L13) checks most routes with reduced motion. Its later [touch check](../test/browser/smoke.py#L127) checks named taps and settled destinations. The existing motion suite allows deliberate text gaps in its timeline. These checks can pass while a user temporarily loses the active chapter's content and tap targets during continuous scrolling.

## Reproduction

On published Staging in Playwright WebKit, with 402 ? 740 CSS pixels, mobile/touch emulation, normal motion, and device scale factor 3, the test opened AMMN and scrolled directly to the SDAIA reading block. The first measured position was scrollY 2171, with 453 visible pixels of the SDAIA reading block. The requested chapter was 02, the presented chapter was 04, computed opacity was 0, and pointer events were disabled. All of the chapter text in the viewport was transparent across six sampled animation frames. Once settled, SDAIA's opacity was 1 and pointer events were restored. Scrolling directly to Projects in the same run settled at its heading with opacity 1. This establishes the blank and interaction window in the active build. It does not establish the source of the phone's rebound.

## Proposed correction and acceptance

For touch layouts, keep chapter text and controls in the normal reading flow and let the motion layer animate logos, fragments and color independently. Keep Projects legible from the first visible portion. Give native vertical scrolling priority on touch, then evaluate removing mandatory document snapping there. Keep explicit station links and direct section targets. Verify frame-level text visibility and hit testing continuously, then run the AMMN ? Projects ? back ? earlier chapter sequence with Safari's bars expanded and collapsed on the actual iPhone. Confirm that both languages allow reading long chapters and opening artifacts during the same session.

This pass changed no application code and did not deploy.
