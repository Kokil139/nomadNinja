import {
    lazy,
    Suspense,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { useReducedMotion } from 'motion/react';
import IntroMark from '@/components/IntroMark';

/**
 * `@remotion/player` and the Remotion runtime are ~95kB gzipped — most of the
 * site's own bundle again. Loading that *before* first paint in order to cover
 * first paint would be self-defeating, so it is split out and fetched while
 * the storyboard's opening beat is on screen.
 *
 * Nothing else in this file may reach `remotion`. `IntroMark` is imported from
 * its own module for exactly that reason: importing it from the composition
 * instead pulled the whole runtime back into the entry chunk and took it from
 * 125kB to 192kB gzipped, with the lazy chunk left holding 20kB of nothing
 * much.
 */
const IntroPlayer = lazy(() => import('@/components/IntroPlayer'));

/** If the chunk has not arrived by now, stop waiting and hand over the page. */
const CHUNK_BUDGET = 2600;
/** Skipping fast-forwards rather than cuts — the finale still plays, quickly. */
const SKIP_RATE = 3.5;

/** Ask for the intro again from anywhere: `replayIntro()`. */
export function replayIntro() {
    try {
        sessionStorage.removeItem('nn-intro');
    } catch { /* storage blocked; the event below is enough */ }
    window.dispatchEvent(new CustomEvent('nn:intro-replay'));
}

/**
 * The opening sheet.
 *
 * Reproduces `assets-source/Animation.png` — twelve frames of sumi-e: the mark
 * on paper, a ninja cutting a stalk of bamboo into five sections as the page
 * loads, those sections laying themselves out as a bar, one stroke across the
 * screen, and the paper tearing along it and peeling away to the left onto the
 * Hero.
 *
 * The sequence itself lives in `src/remotion/` and is played by
 * `<IntroPlayer>`. This component owns everything around it:
 *
 * - **Whether it runs at all.** Once per session, never under reduced motion.
 *   A curtain you sit through on every navigation is a tax, not a flourish.
 * - **The opening beat**, drawn here with no extra JavaScript so there is
 *   something on screen the instant React mounts — the storyboard's first
 *   frame is a hold on the mark, so the beat that covers the chunk fetch is
 *   one the sequence wanted anyway.
 * - **The hand-off.** `onDone` fires when the tear opens, not when the paper
 *   has gone, so the Hero's entrance is already under way behind the opening.
 * - **The escape hatches.** A budget on the chunk, a fast-forward on any
 *   input, and a replay.
 *
 * It never blocks: the Hero is mounted and interactive underneath from the
 * first frame, and this layer is `pointer-events: none` throughout.
 */
export default function Preloader({ onDone }) {
    const reduced = useReducedMotion();

    /**
     * Two separate questions, and collapsing them into one is a trap.
     *
     * `wanted` is decided once and never changes. `phase` is where the run has
     * got to. They were once a single flag, which meant the component returned
     * `null` on the very render that was supposed to start the exit — so the
     * sheet never left, it simply vanished.
     */
    const [runId, setRunId] = useState(0);
    const [wanted, setWanted] = useState(() => {
        if (typeof window === 'undefined') return false;
        /* `?intro` forces it, which is the only sane way to work on a thing
           that is otherwise shown once per session. */
        if (/[?&#]intro\b/.test(window.location.search + window.location.hash)) return true;
        try {
            return sessionStorage.getItem('nn-intro') !== 'seen';
        } catch {
            /* Storage blocked — show it, once, and move on. */
            return true;
        }
    });

    const enabled = wanted && !reduced;
    const [phase, setPhase] = useState('opening'); // opening → playing → gone
    const [speed, setSpeed] = useState(1);
    const [size, setSize] = useState(() => ({
        w: typeof window === 'undefined' ? 1440 : window.innerWidth,
        h: typeof window === 'undefined' ? 900 : window.innerHeight,
    }));

    const doneFired = useRef(false);
    const finish = useRef(null);

    /** Hand the document back its own background before the sheet leaves. */
    const clearIntro = useCallback(() => {
        document.documentElement.classList.remove('intro');
    }, []);

    const reveal = useCallback(() => {
        if (doneFired.current) return;
        doneFired.current = true;
        try {
            sessionStorage.setItem('nn-intro', 'seen');
        } catch { /* nothing to do */ }
        clearIntro();
        onDone?.();
    }, [onDone, clearIntro]);

    const dismiss = useCallback(() => {
        reveal();
        setPhase('gone');
    }, [reveal]);

    finish.current = dismiss;

    /* Announce immediately when there is no sheet to wait for, so the Hero
       does not sit at its initial state waiting for a callback that is never
       coming. */
    useLayoutEffect(() => {
        if (!enabled) {
            clearIntro();
            onDone?.();
        }
    }, [enabled, onDone, clearIntro]);

    /* Measure once per run. The composition is laid out for a fixed size, so a
       resize mid-run would letterback it; four seconds is not long enough for
       that to be worth a listener, and re-measuring would restart the clock. */
    useLayoutEffect(() => {
        if (!enabled) return;
        setSize({ w: window.innerWidth, h: window.innerHeight });
    }, [enabled, runId]);

    /* The chunk budget. On a slow connection the opening beat holds for a
       while and then the page is simply handed over — better than a mark
       sitting on a blank sheet indefinitely because a 95kB file is in flight. */
    useEffect(() => {
        if (!enabled || phase !== 'opening') return undefined;
        const timer = setTimeout(() => finish.current?.(), CHUNK_BUDGET);
        return () => clearTimeout(timer);
    }, [enabled, phase, runId]);

    /* Any input fast-forwards. Not a hard cut: the reader who has seen it once
       still gets the tear and the peel, at three and a half times the speed. */
    useEffect(() => {
        if (!enabled || phase === 'gone') return undefined;
        const skip = () => setSpeed(SKIP_RATE);
        const opts = { once: true, passive: true };
        window.addEventListener('pointerdown', skip, opts);
        window.addEventListener('keydown', skip, opts);
        window.addEventListener('wheel', skip, opts);
        window.addEventListener('touchstart', skip, opts);
        return () => {
            window.removeEventListener('pointerdown', skip);
            window.removeEventListener('keydown', skip);
            window.removeEventListener('wheel', skip);
            window.removeEventListener('touchstart', skip);
        };
    }, [enabled, phase]);

    /* Replay, for a design review or a "watch it again" control. Everything is
       keyed on `runId`, so the player is torn down and rebuilt rather than
       seeked — a fresh mount is the only way to be sure no beat is left
       half-played. */
    useEffect(() => {
        const again = () => {
            doneFired.current = false;
            setSpeed(1);
            setPhase('opening');
            setWanted(true);
            setRunId((n) => n + 1);
        };
        window.addEventListener('nn:intro-replay', again);
        return () => window.removeEventListener('nn:intro-replay', again);
    }, []);

    useEffect(() => () => clearIntro(), [clearIntro]);

    if (!enabled || phase === 'gone') return null;

    return (
        <div
            key={runId}
            /* `pointer-events-none` because this genuinely never gates the
               page: the Hero is mounted and interactive underneath from the
               first frame, and a reader who wants to scroll past the intro
               can. */
            className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
            aria-hidden="true"
        >
            {/* Beat one, drawn with no Remotion in the path so it is on screen
                the moment React mounts. The player's own first beat is the
                same mark at the same size, so the hand-over is invisible. */}
            {phase === 'opening' && (
                <div className="washi absolute inset-0 grid place-items-center">
                    <IntroMark scale={Math.min(size.w, size.h) / 900} />
                </div>
            )}

            <Suspense fallback={null}>
                <IntroPlayer
                    width={size.w}
                    height={size.h}
                    speed={speed}
                    onReveal={reveal}
                    onFinished={dismiss}
                />
            </Suspense>

            {/* The player mounts under the opening beat and takes over from
                it; this flips the beat off on the next tick, once the player
                has certainly painted its own identical first frame. */}
            {phase === 'opening' && <PhaseHandover onSettled={() => setPhase('playing')} />}
        </div>
    );
}

/**
 * Flip from the static opening beat to the player on the frame *after* the
 * player has mounted.
 *
 * Doing it in the same commit would show one frame of bare paper between the
 * two marks — the static one is already gone and the player has not painted
 * yet. Two rAFs is the cheapest way to be certain a paint has happened.
 */
function PhaseHandover({ onSettled }) {
    useEffect(() => {
        let raf2 = 0;
        const raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(onSettled);
        });
        return () => {
            cancelAnimationFrame(raf1);
            cancelAnimationFrame(raf2);
        };
    }, [onSettled]);
    return null;
}
