# Astro, the projects carousel and Lenis (V7.1, phases 2 to 4)

Date: 2026-12-13. Branches: `feature/brand-worlds-v7.1` (phases 2 and 3, commit `9db3f50`, on staging)
and `feature/brand-worlds-v7.1-lenis` (phase 4 on top, commit `f0abfdf`, not deployed).

## Phase 2: the site on Astro, no visible change

- Astro 7.5 (`output: 'static'`) with React 19, Tailwind 4 (theme and utilities only, no preflight, so the
  site's own CSS is untouched) and a shadcn `components.json` (`@/*` maps to `src/*`).
- `src/pages/[...route].astro` renders every route from the existing templates (`templates/layout.mjs`).
  The templates stay the source of truth; components are added one at a time.
- `build.mjs` runs `astro build`, then packs `dist/site` and `dist/site/_astro` into the Worker as before.
- CSP: still `script-src 'self'` and `style-src 'self'`, no `unsafe-inline`. Astro's few inline scripts and
  styles (the island loader) are hashed into the policy at build time (`inlineScripts`, `inlineStyles`).
- `tools/compare-astro.mjs`: 20 of 22 pages are byte-identical to the template output; the two Experience
  pages match it everywhere outside the carousel.
- CI (`portfolio-staging.yml`) runs `npm ci` before building.

## Phase 3: the squeeze carousel in Projects

- `src/components/ui/carousel-squeeze.tsx` and `.css`, adapted from the 21st.dev SqueezeCarousel prompt:
  the three projects (no duplicate panels), each project's own art (no stock images), the site's fonts and
  colours, RTL (arrows and arrow keys mirrored), swipe on phones (sideways only, so page scrolling is not
  taken), tablist keyboard support (arrows, Home, End), no inline styles. Index mode is removed.
- Rendered on the server (works before any script) and woken when it comes into view (`client:visible`).
- Removed: `public/js/project-track.js`, the old runway, rail and mode CSS. Kept: the heading, Back to the
  journey, and the colour bridge from AMMN.

## Phase 4 (experiment): Lenis on wide screens with a mouse

- `public/js/smooth-scroll.js`, Lenis 1.3.30 with `lenis/snap`, only when
  `(min-width: 900px) and (hover: hover) and (pointer: fine)` and reduced motion is off.
  Phones and touch screens are unchanged.
- Lenis cannot work with CSS snapping, so while it runs it keeps the same resting points itself: one wheel
  gesture or one key (Page Up/Down, Space, arrows, Home, End) moves one slide, eased (0.75 s, ease-out).
- Not deployed: staging keeps phase 3, so the two can be compared. Preview URLs are off for the staging
  Worker (`preview_urls: false`), and turning them on or creating another Worker is an account change
  left to the owner.
- To keep it: merge `feature/brand-worlds-v7.1-lenis` into `feature/brand-worlds-v7.1` and deploy.
  To drop it: delete the branch.
- Not covered by an automated check: touchpad inertia (macOS) after a gesture could, in principle, start a
  second step. Try it on a real touchpad.

## Checks (all run locally before each step)

| Build | Unit | Layout | Motion | Smoke (Chromium, Firefox, WebKit) | Cache |
|---|---|---|---|---|---|
| Phase 3 (deployed) | 33/33 | 327/327 | 47/47 | passed | passed |
| Phase 4 (Lenis) | 33/33 | 327/327 | 47/47 | passed | passed |

Also: no CSP violations or page errors on the Experience pages (English and Arabic, desktop and phone);
phone swipe moves to the next project in both directions; with Lenis, three wheel gestures, Page Down and
Page Up each land exactly on a chapter.

The phase 2 run on its own was not fully clean: layout passed 327/327, but the smoke and motion files had
already been changed for the carousel while it ran. Phase 2 is therefore covered by the phase 3 run, and
was deployed together with phase 3, not on its own.

Staging: version `8efeafdf-ff82-4e72-a202-22333ff1f459`.

## Notes

- `npm audit`: 4 moderate findings, all in build-time tools pulled in by Astro (css-what via svgo). Nothing
  of them ships in the Worker.
- Astro adds the React client runtime to the Worker's assets (63 assets with the carousel, 60 before).
