"use client";

/**
 * Squeeze carousel, adapted from the 21st.dev component of that name for this site.
 *
 * One panel gets the room and the others squeeze down beside it; opening one widens it, and
 * the copy and the button underneath cross-fade to match. Kept from the original: the props'
 * names and meaning, the slide shape, the arrows, the keyboard, the easeOutExpo curve, a
 * picture drawn at one fixed block and cropped from the middle as its panel narrows.
 *
 * Changed for this site:
 * - No inline styles. The site's Content Security Policy allows stylesheets only, so every
 *   size, colour and motion is in carousel-squeeze.css, driven by data attributes.
 * - No repeated panels. The original is a strip that wraps and needs five slides or more; with
 *   three projects it would show the same ones twice. Here the panels stay in their order and
 *   the open one widens (flex-grow animates), so any number from two up reads cleanly.
 * - Right to left: the arrows and the arrow keys follow the page's direction.
 * - Touch: a sideways swipe on the panels steps to the next or previous one.
 * - The site's own font and colours (the Geist font from a CDN is not loaded).
 * - Its styles are in carousel-squeeze.css, linked through src/styles/islands.css.
 */

import { type KeyboardEvent, type ReactNode, type TouchEvent, useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type SqueezeSlide = {
  /** Stable key. Falls back to the position in the array. */
  id?: string | number;
  /** The dark opening line under the panels. */
  title: string;
  /** The grey sentence that runs on from the title. */
  description?: string;
  /** Picture for the panel. It crops from the middle as the panel narrows. */
  image?: string;
  /** Alt text for that picture. Leave it out and the picture reads as decoration. */
  imageAlt?: string;
  /** Markup to draw in the panel instead of a picture (trusted, from the site's own templates). */
  artHtml?: string;
  /** Sits in the corner of the open panel: a wordmark, a caption. */
  overlay?: ReactNode;
  /** Text on the button. No text, no button. */
  action?: string;
  /** Where the button goes. */
  href?: string;
};

export type SqueezeCarouselProps = {
  /** The panels, in the order they are read. */
  slides: SqueezeSlide[];
  /** Which panel starts open. Default `0`. */
  defaultIndex?: number;
  /** Called with the panel that just opened. */
  onIndexChange?: (index: number) => void;
  /** Widen the panel under the pointer. Default `true`. */
  hoverGrow?: boolean;
  /** Show the two arrow buttons. Default `true`. */
  controls?: boolean;
  /** What a screen reader calls the carousel. Default `"Featured"`. */
  label?: string;
  /** What the arrows are called. */
  previousLabel?: string;
  nextLabel?: string;
  /** The page's direction. Default `"ltr"`. */
  dir?: "ltr" | "rtl";
  className?: string;
  panelClassName?: string;
};

export function SqueezeCarousel({
  slides,
  defaultIndex = 0,
  onIndexChange,
  hoverGrow = true,
  controls = true,
  label = "Featured",
  previousLabel = "Previous",
  nextLabel = "Next",
  dir = "ltr",
  className,
  panelClassName,
}: SqueezeCarouselProps) {
  const count = slides.length;
  const [open, setOpen] = useState(() => Math.min(Math.max(defaultIndex, 0), Math.max(count - 1, 0)));
  const [hover, setHover] = useState(-1);
  const ids = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    onIndexChange?.(open);
  }, [open, onIndexChange]);

  if (!count) return null;

  const wrap = (i: number) => ((i % count) + count) % count;
  const step = (by: number, focus = false) => {
    const next = wrap(open + by);
    setOpen(next);
    if (focus) tabs.current[next]?.focus();
  };
  // the arrow keys and a swipe go the way the page reads
  const forward = dir === "rtl" ? -1 : 1;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: forward, ArrowLeft: -forward };
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const to = event.key === "Home" ? 0 : count - 1;
      setOpen(to);
      tabs.current[to]?.focus();
      return;
    }
    const by = moves[event.key];
    if (by === undefined) return;
    event.preventDefault();
    step(by, true);
  };

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    swipe.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = swipe.current, touch = event.changedTouches[0];
    swipe.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
    // a sideways swipe, not a page scroll: clearly more across than down
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    step(dx < 0 ? forward : -forward);
  };

  return (
    <div
      className={cn("sq", className)}
      dir={dir}
      data-count={count}
      data-hovering={hoverGrow && hover >= 0 && hover !== open ? "" : undefined}
      onMouseLeave={() => setHover(-1)}
    >
      {controls && count > 1 && (
        <div className="sq-controls">
          <Arrow back label={previousLabel} onClick={() => step(-1)} />
          <Arrow label={nextLabel} onClick={() => step(1)} />
        </div>
      )}

      <div
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
        className="sq-row"
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {slides.map((slide, i) => {
          const front = i === open;
          return (
            <button
              key={slide.id ?? i}
              ref={element => { tabs.current[i] = element; }}
              type="button"
              role="tab"
              id={`${ids}-tab-${i}`}
              aria-selected={front}
              aria-controls={`${ids}-panel`}
              aria-label={slide.title}
              tabIndex={front ? 0 : -1}
              data-hovered={hover === i ? "" : undefined}
              // a mouse only: a tap on a tablet also sends mouseenter, and the panel would stay grown
              onPointerEnter={event => { if (hoverGrow && event.pointerType === "mouse") setHover(i); }}
              onClick={() => setOpen(i)}
              className={cn("sq-panel", panelClassName)}
            >
              <Picture slide={slide} />
              {slide.overlay && <span aria-hidden="true" className="sq-overlay">{slide.overlay}</span>}
            </button>
          );
        })}
      </div>

      <div id={`${ids}-panel`} role="tabpanel" aria-live="polite" className="sq-copy">
        {slides.map((slide, i) => {
          const shown = i === open;
          return (
            <div key={slide.id ?? i} aria-hidden={!shown} data-shown={shown ? "" : undefined} className="sq-text">
              <p className="sq-line">
                <span className="sq-title">{slide.title}</span>{" "}
                {slide.description && <span className="sq-description">{slide.description}</span>}
              </p>
              {slide.action && slide.href && (
                <a className="sq-action" href={slide.href} tabIndex={shown ? 0 : -1}>
                  {slide.action}
                  <svg width="6" height="9" viewBox="0 0 6 9" fill="none" aria-hidden="true" className="sq-chevron">
                    <path d="M1.2 1 4.7 4.5 1.2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Drawn at one fixed block and centred, never at its panel's width: the panel only changes how much shows. */
function Picture({ slide }: { slide: SqueezeSlide }) {
  if (slide.image) return <img src={slide.image} alt={slide.imageAlt ?? ""} draggable={false} className="sq-picture" />;
  if (slide.artHtml) return <span aria-hidden="true" className="sq-picture" dangerouslySetInnerHTML={{ __html: slide.artHtml }} />;
  return <span aria-hidden="true" className="sq-picture sq-picture-blank" />;
}

function Arrow({ back = false, label, onClick }: { back?: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="sq-arrow" data-back={back ? "" : undefined}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M6.4 2.6l4.5 4.5H1.8v1.8h9.1l-4.5 4.5 1.2 1.2 6-6 .6-.6-.6-.6-6-6-1.2 1.2Z" />
      </svg>
    </button>
  );
}

export default SqueezeCarousel;
