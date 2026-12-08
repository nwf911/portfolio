// Plays the Codrops Proofread effect on the About heading, once, when it
// enters the viewport: proofread.js, unchanged, in English, and its
// right-to-left copy, proofread-rtl.js, in Arabic. Wired the way the original
// demo's index.js does it: built after the fonts load, show() for reduced
// motion, refresh() after a resize.
const block = document.querySelector('[data-proofread]');

if (block && window.gsap && window.SplitText && window.Flip) {
    gsap.registerPlugin(SplitText, Flip);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rtl = getComputedStyle(block).direction === 'rtl';
    Promise.all([import(rtl ? './proofread-rtl.js' : './proofread.js'), document.fonts.ready]).then(([{Proofread}]) => {
        // The demo marks each line of text with data-line, one caret per line;
        // the heading wraps with the screen, so its lines are found as laid out
        SplitText.create(block, {type: 'lines', linesClass: 'about-proofread-line'}).lines.forEach(line =>
            line.setAttribute('data-line', ''),
        );
        const effect = new Proofread(block);

        if (reducedMotion) {
            effect.show();
            return;
        }

        // The demo plays when the block's top passes 80% down the screen
        const observer = new IntersectionObserver(
            entries => {
                if (!entries.some(entry => entry.isIntersecting)) return;
                observer.disconnect();
                effect.play();
            },
            {rootMargin: '0px 0px -20% 0px'},
        );
        observer.observe(block);

        let frame = 0;
        window.addEventListener('resize', () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => effect.refresh());
        });
    });
}
