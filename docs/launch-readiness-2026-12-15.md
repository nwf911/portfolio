# Portfolio launch readiness — 2026-12-15

Reviewed local main at 6aac636 with uncommitted changes included, and inspected the public Workers staging URL. A release revision still needs to be selected from the working tree.

## Verified

- Node/Astro built 22 routes and 69 assets. All 43 Node tests passed.
- Chromium, Firefox and WebKit smoke passed the route matrix and bilingual interactions, including Projects and Credential World. The dedicated physical iOS retest remains open.
- All 22 local routes were checked for root-relative anchor, image, script and stylesheet URLs. No HTTP failures were found among those references.
- All 22 staging routes returned 200 and an X-Robots-Tag containing noindex. Local HTML differed on all 22 routes. A build-wide asset revision can change HTML on every route even with identical page content. The new Credential World marker is concretely absent on staging in both languages.
- Wrangler staging dry-run packaged 3453.79 KiB raw and 1914.38 KiB gzip with no bindings. No remote upload was attempted.
- npm audit reported four moderate entries under Astro's SVG toolchain. No high or critical entries were reported. The automated forced downgrade would cross Astro major versions and needs separate evaluation.
- git diff --check flags line endings in new smoke-test lines. GitHub workflow run history was not confirmed.

## Release blockers

| Priority | Gate | Acceptance |
| --- | --- | --- |
| P0 | Freeze and test one release candidate | Review local education and credential changes on a release branch. Pin a revision, run CI and deploy that revision to staging. Compare its version and feature markers with the tested build. |
| P0 | Verify the original iOS failure | Use the iPhone 17 Pro with Safari chrome changing height. Check AMMN → Projects → project detail → back, reversals, slow reading, repeated taps and language switch. Verify Certificates open/close and rotation. Local Journey code already uses proximity snapping and keeps mobile copy readable. |
| P0 | Define production and indexing | Set a production domain and separate Worker config. Keep staging noindex. Verify production indexing headers and HTML, correct canonical and alternate URLs per locale, and sitemap/robots responses. The current canonical origin defaults to the staging host and canonical tags are scoped to About. |
| P1 | Put specialist browser coverage into release gates | Run the dedicated KKU World and Credential World suites against the selected candidate, supplementing the smoke and warmed-cache checks already in workflow. Verify focus, reduced motion, zoom and touch on both locales. |
| P1 | Validate public copy and external destinations | Review credentials, project descriptions and Arabic/English titles. Verify CV, email and external credential links, including assets intended for public access. |
| P1 | Rehearse rollback and pin release ownership | Record the Worker version and Git revision, deploy to staging through the planned path, verify public routes, and confirm the documented rollback. |

## After release

Update the dependency chain when compatible patches are available. Track compressed Worker size and budget the React/Astro island payload before adding new galleries. Keep the existing Squeeze Carousel and desktop-only Lenis unless device evidence calls for a targeted change. Update the README and dependency inventory to describe the current Astro/React hybrid and the newer education surfaces.
