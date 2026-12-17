# Credential World V3 on /certificates

The lower part of /certificates, below the KKU scene and the provider marquee: six issuer tiles that
open in place into one detail stage. It replaces the credential exhibition (list + sticky preview +
dialog) and the two course lists that repeated it on this page.

Code: `templates/credential-world.mjs` (markup and data mapping), `styles/credential-world.css`,
`public/js/credential-world.js`; wired in `templates/profile.mjs` (`certificatesPage`) and
`templates/layout.mjs` (loaded on the page that carries the marquee). No new dependency. The KKU
scene (`src/components/education/`) and its data are untouched.

Specification: the approved implementation kit `credential-world-v3` (README, contracts, tokens,
acceptance criteria, reference.html). The kit's reference is a prototype; the repository is the
source of every fact, file and link.

## Baseline

- Branch `main`, HEAD `6aac636`, with the uncommitted KKU work of the previous tasks in the tree.
- Screenshots before any edit: `docs/credential-world-evidence/before/` (1440×900 and 390×844,
  English and Arabic, reduced motion).
- KKU scene: the full-page screenshots before and after are pixel-identical down to the end of the
  scene in all four views (first differing row is below the scene). Its server HTML differs only in the
  build-wide cache token `?v=…` on the logo, which changes whenever any asset changes.

## Asset inventory

| Tile | Record (`content/qualifications.mjs`) | Issuer mark | Document | Public link |
|---|---|---|---|---|
| 01 Atlassian | `jira-learning-path` | `/images/logos/atlassian.svg` 48×48 | `/images/credentials/jira.webp` 694×760 | none in repo |
| 02 Tuwaiq | `tuwaiq-agile-scrum-master` | `/images/logos/tuwaiq-lockup.webp` 1400×281 | `/images/credentials/tuwaiq.webp` 900×623 | none in repo |
| 03 SCE | `professional-membership` | `/images/logos/sce.svg` 110×46 | **none in repo**: honest "no preview" message | none in repo |
| 04 IBM | `ibm-technical-support` | `/images/logos/ibm.svg` 50×21 | `/images/credentials/ibm-support.webp` 484×374 | Coursera verify URL (kept) |
| 05 Cisco | `cisco-cybersecurity` | `/images/logos/cisco.svg` 40×40 | `/images/credentials/cisco.webp` 600×600 | Credly badge (kept) |
| 06 SkillsBuild | `ibm-data-fundamentals` | **no official SkillsBuild mark in repo**: the name as plain text | `/images/credentials/ibm-data.webp` 600×600 | Credly badge (kept) |

Every record has one attachment in the repository; no record has several (the kit expected more for
SkillsBuild; none exist here). Marks are used as files, in their own colours, never redrawn.

## Migration map

| Before (on /certificates) | After |
|---|---|
| Exhibition card per credential (6) + sticky preview + dialog with previous/next | One tile per credential (6) and its record in the stage; no sequential navigation |
| Exhibition `detail` / `category` / `issuer` / `image` / `verify` | Record: type, issuer, title, detail line, document, "View credential" |
| "Atlassian Jira courses" list (3) | In the Atlassian record, "Courses in this path", with their dates |
| "Training & course certificates" list (6) | Five are a tile's record; Web3 (IT GEEK) is under "Additional training" in the same stage |
| `#courses`, `.credential-*` markup on this page | Removed from this page; `/education` and `/courses` were retired on 2026-12-17 and now redirect (301) to /certificates |
| "Academic and professional qualifications" link to /education under the section | Removed at the owner's request (2026-12-14); the page now ends with Credential World and the footer. Since 2026-12-17 /education redirects (301) here and the home page's "View qualifications" links to /certificates (owner's decision, audit P1-05) |

Files removed (used only by the exhibition): `templates/credential-exhibition.mjs`,
`public/js/credential-exhibition.js`, `public/js/credential-viewer.js`, `styles/credential-exhibition.css`.
`styles/site/08-credentials.css` stays: the experience journey uses its artwork classes.

Data differences between the kit and the repository (the repository wins, nothing overwritten): the
kit's SCE title "Specialist Computer Science" is the repository's record "Professional membership"
with the detail "Computer Science Specialist"; Cisco's title is "Introduction to Cybersecurity"; IBM's
issuer is "IBM · Coursera"; the kit's empty dates are the repository's dates where it has them.

## Architecture

- Server-rendered markup: each tile is a link to its record (`#cw-<id>`). Without JavaScript the
  record shows in the stage through `:target`, and × returns to the tiles.
- With the script the scene is marked ready, the links act as buttons (`role="button"`, Enter and
  Space), and `tabindex="0"` keeps them in Safari's Tab order (Safari skips plain links).
- One owner of state `{ phase: overview | opening | detail | closing, id, trigger }`. Each action
  cancels what is running and takes a generation number, so a stale animation never settles.
- The tiles and the open record share one grid cell of the stage: the stage is as tall as the taller
  of the two and opening never adds height at ordinary sizes. At 200% zoom, large text or long text
  the cell simply grows with the page (no inner scroll, nothing clipped).
- Native scrolling only: no wheel or touch listener, no pinning, no scroll lock, no snap, no history
  change. Escape closes (unless a dialog is open). A direct link `#cw-<id>` opens that record.
- Strict CSP: no inline style attributes; colours come from `data-brand` in the stylesheet; motion
  is WAAPI.

## Motion (as built, measured in the browser test)

| Moment | What moves | Timing |
|---|---|---|
| Entrance (once, on first view) | 6 tiles: opacity 0→1, 12px rise | 450ms each, 55ms apart, ends at 725ms |
| Hover / focus (fine pointer) | border to the issuer colour, mark up 3px | 250ms, tile size unchanged |
| Open | record grows from the tile's box (clip-path) | 550ms `cubic-bezier(.22,1,.36,1)` |
| | background white → issuer's soft colour | 400ms |
| | head, tabs, details: opacity, 8px rise | 300ms from 200ms |
| | document: opacity, 12px rise, 1.5° | 600ms from 180ms (ends 780ms) |
| | brand motif (abstract, aria-hidden, behind content) | 350–400ms from 250ms |
| Close | record shrinks back into its tile, content fades | 550ms; focus back on the tile |
| Reduced motion | opacity only | 100ms; no entrance, no transforms |

Motifs: Atlassian two converging forms, Tuwaiq squares assembling, SCE a gold line, IBM a line
wipe, Cisco signal bars rising, SkillsBuild data blocks. One shot each; the issuer's mark is never
transformed.

## Marquee and background enhancement (owner's follow-up brief, 2026-12-14)

- The marquee keeps moving under the pointer (hover pause removed). The "Pause logo movement" button
  stays: moving content longer than 5 seconds needs a user control (WCAG 2.2.2); it is never
  triggered by hover. It still pauses off-screen and in a hidden tab (nothing visible to move).
- Logos in their official colours (the grey filter is gone), each with a soft drop-shadow glow in
  its tone (`tone` in `content/learning-providers.mjs`: blue Atlassian, IBM and Coursera, cyan Cisco,
  purple Tuwaiq; gold is ready for an institutional mark, none in the marquee today), on a faint
  lit band with hairline edges. Reduced motion: still, scrollable by hand, same colours.
- Credential World background: `linear-gradient(180deg, #f7f8fc, #eef2f8)` with a soft white radial
  light behind the tiles and a hairline top and bottom edge; flat fallback `#f3f5fa`.
- Evidence: `docs/credential-world-evidence/enhance/` before/after, desktop and phone, both languages.

## V4: Aurora Glow × Frosted Pearl × centred marks × brand-reactive light (2026-12-14)

The approved layout, content, interaction and the marquee are unchanged; only the material changed.

- **Aurora Glow.** `.cw-aurora` (aria-hidden, pointer-events none, behind everything in the scene):
  three large radial light layers, blue `#819BFF`, purple `#B58CEF`, cyan `#77D8C9`, on `#E9EEFC`.
  The soft edges come from the gradients themselves, so no filter is animated; only transform
  (8–12% translation, scale 1–1.15, rotation −12° to +16°) and opacity move, 18/21/24s, alternate,
  ease-in-out, staggered by negative delays (no reset). They rest when the scene is far from view.
  Reduced motion: the same composition, still.
- **Frosted Pearl.** Tiles: `linear-gradient(145deg, #fff/.93, #fff/.68)`, a white .79 hairline,
  `0 5px 18px rgb(48 60 117/.06)` and a white inner top edge. Same sharp corners, padding, gaps and
  box; measured at the eight viewports in both languages, every tile's size and place is unchanged
  (the only shift is 1px, the section's former top hairline). The open record keeps its solid soft colour.
- **Centred marks.** Each tile is three zones (`grid-template-rows: auto minmax(0,1fr) auto`); the
  official file is centred in the middle zone (measured within 0.6px everywhere). Optical heights
  (desktop): Atlassian 62, Tuwaiq 46, SCE 54, IBM 42, Cisco 74 (its artwork is small in a square
  file), SkillsBuild's name 1–1.5rem; ×0.62 below 900px, ×0.36 on small or short phones (≤380px wide
  or ≤700px tall) so the tiles keep their size. `object-fit: contain`, never stretched or mirrored.
- **Brand-reactive light** (fine pointer, and keyboard focus): the surface a little more opaque
  (400ms), the border in the issuer's light (350ms), a 22px glow at 17% of it (400ms), the mark
  scaled 1.05 (300ms), and one diagonal reflection across the surface (700ms, beneath the content,
  reset on leave; mirrored in Arabic so it never overflows on the scrolling side). Lights: the kit's
  tokens, SCE `#BC974C`. Touch: the same light only while pressed. Reduced motion: no scale, no sweep.
- **Contrast.** Small text in the scene uses the site's own `--muted` (#545557). Measured from
  screen pixels behind each text, at five moments of the aurora, 1440 and 390, both languages:
  lowest 5.01:1 (section label).
- Evidence: `docs/credential-world-evidence/v4/` (before/after screenshots, `aurora-hover-*` and
  `aurora-tap-phone-en` recordings, `flow/` open and close of every record).

## Measurements (Chromium, scene scrolled to the top of the screen)

| Viewport | Scene height EN / AR | Last tile bottom EN / AR | Six tiles in one screen |
|---|---|---|---|
| 320×568 | 802 / 679 | 701 / 596 | **no** (exception, see below) |
| 375×667 | 698 / 691 | 611 / 603 | yes |
| 390×844 | 861 / 880 | 764 / 784 | yes |
| 430×932 | 876 / 895 | 775 / 795 | yes |
| 768×1024 | 890 / 910 | 785 / 804 | yes |
| 1024×768 | 738 / 760 | 646 / 667 | yes |
| 1440×900 | 823 / 848 | 725 / 749 | yes |
| 1920×1080 | 844 / 868 | 736 / 760 | yes |

Stage height in overview and in every record is equal within 2px at 1440×900 and 390×844 in both
languages. Lowest text contrast measured: 4.72:1 (type label on the Tuwaiq record).

## Tests

- `test/browser/credential_world.py`: overview at the eight viewports in both languages (columns,
  sideways scroll, clipping, inner scrollbars, 44px targets, 12px labels, fit); each record by mouse,
  touch and keyboard (its title, document, proportions, public link, focus, announcement, stage
  height, scroll position, nothing left running); motion timings, motifs, rapid input, resize and
  turn mid-transition; reduced motion; no script; direct link, reload, back; 200% zoom and 150% text;
  contrast; CSP; marquee pause/resume; KKU GPA and honours; no second course list; nothing pinned.
- `test/worker.test.mjs`: every credential, document, public link, Jira course and Web3 once in the
  served page, no inline styles, no old exhibition or course list.
- Updated for the new markup: `test/kku-world.test.mjs` (order), `test/browser/smoke.py`,
  `test/browser/kku_world.py` (page parts).

All emulated in Playwright (Chromium, Firefox, WebKit); not tested on a physical device here.

## Limitations

- 320×568: the six tiles need about 700px; they are not shrunk below readable sizes, so the page
  scrolls naturally (the contract's exception for very short screens).
- SCE has no document and SkillsBuild has no official mark in the repository; both are shown
  honestly (message / plain name) until the files are supplied.
- The kit's brand stage colours are presentation tokens, not verified brand standards.
