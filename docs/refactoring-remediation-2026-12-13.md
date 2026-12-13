# Refactoring and technical debt remediation

## Executive summary

This pass adds a staging browser gate, consolidates scroll ownership, makes asset URLs deterministic, extracts pure Journey calculations, and defers binary decoding. The site retains its bilingual static rendering, Worker deployment model, artwork, and interaction designs. Existing working-tree edits were carried forward.

## Architecture before and after

| Surface | Before | After |
|---|---|---|
| Build and delivery | Static pages and assets embedded in one Worker. Entry scripts carried manually chosen versions. | Same routes and Worker shape. One content-derived revision covers the asset graph. Generated markup, module imports and CSS references share that revision. |
| Worker | Decoded all embedded binaries during module evaluation. | GET decodes the requested binary once and replaces its encoded copy. HEAD leaves binaries encoded. |
| Navigation | Generic language restoration could run before a Journey chapter deep link or Project Track restoration. | Explicit chapter hashes own chapter position. Enhanced Project Track owns its selected item. Shared reading-position restoration applies to other language switches. |
| Journey | Rendering, camera math, interpolation, timing, layout and browser I/O shared one module. | The scene module still owns layout, rendering and orchestration. `scene-math.js` and `transition.js` own pure calculations with unit coverage. |
| Release checks | Node tests and a deployed English Work marker. | Three-engine browser smoke, warmed-cache upgrade, and bilingual deployed checks for Experience, Certificates and Work. Failed verification blocks the deploy job. |

## Backlog results

| ID | Status | Evidence |
|---|---|---|
| QA-01 | Partially Resolved | The workflow gates deployment on browser checks and expands deployed smoke to six route variants. Repository branch-protection settings and hosted GitHub runner behavior remain unverified. |
| QA-02 | Resolved | Smoke and unit link checks derive routes from the source registry. The release gate checks every route in two sizes, both languages, modal navigation and focus, marquee state, rapid selection, reduced motion, and progressive fallbacks. |
| REL-01 | Resolved | The build stamps resource references, module imports and CSS URLs with a deterministic graph revision. Chromium loaded the new transitive module with its original cache warmed. Direct links to documents or certificates remain stable. |
| REL-02 | Resolved | Removed duplicate language scroll writes and limited manual history restoration to saved project state. Scoped the page curtain away from same-document Journey and Project Track transitions. The serial motion suite passed the swipe-back check after an earlier concurrent run failed it. |
| MAINT-01 | Resolved | Extracted and unit-tested scene math, camera interpolation and timing calculations. Kept WebGL and DOM integration in their existing owner. |
| PERF-01 | Resolved | Compared local build size and isolated module import. Lazy decoding cuts startup work and avoids retaining both representations. Static asset hosting separation remains deferred pending live measurements. |
| MAINT-02 | Resolved | Removed the retired credential grid, old caption and text-cover selectors, mobile minimum-height and scroll-snap rules. Kept the artwork, image, verification-link and shared pointer-preview styles. Source search identified no active grid or caption markup. |
| SEC-01 | Resolved | Build validation rejects sensitive public paths, duplicate routes and incomplete locale objects. Metadata and shared text links get context-specific escaping. Explicit null preserves intentionally omitted About subtitles. Trusted rich About content still renders by design. |
| DEP-01 | Resolved | Recorded vendored component versions and provenance, checked OSV for versioned packages, and pinned CI actions to release commit IDs. Proofread's upstream revision remains unrecorded. |

## Changed files

- `.github/workflows/portfolio-staging.yml` pins Actions, adds the browser gate and checks deployed route markers.
- `build.mjs`, `tools/revise-assets.mjs` and `tools/validate-build.mjs` own revision generation and build validation.
- `templates/index.mjs` and `templates/work.mjs` enforce route and slug uniqueness. `templates/layout.mjs` and `templates/parts.mjs` protect metadata and shared link contexts. `content/about.mjs` marks deliberate omissions.
- `worker.mjs` decodes binaries on demand.
- `public/js/site.js` and `public/js/project-track.js` arbitrate language and history restoration. `styles/project-track.css` scopes mode transitions. `public/js/journey/{journey,scene-math,transition}.js` separate orchestration from pure calculations. `templates/journey.mjs` and `styles/journey.css` reserve the active label width and isolate the chapter handoff transition.
- `styles/site/08-credentials.css` retains only the shared credential styles used by the current templates and preview.
- `test/worker.test.mjs`, `test/build-contract.test.mjs`, `test/browser/{smoke,cache_upgrade,journey_layout,journey_motion}.py`, `tools/list-routes.mjs` and `tools/serve-worker.mjs` provide regression, cache and build-contract checks. The legacy handoff check now measures the shared View Transition mark under the same landing and duration thresholds.
- `README.md` documents the build and release gate. `docs/dependencies.md` records the dependency inventory, provenance and advisory review.

## Performance

| Measure | Baseline | Remediation build |
|---|---:|---:|
| Worker raw bytes | 2,951,669 | 2,986,025 |
| Worker gzip bytes | 1,763,785 | 1,769,294 |
| Median cold module import in local Node 24 | 160.96 ms | 14.41 ms |

Gzip sizes use Node zlib defaults. Import timing uses 11 fresh Node processes per build and starts immediately before dynamic import of `dist/worker.mjs`. It excludes process startup and network I/O. This measures local module evaluation, while the build sizes include other worktree changes present when each artifact was generated. Cloudflare isolate latency and first-image latency were not measured.

## Verification

| Check | Baseline | Remediation |
|---|---|---|
| Build | 22 pages and 58 assets | 22 pages and 60 assets |
| Node tests | 29 passed | 33 passed |
| Journey motion quick suite | 20 passed | 20 passed on the serial run. An earlier run passed 19 of 20 when the Android-emulated Arabic swipe-back landed one chapter away from its expected position. |
| Journey layout and regression | 213 passed | 128 layout and 98 behavior checks passed across two shards. Both shards include the final page-error assertion, for 225 distinct checks. Updated the legacy handoff and artifact probes to observe the current working-tree interfaces. |
| Cross-browser gate | Route-only audit smoke | 22 routes at desktop and mobile widths in Chromium, Firefox and WebKit. The local gate also verified Project Track return, credential focus/scroll restoration and fallback interactions. |
| Warm asset cache | None | A warmed Chromium context fetched and executed a revised transitive import. |

The [layout results](brand-worlds-v7/evidence/remediation-v2-matrix/results.json), [behavior results](brand-worlds-v7/evidence/remediation-v2-behavior/results.json), and [motion results](brand-worlds-v7/evidence/remediation-serial-motion/results.json) are available in the locally ignored evidence directory. The final build also passed the cross-browser gate, including Project Track mode switching with the route curtain scoped out of its local transition.

## Remaining technical debt

- Confirm that the verification job is required in GitHub branch rules and exercise the hosted runner and deployed smoke during the next authorized staging release.
- Measure Cloudflare isolate startup and initial binary GET latency before deciding whether to separate static assets or adjust caching.
- Record the upstream Proofread commit if it can be recovered. Apply context-aware validation to any future external content ingestion.
- Geometry measurement and WebGL resource lifecycle still live in the Journey orchestrator. Further extraction can use the current motion and layout tests as the behavioral reference.

## Rollback and release readiness

The runtime keeps the existing Worker entry point, paths and staging configuration. For local rollback, reverse the remediation-specific hunks while preserving the surrounding working-tree changes, rebuild, and run the baseline suites. For a future authorized deployment rollback, redeploy the last verified Worker artifact using the existing staging rollback procedure. Versioned references will follow the restored artifact's revision.

Local verification passed. Staging readiness remains conditional on checking the required status in repository settings and passing the hosted browser gate and deployed smoke during an authorized staging release. This execution did not deploy or write Git history.
