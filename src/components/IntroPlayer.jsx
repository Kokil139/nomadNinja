import { useEffect, useRef } from 'react';
import { Player } from '@remotion/player';
import IntroComposition, {
    INTRO_DURATION,
    INTRO_FPS,
    REVEAL_FRAME,
} from '@/remotion/IntroComposition';

/**
 * The Remotion player, mounted over the live page.
 *
 * This module is the whole reason `<Preloader>` code-splits: `@remotion/player`
 * plus the Remotion runtime is about 95kB gzipped, which is most of the size
 * of the site's own bundle again. Putting that in front of first paint to
 * *cover* first paint would be self-defeating, so the shell paints the
 * storyboard's opening beat — the mark on bare paper — with no extra
 * JavaScript at all, and this arrives during it.
 *
 * The composition is transparent wherever the paper has been cut away, so what
 * shows through the tear is the real Hero underneath and not a picture of it.
 * That is the requirement the whole finale hangs on, and it is why the reveal
 * cannot be a video: a video has no hole in it.
 */
export default function IntroPlayer({ width, height, onReveal, onFinished, speed = 1 }) {
    const ref = useRef(null);
    /* Both callbacks fire exactly once. `frameupdate` can repeat a frame — a
       seek, a dropped frame re-delivered — and the Hero's entrance must not be
       retriggered halfway through itself. */
    const revealed = useRef(false);
    const ended = useRef(false);

    useEffect(() => {
        const player = ref.current;
        if (!player) return undefined;

        const onFrame = (e) => {
            if (!revealed.current && e.detail.frame >= REVEAL_FRAME) {
                revealed.current = true;
                onReveal?.();
            }
        };
        const onEnded = () => {
            if (ended.current) return;
            ended.current = true;
            /* The tear may never have been reached if the run was cut short. */
            if (!revealed.current) {
                revealed.current = true;
                onReveal?.();
            }
            onFinished?.();
        };

        player.addEventListener('frameupdate', onFrame);
        player.addEventListener('ended', onEnded);
        return () => {
            player.removeEventListener('frameupdate', onFrame);
            player.removeEventListener('ended', onEnded);
        };
    }, [onReveal, onFinished]);

    useEffect(() => {
        ref.current?.setPlaybackRate?.(speed);
    }, [speed]);

    return (
        <Player
            ref={ref}
            component={IntroComposition}
            inputProps={{ width, height }}
            durationInFrames={INTRO_DURATION}
            fps={INTRO_FPS}
            compositionWidth={Math.max(1, Math.round(width))}
            compositionHeight={Math.max(1, Math.round(height))}
            autoPlay
            /* The composition is silent, but an unmuted autoplaying Player is
               refused by the browser's autoplay policy, so Remotion mutes it
               itself and warns every time.

               The prop is `initiallyMuted`. Remotion's own warning tells you
               to "set the `muted` prop", which is not a prop the Player has —
               passing it does nothing and the warning keeps firing. Checked
               against @remotion/player/dist/cjs/Player.d.ts. */
            initiallyMuted
            loop={false}
            controls={false}
            clickToPlay={false}
            doubleClickToFullscreen={false}
            spaceKeyToPlayOrPause={false}
            /* Remotion is free for individuals and for companies of three
               people or fewer; anything larger needs a company licence. See
               the note in CLAUDE.md. */
            acknowledgeRemotionLicense
            /* The composition is silent, so there is no reason to build the
               Player's pool of shared <audio> elements.

               It does NOT silence Chrome's "AudioContext was not allowed to
               start" notice — that comes from Remotion's own media setup and
               is emitted before any user gesture on every page that mounts a
               Player. It is a warning, not an error, and nothing here can
               reach it; it is called out so the next person does not spend an
               afternoon on it. */
            numberOfSharedAudioTags={0}
            style={{ width: '100%', height: '100%', background: 'transparent' }}
        />
    );
}
