// Where Astro writes a route's page (astro.config.mjs: outDir dist/site, build.format 'file').
export const astroDir = 'dist/site/';
export const astroFile = route => astroDir + (route === '/' ? 'index' : route.slice(1)) + '.html';
