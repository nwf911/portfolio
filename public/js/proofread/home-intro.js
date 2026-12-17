// Plays the Codrops Proofread effect on the home intro (#intro) as it scrolls
// into view, going down or coming back up, the way the demo plays its small
// and big texts: each block plays when it comes into view and resets once it
// has left the screen, so it plays on every pass. The round "More" link
// springs in as the big words are typed.
// proofread.js is the unchanged original; proofread-rtl.js its Arabic copy.

const section = document.querySelector('#intro');
const blocks = section ? [...section.querySelectorAll('[data-proofread]')] : [];
const more = section?.querySelector('.intro-more');

const timing = {
    // how far into the screen a block must come before it plays
    margin: '-10% 0px -10% 0px',
    // seconds after the big words start that the "More" link springs in
    more: 0.45,
};

if (blocks.length && window.gsap && window.SplitText && window.Flip) {
    gsap.registerPlugin(SplitText, Flip);
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const rtl = getComputedStyle(section).direction === 'rtl';

    Promise.all([import(rtl ? './proofread-rtl.js' : './proofread.js'), document.fonts.ready]).then(([{Proofread}]) => {
        const effects = blocks.map(block => new Proofread(block));

        // the true text at once, for reduced motion (also when it is turned on while the page is open)
        const still = () => {
            effects.forEach(effect => effect.show());
            if (more) gsap.set(more, {autoAlpha: 1, scale: 1, overwrite: true});
        };
        if (reduceMotion.matches) return still();
        reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) still(); });

        const springIn = () =>
            gsap.fromTo(
                more,
                {autoAlpha: 0, scale: 0.4},
                {autoAlpha: 1, scale: 1, duration: 0.7, delay: timing.more, ease: 'back.out(1.8)', overwrite: true},
            );
        const hideMore = () => gsap.set(more, {autoAlpha: 0, scale: 0.4, overwrite: true});

        blocks.forEach((block, index) => {
            const effect = effects[index];
            const hasMore = more && block.closest('.intro-big');
            let armed = true;

            if (hasMore) hideMore();

            new IntersectionObserver(entries => {
                if (reduceMotion.matches || !armed || !entries.some(entry => entry.isIntersecting)) return;
                armed = false;
                effect.play();
                if (hasMore) springIn();
            }, {rootMargin: timing.margin}).observe(block);

            new IntersectionObserver(entries => {
                if (reduceMotion.matches || armed || entries.some(entry => entry.isIntersecting)) return;
                armed = true;
                effect.reset();
                if (hasMore) hideMore();
            }).observe(block);
        });

        let frame = 0;
        window.addEventListener('resize', () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => effects.forEach(effect => effect.refresh()));
        });
    });
}
