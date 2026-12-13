# Codebase audit and technical debt assessment

Scope: the `nawaf-portfolio` working tree on `feature/brand-worlds-v6`, based on `cfb9914` with local edits included. This is an assessment with a remediation backlog. Application source and deployment settings were preserved.

## Architecture

- Node 24 renders paired English and Arabic routes from repository-owned content and templates. The current build emits 22 pages and 58 assets.
- The Cloudflare Worker is a read-only static route dispatcher. It serves a generated map and applies response headers. The reviewed runtime has no database, authentication, uploads, or outbound API calls.
- The browser uses enhancement modules for shared navigation, WebGL scenes, the Project Track, and the credential exhibition. These modules have different state, fallback, and navigation behavior.
- Staging is intentionally public and advertises `noindex`. The production environment and Cloudflare account controls were outside the review.

## Prioritized backlog

| ID | Priority | Finding and evidence | Recommended change and acceptance |
|---|---|---|---|
| QA-01 | P1 | The staging gate builds and runs Node tests, with syntax checks for three scripts. The browser suites live under `test/browser` outside that gate. Its deployed smoke check verifies English `/work` only. [Workflow](../.github/workflows/portfolio-staging.yml#L16) | Make a short browser smoke suite a required check. Exercise Experience, its Project Track, and the Certificates viewer in both languages. Broaden deployed smoke coverage to those same routes. |
| QA-02 | P1 | The browser regression list omits `/work` and `/ar/work`. The suite's certificate interaction test targets the Experience artifact dialog, while worker tests for the separate Certificates exhibition mostly assert output counts and links. [Browser suite](../test/browser/journey_layout.py#L240) · [Route coverage](../test/browser/journey_layout.py#L321) · [Worker tests](../test/worker.test.mjs#L243) | Generate route cases from the registry and add committed tests for marquee pause, rapid switching, modal keyboard navigation, and restoring focus and scroll. Include no-JS and reduced-motion cases. |
| REL-01 | P2 | Cache identity is manual and mixed. Journey JavaScript and its imports use manually maintained query versions. The credential and marquee assets have stable URLs. The Worker permits asset reuse for five minutes. [Template](../templates/layout.mjs#L79) · [Journey import](../public/js/journey/journey.js#L25) · [Headers](../worker.mjs#L31) | Add content-derived revisions for built assets and module dependencies. Validate an upgrade from build A to B in a previously warmed browser. |
| REL-02 | P2 | Experience chapter state, Project Track navigation, and the shared language switch all influence scroll position. The journey and Project Track also share document-level snap behavior. [Journey CSS](../styles/journey.css#L204) · [Track CSS](../styles/project-track.css#L135) · [Track history](../public/js/project-track.js#L169) · [Shared restoration](../public/js/site.js#L166) | Specify ownership of scroll restoration at the handoff. Add cases for direct links, back/forward, language switching, resize, and transitions between moving and still views before extracting shared logic. |
| MAINT-01 | P2 | The journey module is 995 lines and combines WebGL resources, layout, drawing, transition state and navigation. Its public behavior already has a measurable motion suite. [Resource setup](../public/js/journey/journey.js#L212) · [Drawing](../public/js/journey/journey.js#L548) · [Timing](../public/js/journey/journey.js#L735) | Extract pure transition calculations and layout measurement first. Keep DOM and WebGL updates behind their existing interfaces and preserve capture-based motion checks. |
| PERF-01 | P2 | The generated Worker is 2,951,669 bytes raw and 1,763,785 bytes gzip in this build. The first module evaluation decodes every embedded binary, regardless of the route requested. These measurements are build sizes. Cold-start latency has not been measured. [Build records](../build.mjs#L44) · [Decode loop](../worker.mjs#L2) | Measure staging startup and payload growth. If the footprint matters, evaluate separating static assets from the Worker and confirm response headers, fallbacks, and caching behavior. |
| MAINT-02 | P3 | The old credential grid CSS remains globally bundled. Its mobile rule applies a viewport-height minimum to any `.credential-card`, including the current editorial list, which overrides it locally. The journey still uses the shared artifact artwork styles. [Legacy styles](../styles/site/08-credentials.css#L25) · [Current override](../styles/credential-exhibition.css#L23) · [Journey usage](../templates/journey.mjs#L65) | Remove retired grid rules selectively, preserve the shared artwork classes, and retest the certificate exhibition and Journey artifact dialog. |
| SEC-01 | P3 | The trust boundary includes everything copied into `public/` and strings interpolated by repository templates. The build publishes recognized file types recursively. Template text and URL escaping are not centralized. There is no runtime untrusted content source in the reviewed paths. [Public build loop](../build.mjs#L44) · [Template helpers](../templates/parts.mjs#L21) | Document that files under `public/` are publishable. Add checks for sensitive paths, route collisions, and missing translations. Introduce context-aware escaping before admitting any external content feed. |
| DEP-01 | P3 | GSAP, Flip and SplitText are checked in as version 3.15.0 browser files. They bypass a package lockfile and any advisories driven solely by package metadata. The staging workflow also resolves action tags at execution time. No vulnerable version was established in this review. [Vendor files](../public/js/vendor) · [Workflow](../.github/workflows/portfolio-staging.yml#L19) | Record vendor versions, provenance and update ownership in a small inventory. Include vendored code in advisory review and pin deploy workflow actions to reviewed revisions. |

Priority reflects operational exposure and regression risk. The cache and architecture entries describe risks that need validation.

## Verification

From the repository root, the checks use `node build.mjs`, `node --test`, `python test/browser/journey_motion.py --quick --label audit-motion`, and `python test/browser/journey_layout.py --label audit-layout`. The Python suites use Playwright's Chromium and write their evidence into the existing ignored evidence directory.

- Node `24.19.0`. Build succeeded, all 29 Node tests passed, and syntax checks passed for 34 non-vendored JS and MJS files in content, templates and browser code.
- The quick Experience motion suite passed all 20 checks. It exercised English desktop and Arabic phone emulation, including forward/reverse transitions, rapid input and touch gestures.
- The full layout and regression suite passed all 213 checks. It covered the Journey, Project Track handoff, certificate artifacts, keyboard navigation and bilingual layouts. The four Experience load samples reported CLS between 0.000 and 0.005. [Layout results](brand-worlds-v7/evidence/audit-layout/results.json) · [Motion results](brand-worlds-v7/evidence/audit-motion/results.json)
- Chromium, Firefox and WebKit each loaded all 22 routes at a 390px viewport with reduced motion. The smoke pass checked status 200, a document title, horizontal overflow and uncaught page errors. Each engine also opened the Certificates viewer and restored keyboard focus after Escape in both languages at 1440px.
- Chromium exposed all four Experience chapter headings and all six credential links with JavaScript disabled. The same checks passed with JavaScript enabled and WebGL unavailable.
- Defensive static security review completed with zero reportable findings in the investigated surfaces. It covered route lookup, response policy, the static asset pipeline, browser trust boundaries and CI secret references. This was a single review of current source. Git history, dependency advisories, production settings, live credentials and physical device behavior were not assessed.

## Delivery order

1. Put browser smoke coverage in CI and make it a deployment prerequisite.
2. Cover bilingual scroll and modal transitions before altering their implementations.
3. Add deterministic asset versions, then remove retired credential selectors.
4. Measure Worker startup before changing hosting architecture. Split the journey module gradually behind the existing motion checks.
