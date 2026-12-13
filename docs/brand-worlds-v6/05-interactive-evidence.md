# Brand Worlds V6.3 · Phase 05 — Interactive evidence and original website interaction

Branch `feature/brand-worlds-v6`. Builds on phases 01–04. Not deployed.

## 1. Artifact inventory

Searched: `public/images/**`, `content/qualifications.mjs`, `content/experience.mjs`, `content/about.mjs`, `content/journey.mjs`, `/certificates` (`templates/profile.mjs`), every PDF in `public/`, and the git history of `public/images/credentials` (unchanged since `243279c`).

| Asset | Credential id | Size | Issuer | Chapter association |
|---|---|---|---|---|
| `public/images/credentials/tuwaiq.webp` | `tuwaiq-agile-scrum-master` | 900 × 623 | Tuwaiq Academy | **Tuwaiq, confirmed.** The chapter's own facts are this credential. |
| `public/images/credentials/jira.webp` | `jira-learning-path` | 694 × 760 | Atlassian | None documented |
| `public/images/credentials/ibm-support.webp` | `ibm-technical-support` | 484 × 374 | IBM · Coursera | None documented |
| `public/images/credentials/cisco.webp` | `cisco-cybersecurity` | 600 × 600 | Cisco Networking Academy | None documented |
| `public/images/credentials/ibm-data.webp` | `ibm-data-fundamentals` | 600 × 600 | IBM SkillsBuild | None documented |
| — | `professional-membership` | no image | Saudi Council of Engineers | Not chapter evidence |
| `public/nawaf-resume.pdf` | — | — | — | Not chapter evidence |

**Missing materials.** No employment letter, project certificate or other evidence exists in the repository for MOE, SDAIA or AMMN. Nothing was invented, and no independent course was attached to an employer.

### Pending owner approval

1. Should any of `jira-learning-path`, `ibm-technical-support`, `cisco-cybersecurity` or `ibm-data-fundamentals` be shown as evidence with MOE, SDAIA (Sawtak) or AMMN? Nothing in the content links them; issue dates (Nov–Dec 2024, Nov 2026) don't by themselves establish a link.
2. Are new documents available for MOE, SDAIA or AMMN (for example an experience letter)? They would need redaction review before display.
3. `tuwaiq.webp` is shown enlarged in the dialog. The national ID field is already blank. Still readable: the executive's handwritten signature, the verification QR code and the verification code `8YM9K8y`. These are the issuer's own verification features, not private identifiers, but the owner should confirm they may be displayed at full size. The file was not modified.

## 2. Chapter artifact architecture (kept, extended)

Each chapter in `content/journey.mjs` has an `artifacts` array. Zero, one or many items are allowed:

```js
artifacts: [{ id: 'tuwaiq-scrum-certificate', type: 'certificate', credential: 'tuwaiq-agile-scrum-master', approvedForDisplay: true }]
```

- `credential` is the stable `id` in `content/qualifications.mjs`. It plays the role of the suggested `assetRef`; the existing name was kept to follow repository convention.
- The image, title, issuer and date come from that record, so nothing is duplicated and there are no issuer-name conditions.
- Only items with `approvedForDisplay: true` are rendered.
- New: `journey.artifactTypes` gives the label above each item by its `type` ("Certificate" / "شهادة").
- New: `size` (width, height) on each credential image, so a thumbnail is laid out at its own proportions before it loads, with no layout shift.

## 3. Visual presentation

`templates/journey.mjs` `evidence()` and `styles/journey.css`:

| Before | Now |
|---|---|
| A tinted 4:3 card, 7rem (≈ 112 px) wide, padded, the certificate letterboxed inside | The document at its natural 900:623 ratio, `clamp(8.5rem, 11vw, 11.5rem)` wide (141–158 px at 1280–1440; up to 9rem or 38 % on phones), on white with a hairline edge and a soft shadow, like a sheet on the page |
| Placed directly after the period line | Separated from the role by a hairline rule (`currentColor` at 22 %), so it reads as supporting evidence under the professional facts |
| Caption: name, issuer, View | Caption: type label ("CERTIFICATE"), name, issuer · detail, View (underlined) |

The caption stays aligned with the text column (34rem max). Arabic mirrors the layout, uses no capitals or letter spacing, and keeps the image unmirrored.

## 4. Original pointer interaction (reused, not replaced)

Verified current values: `public/js/site.js` 290–335, `styles/site/07-projects.css`, `styles/site/08-credentials.css`. They match the historical contract.

| Property | Current value |
|---|---|
| Trigger | `.project-link, [data-pointer-preview]`, `pointermove` from a mouse, when `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)` |
| Content | A clone of the link's `.project-art` in `.project-pointer-preview` (fixed, z-index 4, `min(17rem, 33vw)`) |
| Position | Pointer + 18 px, clamped to a 12 px gutter inside the viewport |
| Entrance / exit | `preview-in` .23s `var(--ease)` (opacity 0, scale .94 → 1); `preview-out` .16s ease-in (→ opacity 0, scale .97) |
| Hidden on | `click`, `scroll`, `resize`, `pagehide`, a media change |
| Thumbnail scale | Projects 1.065, credentials 1.045 |

The journey artifact keeps `[data-pointer-preview]` and `.project-art.credential-art`, so it uses this code as is. The preview shows the certificate as `/certificates` does. `site.js`, `07-projects.css` and `08-credentials.css` are unchanged, so Projects and Certificates behave exactly as before.

**Approach region.** The link extends 0.55rem (≈ 9 px) beyond the picture and caption on every side (`padding` returned by a negative `margin`). The preview starts as the pointer comes near the certificate without any layout change. The region stays inside the chapter's text column, so no other content triggers it.

**Not clipped.** The preview is fixed on `<body>` at z-index 4, above the journey stage (in flow), the bar (3) and the menu button (3).

## 5. Expanded view

The existing `<dialog class="journey-viewer">` is kept:

- click, tap or Enter opens it;
- Escape, the Close button or the backdrop closes it;
- focus returns to the link;
- the reading position is restored. This now uses an instant scroll (Phase 03 `jump()`), so the site's smooth scrolling can't drift it.

Image size: up to `min(92vw, 62rem)` and `94dvh - 7rem`, which is 992 px wide at 1440 and 359 px at 390. The caption reads, for example, "Certificate · Agile Scrum Master · Tuwaiq Academy · Certificate of attendance". "View" is part of the link and works.

## 6. Changed files

| File | Change |
|---|---|
| `templates/journey.mjs` | Artifact markup: `width`/`height` from `size`, type label; comment on the artifact system |
| `content/journey.mjs` | `artifactTypes` |
| `content/qualifications.mjs` | `size` on the five credential images (measured from the files) |
| `styles/journey.css` | Artifact presentation, approach region, Arabic label style, phone column |
| `test/worker.test.mjs` | The artifact keeps the pointer-preview classes, its natural size and its type label |
| `templates/layout.mjs` | Cache version |

## 7. Test results

Headless Chromium, mouse and touch emulation. Evidence in `evidence/05-evidence/`.

| Check | Configurations | Result |
|---|---|---|
| Preview appears on hover, with the certificate image | 1440×900 EN/AR × Moving/Still View | 4/4 |
| Preview follows the pointer (+18 px offset measured: pointer 243,479 → preview 261,497) | same | 4/4 |
| Thumbnail enlarges (`matrix(1.045…)`) | same | 4/4 |
| Preview hides on leave | same | 4/4 |
| Certificate fully visible, hit-testable at three points, text opacity 1, inside the viewport | 320×568 EN, 390×844 AR, 768×1024 EN, 1280×720 EN, 1440×900 AR | 5/5 |
| Click opens the enlarged view; Close visible | 1440 EN | Pass |
| Tap opens the enlarged view; Close visible | 390 AR | Pass |
| Escape closes, focus returns to the link, scroll position unchanged | 1440 EN, 390 AR | 2/2 |
| Enter opens; the Close button closes and restores focus | 1440 EN, 390 AR | 2/2 |
| Touch: tap opens, no hover preview left | 390 EN | Pass |
| Wrong-organization association | Desktop: the artifact belongs to the copy, whose opacity follows the Tuwaiq text state (Phase 02). Phones: it is in flow under the Tuwaiq heading. Phase 02–04 sweeps show 0 mismatches. | Pass |

Totals: **28/28 interaction checks**. `node --test`: 28/28.

Screenshots:

- `interact/hover-en-moving.jpg`, `hover-ar-moving.jpg`, `hover-en-still.jpg`, `hover-ar-still.jpg`;
- `interact/cert-*.jpg`;
- `interact-dialog/dialog-1440-en.jpg`, `dialog-390-ar.jpg`.

Recordings of the certificate interaction are produced in Phase 07 with the other recordings.

## 8. Limitations

- Only one approved artifact exists, so the multi-item layout (a vertical list of the same rows) was verified with markup and CSS but not with real second items.
- The pointer preview inherits `site.js` behaviour: it hides on any scroll, including a wheel tick while hovering. This is the original interaction, kept as instructed.
