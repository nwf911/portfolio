# Nawaf Alshehri · Portfolio

A bilingual portfolio with work case studies, experience, credentials, and an About page. The staging Worker builds from the repository root. All text lives in `content/`, written as `{ en, ar }` pairs (a plain string is used for both languages):

| File | What it holds |
|---|---|
| `content/site.mjs` | Name, location, navigation, contact links |
| `content/pages.mjs` | Page titles, search descriptions and opening text |
| `content/projects.mjs` | Projects shown on /experience, their own pages and the home page |
| `content/experience.mjs` | Work history (also feeds the home page and About timeline) |
| `content/qualifications.mjs` | Degree, registration, certificates and courses |
| `content/about.mjs` | The Meet me page (`/about`): its five sections |
| `content/heritage.mjs` | The home page's Living Heritage section: the welcome and its paths, the heading and project labels |
| `content/journey.mjs` | The Experience journey: chapters, scene colours, logo manifest (`brandProfiles`) |
| `content/learning-providers.mjs` | Course and certificate providers shown in the logo marquee |

Page templates are in `templates/`; they hold markup and short interface labels only:

| File | Pages |
|---|---|
| `templates/index.mjs` | The list of all pages (start here to add one) |
| `templates/layout.mjs` | Head, header, menu and footer around every page |
| `templates/release.mjs` | Staging or production build: indexing, canonical host |
| `templates/parts.mjs` | Shared pieces: buttons, project cards, language helpers |
| `templates/home.mjs` | Home |
| `templates/heritage.mjs` | The Living Heritage section on Home (the welcome and the selected projects) |
| `templates/about.mjs` | Meet me (`/about`); `templates/about-art.mjs` draws its three line drawings |
| `templates/work.mjs` | Each project page (/work/&lt;slug&gt;) |
| `templates/profile.mjs` | Experience and Education & Credentials (/certificates) |
| `templates/contact.mjs` | Contact |
| `templates/errors.mjs` | Page not found |
| `templates/journey.mjs` | The journey chapters on Experience |
| `templates/project-track.mjs` | Selected work at the end of Experience |
| `templates/credential-world.mjs` | Credential World on Certificates |
| `templates/infinite-logo-marquee.mjs` | Provider logo marquee |
| `templates/icons.mjs` | Small line icons for Experience |

`worker.mjs` is the Cloudflare Worker that serves the built pages; `build.mjs` produces `dist/worker.mjs` from all of the above.

## Build and test

With Node.js 24, run from the repository root:

```sh
node --check public/js/site.js
node --check public/js/about.js
node --check worker.mjs
node build.mjs
node --test
npx --yes wrangler@4.169.1 dev
```

The local server prints its address. Open its root URL for English or append `/ar` for Arabic. In Windows PowerShell, use `npx.cmd` in place of `npx` if required.

`public/` is a publishing boundary. For example, `public/images/logos/ammn-lockup.svg` is served at `/images/logos/ammn-lockup.svg`. Keep credentials, private documents and configuration outside this directory. The build rejects sensitive paths, route collisions and missing translations. Use explicit `null` for deliberately omitted optional copy. The build adds one content-derived asset revision to resource references, including module dependencies and CSS resources. Stable download links and the original route paths remain available.

The Worker serves the generated routes, answers the retired /work, /education and /courses (and their /ar forms) with a 301 to /experience#projects or /certificates, and decodes binary responses on the first GET for each asset. It has no runtime package dependencies, outbound calls, bindings, or application secrets.

For the staging browser gate, install the pinned Playwright tooling and run these checks after `node build.mjs`:

```sh
python -m pip install playwright==1.64.1
python -m playwright install chromium firefox webkit
python test/browser/smoke.py
python test/browser/cache_upgrade.py
```

Each part of the site has its own browser suite in `test/browser/` (each starts its own server unless noted): `heritage.py` (the home page's Living Heritage section), `navbar.py`, `journey_layout.py`, `journey_motion.py`, and `kku_world.py` and `credential_world.py` (these two need a running server: start `node tools/serve-worker.mjs 8800` and pass `--base http://127.0.0.1:8800`). Software WebGL (SwiftShader) is slow, so timing checks can fail by chance on a busy machine; run a failing suite again on its own before treating a failure as real.

The route registry feeds the browser checks. The [dependency inventory](docs/dependencies.md) records the versions and maintenance procedure.

## Styles

Stylesheets are in `styles/`. The files in `styles/site/` are joined in name order into `/css/site.css` (loaded on every page); `styles/about.css` is served as `/css/about.css` (About page only) and `styles/journey.css` as `/css/journey.css` (Experience & Projects only). Order matters where two rules target the same element, so keep the numbering.

| File | What it styles |
|---|---|
| `01-fonts-and-colors.css` | Fonts and color variables — change the site's fonts and palette here |
| `02-base.css` | Resets, links, focus outlines, reduced-motion switch |
| `03-header.css` | Logo, top links, Menu and language buttons |
| `04-menu.css` | The full-screen menu and floating Menu button |
| `05-hero.css` | Home page photo, moving name and location row |
| `06-sections.css` | Buttons, section headings, home intro, fact columns, contact links, profile lists |
| `07-projects.css` | Project cards, artwork and the mouse-follow preview |
| `08-credentials.css` | Certificate cards |
| `09-footer.css` | Footer |
| `10-transitions.css` | Welcome screen, page transitions, scroll reveal |
| `11-arabic.css` | Arabic-only rules (spacing, line height, heading scale) |

Page-specific sheets, each served as `/css/<name>.css`: `about.css`, `journey.css`, `project-track.css`, `credential-world.css`, `logo-marquee.css`, `proofread.css`, `heritage.css` (Home only).

React islands built by Astro live in `src/` (`src/pages/[...route].astro` wraps the templates; `src/components/ui/carousel-squeeze.tsx` is the projects carousel, `src/components/education/KKUWorld.tsx` the KKU World). Type-check them with `npx tsc --noEmit`.

The home intro (`public/js/proofread/home-intro.js`, on scroll, both ways) plays the Proofread effect (Variation 02) from Codrops [TextCharacterAnimations](https://github.com/codrops/TextCharacterAnimations), MIT. `public/js/proofread/proofread.js` and `styles/proofread.css` are the original files, unchanged. The Arabic text uses `proofread-rtl.js`, a copy with its changes marked `RTL:`: the caret stands on the left of each glyph, letters keep their joined forms with zero-width joiners, and wrong keys come from the Arabic keyboard. GSAP 3.15, SplitText and Flip are in `public/js/vendor/`, under the GSAP standard licence; only the home page loads them.

The home intro has a sofa scene (`public/js/home-scene.js`, images in `public/images/about/`): he stands in front of the sofa, sits down once the page has scrolled a little way through the intro, and stands again on the way back up; the move always plays through. There are two drawings, standing and seated; the script morphs one into the other with WebGL, from a list of matching spots on the body (`points` and `hands` in the script, in the art's own units). The legs and feet of `seated.webp` come from the standing drawing, because the seated original stops at the knees. With reduced motion, without WebGL or without JavaScript, the seated picture shows instead.

After the intro, the home page continues into the Living Heritage section (`templates/heritage.mjs`, text in `content/heritage.mjs`, styles in `styles/heritage.css`, scripts in `public/js/heritage/`). It is a plaster wall with a welcome and the selected projects on it. The welcome is a greeting and a short paragraph that tells the visitor what there is to discover (work, learning, ways of thinking, projects) without giving the details, then three paths: Professional experience, Education & Credentials, Meet me. The projects follow: a heading (with a link to all projects) and each project's picture and one sentence.

- **Words** (`words.js`): the welcome, the heading and each project sentence are split into whole words (never letters, so Arabic keeps its joined forms and numbers their order); as they come into view each word rises out of a blur into sharp ink, word by word and line by line, and they sink back as they leave. A hidden copy of the full text is what screen readers read.
- **Relief** (`sculpture.js`): a carved relief of the art (`public/images/heritage/wide.webp`, `mobile.webp` on portrait phones) grows out of the wall like nerves: thin branching lines that lean towards the art's carving, then swell into it, and shrink back to the lines before they sink. It grows under a broad brush that follows the pointer with a little inertia and leaves its carving standing behind it for a moment (the brush itself reaches under the words; its branches keep clear of them), round the welcome, the heading and each project as they arrive (two growths reaching towards each other), now and then as the page scrolls, and, after ten or so quiet seconds, as one faint breath. A 160×112 field holds each spot's height, colour and direction of travel; it rises over about a second, sinks over about two, and follows the pointer with a little inertia. The relief rises first where the art has edges and colour, comes up near-white, takes on the art's colours (quietened) while it is held, and returns to plaster before it sinks. Text is shielded from the automatic growth: none rises behind a visible word, a project's text or a project picture. WebGL draws it (lit from the art's own light and shade); without WebGL, or if the WebGL context is lost, a 2D canvas draws a simpler version. Nothing is drawn while the field is empty, off screen, or in a hidden tab, and a slow machine gets a smaller canvas. The scripts and art are fetched only once the page has loaded and the wall comes near.
- **Scrolling**: the home page keeps the browser's own scrolling on every screen.
- **Fallbacks**: with reduced motion the wall shows the still art and every title in full; without JavaScript the titles and project links are plain markup.
- **Responsive**: the projects alternate their shapes on wide screens and stack on phones; the art is never mirrored for Arabic.

The selected projects (Athar, WordLoop) sit on the wall with their real pictures and one sentence each; a word follows the mouse over a picture (`projects.js`).

The Meet me page (`/about`, opened by the round “Meet me” button on the home page) has five sections on a charcoal, white, white, charcoal, deep charcoal sequence; the colours are at the top of `styles/about.css`. `public/js/about.js` runs it without any library: heading lines rise out of a mask, the rows under “My disciplines” open one at a time, the “Understand before building.” statement fills with ink as the page scrolls, the interest list swaps the line drawing beside it, and the page background eases to the tone of the section being read. The three drawings are computed in `templates/about-art.mjs` and are part of the page. With reduced motion or without JavaScript every section keeps its own colours and all text is shown.

Arabic is set in IBM Plex Sans Arabic on every page, in three weights (`public/fonts/plex-arabic-400/500/600.woff2`, OFL): 400 for text, 500 for interactive titles, 600 for headings. The font is limited to Arabic letters, so Latin words and numbers keep the English fonts. `styles/site/11-arabic.css` holds what Arabic needs site-wide (no letter spacing, open line height, the heading scale, a 24px phone margin); the Arabic layout of the Meet me page is in the “Arabic” block at the end of `styles/about.css`, and its text in `content/about.mjs` is written for Arabic readers, not translated line by line.

The Experience & Projects page (`/experience`) opens with the journey: Ministry of Education, SDAIA, Tuwaiq Academy and AMMN as four chapters of one scene, ending on the site's own “NA.”. The markup (`templates/journey.mjs`, text in `content/journey.mjs` and `content/experience.mjs`) is four ordinary articles, each with the organization's mark on its ground, and that is what shows without JavaScript, without WebGL2, with reduced motion, or after the “Still view” button. Otherwise `public/js/journey/journey.js` draws one canvas with one set of fragments (144, or 84 on phones) and one camera. The page's own scroll only chooses the chapter (each is about one screen); the scene then plays to it by itself in about two seconds, and plays backwards when the page goes back. The fragments stand at different depths along the lines of sight from each chapter's viewpoint, so they read as a picture only from there; between chapters the camera travels on while each fragment turns edge-on and changes outline (disc, triangle, block). Each chapter then resolves into the real mark: the script draws the logo file small, reads where its emblem is filled (`emblem`, `align` and `shape` in `brandProfiles`), slides the fragments onto those places, and fades in the untouched file, laid over the canvas at the same spot. The marks are never redrawn; the pictures the fragments pass through on the way are in `public/js/journey/motifs.js`, where `compose()` must return one entry per fragment. The script uses no library.

The logo files in `public/images/logos/` are the organizations' own, saved byte for byte; `brandProfiles` in `content/journey.mjs` is their manifest (source address, date, checksum, variant, what is still unconfirmed). To replace one, save the new file, update its entry and check that its `emblem` box still covers the emblem. SVG files are served with their own Content-Security-Policy so a logo's internal styles apply.

Layout (V5): on wide screens the canvas covers the screen but places each mark in the scene column of a 12-column grid (text 5 columns, gap 1, mark 6; mirrored in Arabic), level with its chapter's text; `logo.fit` in `content/journey.mjs` sets each mark's optical size (`wide` = share of the column, `tall` = share of the screen height, `most` = a pixel cap for raster files). On phones (below 900px) every chapter starts with its own band (`.journey-slot`, about 29% of the screen height): the band holds at the top while its mark forms, then scrolls away with the text, and the canvas moves into the band of the current chapter, so it never covers text. Chapter evidence is listed per chapter in `artifacts` (stable ids from `content/qualifications.mjs`); only items the owner has confirmed belong there. An artifact uses the site's pointer preview and opens in the `journey-viewer` dialog (Escape or the backdrop closes it, and focus returns to the link). Scene background colours are chosen for contrast with each mark and are not official brand colours.

## Design system

- Use white, charcoal, gray, and blue for the main surfaces, text, and action emphasis. Tokens are in `styles/site/01-fonts-and-colors.css`.
- Type: Plus Jakarta Sans for English text and Host Grotesk Medium for big English headings, IBM Plex Sans Arabic for Arabic; all self-hosted in `public/fonts/` with their OFL licences. Use a fluid gutter and font scale, and a single-column grid at 730px and below.
- Share navigation, footer, action styles and the project-list template. The selected navigation item uses `aria-current`.
- Keep native links and keyboard navigation available without JavaScript. Pointer movement only applies to fine mouse pointers and respects reduced motion. Browser-supported page transitions are progressive enhancement.
- Staging advertises `noindex, nofollow` by HTTP header and HTML metadata. The staging URL is accessible to anyone with the link. A production build (above) drops both on its own host only.

## Deployment and recovery

Staging uses the `personal-portfolio-staging` Worker. The GitHub workflow targets pull requests into `staging` and pushes to `staging`. To enable automatic deployment, set the repository variable `PORTFOLIO_STAGING_AUTO_DEPLOY` to `true`, set `CLOUDFLARE_ACCOUNT_ID` and `PORTFOLIO_STAGING_URL`, and provision the scoped `PORTFOLIO_STAGING_API_TOKEN` GitHub secret. Keep the token outside the source tree.

To restore a prior staging deployment, select the previously verified Worker version in **Deployments**, roll back to it, and rerun the URL smoke checks. If it is the first deployment and no prior version exists, disable the staging Worker URL while diagnosing. Cloudflare's [rollback documentation](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) covers both the dashboard and CLI.

A build is staging (noindex) unless `PORTFOLIO_PRODUCTION_ORIGIN` names the production address (`templates/release.mjs`). A production build is indexable on that host only, every page carries its canonical link and its English, Arabic and x-default alternates, and `/sitemap.xml` lists every page (named in `robots.txt`). To release it:

```sh
PORTFOLIO_PRODUCTION_ORIGIN=https://your-domain node build.mjs
npx wrangler deploy --env production   # the "personal-portfolio" Worker; attach the domain to it in Cloudflare
```

Repository history includes the original [Next.js template by Ali Bagheri](https://github.com/AliBagheri2079/dennis-snellenberg-portfolio).
