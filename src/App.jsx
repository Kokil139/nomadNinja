import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Preloader from '@/components/Preloader';
import ScrollProgress from '@/components/motion/ScrollProgress';

/* Both resolve to the same module, so this is one chunk and one request. */
const BelowTheFold = lazy(() => import('@/components/BelowTheFold'));
const SiteFooter = lazy(() =>
    import('@/components/BelowTheFold').then((m) => ({ default: m.SiteFooter })),
);

/**
 * Hold the rest of the document back until the Hero has had the main thread
 * to itself.
 *
 * Deferring is skipped whenever the reader is not actually starting at the
 * top: a deep link (`/#routes`) or a scroll position the browser restored
 * on refresh both need the whole document present immediately, and there is
 * no entrance to protect in either case.
 */
function useBelowTheFold(introDone) {
    const [ready, setReady] = useState(
        () =>
            typeof window !== 'undefined' &&
            (window.location.hash !== '' || window.scrollY > 0),
    );

    useEffect(() => {
        if (ready) return undefined;

        const show = () => setReady(true);
        /* Timed from the end of the intro rather than from mount, because the
           sheet is shown once per session: a fixed delay long enough to clear
           a four-second intro would hold the page back for nothing on every
           repeat visit. This waits out the Hero's entrance and no more. */
        const timer = introDone ? setTimeout(show, 1500) : undefined;
        /* ...unless they move first, in which case they need it now. */
        const opts = { once: true, passive: true };
        window.addEventListener('scroll', show, opts);
        window.addEventListener('pointerdown', show, opts);
        window.addEventListener('keydown', show, opts);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('scroll', show);
            window.removeEventListener('pointerdown', show);
            window.removeEventListener('keydown', show);
        };
    }, [ready, introDone]);

    return ready;
}

/**
 * Entrance motion is owned by each section through <Reveal>. There is no
 * global animation sweep, so no component can animate a node it does not
 * render.
 */
export default function App() {
    /* The Hero's entrance is held until the intro sheet is on its way out, so
       the two do not play over each other — the sheet opens onto a Hero that
       is already arriving. `Preloader` reports back immediately when there is
       no sheet — a repeat visit, or reduced motion — rather than leaving the
       Hero pinned at its initial state. */
    const [introDone, setIntroDone] = useState(false);
    const handleIntroDone = useCallback(() => setIntroDone(true), []);
    const ready = useBelowTheFold(introDone);

    return (
        <div id="top" className="relative min-h-screen">
            {/* Skip link — first tab stop, hidden until focused. */}
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:left-6 focus:top-6 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-paper"
            >
                Skip to content
            </a>

            <Preloader onDone={handleIntroDone} />
            <Navbar />
            <ScrollProgress />

            <main id="main">
                <Hero ready={introDone} />
                <Suspense fallback={null}>{ready && <BelowTheFold />}</Suspense>
            </main>

            <Suspense fallback={null}>{ready && <SiteFooter />}</Suspense>
        </div>
    );
}
