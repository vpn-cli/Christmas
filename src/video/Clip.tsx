import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

// The video the card plays: "Bongo Cat - Christmas Songs", by Beebo. It is theirs. It is played
// from YouTube, in YouTube's own player, and nothing of it is kept in the card.
const VIDEO = "77ao2LBa_eY";
const TITLE = "Bongo Cat - Christmas Songs";
const MAKER = "Beebo";
// The part of it that is "Jingle Bells", in seconds: from when that title comes up on the screen
// to just before the next one does. When the part ends it starts again.
const START = 22;
const END = 53.8;

// As much of YouTube's player as the card uses.
type Player = {
  playVideo(): void;
  pauseVideo(): void;
  unMute(): void;
  seekTo(seconds: number, ahead: boolean): void;
  getCurrentTime(): number;
  destroy(): void;
};
type YouTube = { Player: new (place: HTMLElement, options: unknown) => Player };

declare global {
  interface Window {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;

let code: Promise<YouTube> | null = null;
// Fetches YouTube's player code, the first time it is wanted.
function fetchPlayer() {
  code ??= new Promise<YouTube>((resolve, reject) => {
    const earlier = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      earlier?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      code = null;
      reject(new Error("YouTube's player could not be fetched"));
    };
    document.head.append(script);
  });
  return code;
}

export type ClipHandle = {
  // Whether the video has a place on this screen. Where it has none, it is not shown.
  fits: () => boolean;
  playing: () => boolean;
  play: () => void;
  pause: () => void;
};

// The video, stuck to the card as a picture with a strip of tape, and its maker's name under it.
// The player is fetched once the card is open (`shown`). It starts when `play` is asked for, and
// says when it is playing, when it stops, and when it cannot play at all.
export function Clip({
  ref,
  shown,
  onPlaying,
  onPaused,
  onFailed,
}: {
  ref: Ref<ClipHandle>;
  shown: boolean;
  onPlaying: () => void;
  onPaused: () => void;
  onFailed: () => void;
}) {
  const screen = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  // Whether the video is meant to be playing, which may be asked before the player is there,
  // and whether it is.
  const wanted = useRef(false);
  const playing = useRef(false);
  const told = useRef({ onPlaying, onPaused, onFailed });
  told.current = { onPlaying, onPaused, onFailed };

  useImperativeHandle(ref, () => ({
    fits: () => Boolean(screen.current?.getClientRects().length),
    playing: () => playing.current,
    play: () => {
      wanted.current = true;
      player.current?.unMute();
      player.current?.playVideo();
    },
    pause: () => {
      wanted.current = false;
      player.current?.pauseVideo();
    },
  }));

  useEffect(() => {
    const holder = screen.current;
    if (!shown || !holder || !holder.getClientRects().length) return;
    let gone = false;
    let made: Player | null = null;
    let watch: number | undefined;
    // The player takes the place of this, so the page's own parts are left as they were.
    const place = document.createElement("div");
    holder.append(place);

    const fail = () => {
      if (gone) return;
      wanted.current = false;
      player.current?.pauseVideo();
      told.current.onFailed();
    };

    // YouTube tells the time a few times a second. Between those the clock fills in, so that the
    // part ends where it should and not a moment into the next song.
    let heard = { time: START, at: 0 };
    let settled = 0;
    const loop = () => {
      if (!made) return;
      const now = performance.now();
      if (now < settled) return;
      const time = made.getCurrentTime();
      if (time !== heard.time) heard = { time, at: now };
      if (heard.time + (now - heard.at) / 1000 < END) return;
      made.seekTo(START, true);
      heard = { time: START, at: now };
      settled = now + 600;
    };

    fetchPlayer()
      .then((youtube) => {
        if (gone) return;
        // Asked for at once where it is wanted, which starts it sooner than waiting to be told.
        const asked = wanted.current;
        made = new youtube.Player(place, {
          host: "https://www.youtube-nocookie.com",
          videoId: VIDEO,
          width: "100%",
          height: "100%",
          playerVars: {
            start: Math.floor(START),
            // The first time through, YouTube stops here by itself should the card be too busy to.
            end: Math.ceil(END),
            autoplay: asked ? 1 : 0,
            // The card's sound button stops and starts it, so the player's own bar is left off.
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (gone || !made) return;
              player.current = made;
              if (!wanted.current) {
                // The sound was turned off while the player was on its way.
                if (asked) made.pauseVideo();
                return;
              }
              made.unMute();
              made.playVideo();
            },
            onStateChange: (event: { data: number }) => {
              if (gone || !made) return;
              window.clearInterval(watch);
              playing.current = event.data === PLAYING;
              if (event.data === PLAYING) {
                // Pressing the player's own button is a way of asking, too.
                wanted.current = true;
                watch = window.setInterval(loop, 100);
                told.current.onPlaying();
              } else if (event.data === PAUSED) {
                wanted.current = false;
                told.current.onPaused();
              } else if (event.data === ENDED) {
                made.seekTo(START, true);
                made.playVideo();
              }
            },
            onError: fail,
            onAutoplayBlocked: fail,
          },
        });
      })
      .catch(fail);

    // A window made too small leaves the video no place: then it stops, rather than play unseen.
    const fit = () => {
      if (wanted.current && !holder.getClientRects().length) fail();
    };
    window.addEventListener("resize", fit);

    return () => {
      gone = true;
      window.clearInterval(watch);
      window.removeEventListener("resize", fit);
      player.current = null;
      playing.current = false;
      made?.destroy();
      holder.replaceChildren();
    };
  }, [shown]);

  return (
    <figure className="clip">
      <span className="clip__tape" />
      <div className="clip__screen" ref={screen} />
      <figcaption className="clip__credit">
        <a href={`https://www.youtube.com/watch?v=${VIDEO}`} target="_blank" rel="noopener">
          {TITLE}, by {MAKER}, on YouTube
        </a>
      </figcaption>
    </figure>
  );
}
