import { Composition } from 'remotion';
import IntroComposition, { INTRO_DURATION, INTRO_FPS } from './IntroComposition';
import './studio.css';

/**
 * Registration for the Remotion CLI.
 *
 * The site never loads this file — it mounts `<IntroComposition>` through
 * `<Player>` at the viewport's own size. This exists so the same component
 * can be opened in Remotion Studio and scrubbed frame by frame, or rendered
 * to a file for review:
 *
 *   npx remotion studio src/remotion/index.js
 *   npx remotion render src/remotion/index.js NomadNinjaIntro out/intro.mp4
 *
 * Being able to step the strike one frame at a time is most of the reason the
 * sequence is built in Remotion rather than in hand-rolled keyframes.
 */
export function RemotionRoot() {
    return (
        <Composition
            id="NomadNinjaIntro"
            component={IntroComposition}
            durationInFrames={INTRO_DURATION}
            fps={INTRO_FPS}
            width={1920}
            height={1080}
            defaultProps={{ width: 1920, height: 1080 }}
        />
    );
}
