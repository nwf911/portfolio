# KKU World: the King Khalid University scene on /certificates

Direction: KKU brand identity in a scene that moves with the page's own scrolling. The site's
navigation, typography and blue navigation identity are unchanged. The credentials below the scene
are Credential World (docs/credential-world.md), which replaced the credential exhibition and leaves
this scene as it is.
Code: `src/components/education/` (KKUWorld.tsx, kku-world.css, motion.mjs), wired in
`templates/profile.mjs` (`kkuWorld`) and `src/pages/[...route].astro` (island `kku-world`, `client:visible`).

Rule: motion follows the user; the user never follows the motion.

## Why scrolling felt long (the pinned version, measured)

The previous version pinned the scene (a sticky stage of one screen) inside a tall runway and drove
every layer from one progress value over that runway. While pinned, the page scrolled but its
content stayed put: the user kept scrolling to make the animation advance. On phones, Lenis
(`syncTouch`) eased touch scrolling on top, so the page also lagged behind the finger.

Measured in Chromium on the served build (`scrollY` where the credentials' logo marquee starts):

| | pinned (before) | native flow (now) |
|---|---|---|
| desktop 1440x900, English | runway 2880px, **1980px pinned (2.2 screens)**, marquee at 2951 | scene 2216px, **0px pinned**, marquee at 2286 |
| desktop 1440x900, Arabic | (same runway) | scene 2152px, 0px pinned, marquee at 2230 |
| phone 390x664, English | runway 1129px, **465px pinned (0.7 screen)**, Lenis on touch, marquee at 1199 | scene 1376px, 0px pinned, no Lenis, marquee at 1446 |
| phone 390x664, Arabic | (same runway) | scene 1354px, 0px pinned, marquee at 1432 |

(Measured before two later changes: on phones the heading now takes the first screen, and the GPA
and honors were added; the phone scene is 1629px in English, the desktop height is unchanged.)

On a phone the credentials now start a little further down (the logo, the degree, the network and
the years are laid out one after the other instead of on top of each other in one pinned screen),
but every pixel scrolled moves the content by exactly that pixel: there is no stretch where the
page holds still.

## Architecture

Before: sticky stage + runway (320svh desktop, 170svh phone), one global progress p, Lenis on phones.

Now:
- The scene is ordinary content in the page's flow: nothing sticky or fixed, no runway or spacer, no
  snapping, no wheel or touch listeners, no scroll locking. Lenis is not loaded on this page (it is
  still used only on the Experience page, desktop only, as before).
- Each element has its own progress from its own position in the viewport (`motion.mjs`):
  `enter(top, vh, from, to)` (0 as its top reaches `from` of the viewport's height, 1 at `to`) and
  `pass(top, height, vh)` (0 entering at the bottom, 1 leaving at the top). Element positions are
  measured from the layout (offsetTop chain), not from transformed boxes, and re-measured by a
  ResizeObserver; a change of width or of the phone / reduced-motion queries rebuilds.
- Two kinds of motion, one system (Web Animations driven by one rAF loop, no other library):
  - scrubbed tracks: paused animations whose time is set from progress (parallax, the green
    world's edge, the network, the years line, the exit edge);
  - reveals: short animations played forward when an element rises into view (top above 88% of the
    viewport) and back when it leaves below (top below 97%); the gap prevents flicker. A reload
    mid-page puts already-passed elements in place without playing them.
- Smoothing: with a fine pointer (mouse, trackpad) scrubbed tracks follow their target with a short
  exponential ease (time constant 80ms, so they settle well within the 0.3–0.6s range); on touch
  they follow the scroll position directly.
- GSAP ScrollTrigger was not used: it is not in the repository (only GSAP core, SplitText and Flip
  are vendored, for the home page), and adding it would add a second motion system next to the
  Web Animations the scene already needs for the CSP.
- CSP: no style attributes. Layers move with Web Animations and SVG attributes (transforms,
  opacities, `stroke-dashoffset` on `pathLength="1"` paths, the years line).

## Motion contract (element by element)

| # | element | trigger | motion |
|---|---|---|---|
| 01 | Page heading | page open | the heading rises through a mask (CSS, .9s), the lede after it (.8s, .2s later); three triangles beside it drift and turn at their own speeds as it scrolls away (pass, up to 36px; 12px on phones). |
| 02 | Green world | its top from 100% to 55% of the viewport | a light green edge of triangles leads, the KKU green follows; the edge settles into a row of 18px triangles (10.8px on phones). The Asiri triangle pattern drifts slowly (60px; 24px on phones). |
| 02 | Logo | reveal | mask from the bottom (clip-path inset 100% to 0), scale .92 to 1, opacity, 0.8s; then parallax of 40px (14px on phones) over its pass. Two heritage layers of triangles: the near one moves 70px (24px) and turns -5 to 5 degrees, the far one moves -30px (-10px) the other way. |
| 03 | Typography | reveal | the scene's heading line and the degree (level, Computer Science, university) rise line by line: 0.6s each, 80ms stagger, 28px (18px on phones), through a mask. |
| 03b | GPA and honors | reveal | under the degree, above the network and the years: the GPA line rises 10px (0.5s) and the figure counts up from 0.00 to exactly 4.53 (0.7s, ease-out, tabular figures so its width never changes), once per visit (not again on scrolling back, a resize or a rebuild); the honors line (sand `#d0b38b`) follows 150ms later with the same rise. Without the script or with reduced motion the final values are in the page. |
| 04 | Network | its top from 95% to 30% | 25 triangles close in on a 5x5 grid, nearest corner first, and become points; each side draws once both ends have arrived, then the diagonals. Right to left in Arabic. |
| 05 | Timeline | its top from 95% to 60% | 2020 appears, the line draws, then 2024. The years are always in the page text and in a sentence for screen readers. |
| 06 | Exit | its top from 100% to 45% | a light green, then a white geometric edge rise from the bottom of the green; the green ends as a row of triangles over the page's white, straight into the credentials' logo marquee, with no blank area. |

Phones (below 900px): one column, the logo centred at up to 20rem, the network below the degree,
smaller distances (above). As on a laptop, the page heading takes the first screen (at least 82svh,
the visible screen with the browser's bars, less the header): the green edge shows near its bottom
and the logo is below, revealed as the page scrolls.

Reduced motion, no script, or no Web Animations: the complete scene, still (every line shown, the
network complete, the years line full). Before the island hydrates, the elements it will reveal are
hidden for at most 2.5s (`html.scroll-ready`, only when script runs and motion is allowed).

## Assets and where they come from

Official (King Khalid University brand guide, short version 2024 V1.1,
https://www.kku.edu.sa/sites/default/files/2024-06/brand-guidline.pdf, PDF page 7, the logo colour
variants), cut with the kit's `tools/fetch-official-assets.py` crop boxes and rendered at 10x,
original backgrounds kept, not recoloured, not redrawn. The rendered green ground is `#00532f`
(and the grey `#7f7f7f`), one step from the scene's `#005430` in two channels: the PDF's own raster
colour, not visible as a box on the scene.

- `public/images/education/kku/kku-logo-white-on-green.png` (1911x1630): full logo, white, on green,
  used only on the KKU green.

The PDF's own vector export was not used: it carries the whole page clipped down, not a clean logo.
The guides themselves are not part of the site or the repository.

Not official, made for the portfolio and inspired by the guide and the Asiri (Al-Qatt) triangle
tradition of the region: the triangle edges, the ground's pattern, the heritage layers and the
network (drawn in the component), and the light greens `#cfe5d6` (leading edge), `#b9d9c4` (lines)
and `#e0eee5` (small text). The honors sand `#d0b38b` comes from the owner's brief (it was not in
the repository before). The approved scene colour is `#005430` (short guide p9; full guide RGB
0 84 48).

## Data

`content/qualifications.mjs` `education`: `startYear` 2020 added, `year` 2024 kept; `level` and
`major` added so the scene reads them rather than repeating them. `gpa` (4.53 of 5.00) and
`honorsLine` (Graduated with Honors / التخرج بمرتبة الشرف) are shown in the KKU scene only (the
owner's decision, 2026-12-14); `honors` stays the short form on the home page and /education. No
graduation project on any public page. The menu and the page are named Education & Credentials /
التعليم والمؤهلات; the routes /certificates, /education and /courses are unchanged.

## Tests

- `test/kku-world.test.mjs` (node): element progress (`enter`, `pass`, `revealed` with its
  hysteresis), every window and the reveal and parallax values inside the brief's ranges, the edges
  (the world settles into the static edge, the exit ends in green triangles), the network (links only
  once their ends have arrived), the smoothing settling; the served page in both languages (no
  runway, no smooth-scrolling script, one image, no style attributes, its place before the
  marquee); the logo file; the menu; the GPA count-up (ease-out, two decimals throughout, ends on
  4.53); the GPA and honors in the scene only, after the university and before the years, final
  values in the served page; no graduation project.
- `test/browser/kku_world.py` (Chromium, Firefox, WebKit; English and Arabic), read from what is
  rendered (element boxes, computed styles, SVG attributes, screen pixels):
  - architecture: nothing sticky or fixed, no spacer, no snapping, no Lenis; content moves exactly as
    far as the page scrolls;
  - each element at its own place in the viewport: the world's edge and colours (pixels), the logo
    hidden below, mid-reveal, in place (dominant, its proportions, clear of the text), parallax
    within its limits, the heritage layers at their own speeds and directions, the lines' stagger,
    the GPA counting up once to 4.53 at a steady width, the honors following, no second count on
    scrolling back; the network at three positions, the years at three, the exit edge and the white
    below it;
  - scrolling back gives the same states; every 0.3 screen down the page looks different;
  - touch swipes (phone) move the page at once; one wheel turn moves it at once; rapid wheel
    scrolling reaches the credentials and leaves each element in the state for its position;
  - widths 320, 375, 390, 430, 768, 1024, 1440, 1920: no clipped text or geometry, logo clear of the
    text, no sideways scroll; turning a phone (390x844 and 844x390); navigating to /about and back;
  - Chromium: long animation frames while scrolling through (no script blocking), layout shift
    (CLS under .02), no animations left behind after rebuilds;
  - still: reduced motion (desktop, phone), no script, a logo that fails to load; no CSP or page
    errors; the marquee, the credential viewer, the menu and the routes.
- Evidence (`docs/kku-world-evidence/`):
  - `before/`: the pinned version (170svh phone runway with Lenis): recordings desktop and phone, English
    and Arabic, and screenshots at p 0 to 100;
  - `after/`: recordings desktop-en, desktop-ar (wheel), phone-en, phone-ar (touch swipes),
    fast-desktop-en and fast-phone-ar (rapid down and back up), reverse-desktop-ar (wheel) and
    reverse-phone-en (touch) (opened at the credentials and scrolled back up), and `shots/` at each
    element's place (desktop and phone, English and Arabic).

## Limitations

- Tested in Playwright's Chromium, Firefox and WebKit with phone emulation and synthetic touch; not
  on a real phone. Momentum (a fling) is the browser's own and was not reproduced in the tests.
- Headless Chromium paints without a GPU: frames of 50–80ms appear while scrolling, all in rendering
  with no script blocking; a real device with a GPU was not measured.
- The evidence recordings and screenshots are about 33 MB together; keep them out of the repository
  if that matters.
