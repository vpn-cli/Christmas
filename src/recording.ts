import { SessionReplayExtensions } from "posthog-js/dist/extension-bundles";
import posthog from "posthog-js/dist/module.slim";

// PostHog, and what it is let see. It is a file of its own so that a browser that is not counted never
// fetches it.

// In a recording every word is a row of stars, except in these lines, which are the same for everyone.
const PLAIN = ".wish h1, .hint, .cover__open, .envelope__open";
// What is written in the page's own tags: descriptions, for screen readers and for chat apps.
const WRITTEN = ["aria-label", "alt", "title", "content"];

// The changes that are followed, by attribute. Those of `style` are not among them: the cats rock by theirs
// at every frame, and following that would cost more than all the rest. So in a recording the cats sit
// still, and a sticker that is dragged stays where it was.
const FOLLOWED = `class d transform x y cx cy r rx ry fill stroke stroke-width stroke-linecap
  stroke-linejoin stroke-dasharray opacity points viewBox src hidden`.split(/\s+/);

// How many pictures of the scene are taken in a second. Each is one more drawing of it, so a phone takes
// fewer. A browser that cannot write WebP, as in Safari, sends pictures many times as large, and takes
// the fewest.
const webp = document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
const phone = Math.min(window.innerWidth, window.innerHeight) < 560;
const RATE = !webp ? 0.2 : phone ? 0.5 : 1;

const stars = (text: string) => text.replace(/\S/g, "*");

export function open(key: string, host: string, draw: () => boolean) {
  posthog.init(key, {
    api_host: host,
    ui_host: "https://us.posthog.com",
    person_profiles: "always",
    persistence: "localStorage",
    respect_dnt: true,
    capture_pageview: true,
    capture_pageleave: true,

    // The recorder is part of the card's own files, and src/analytics.ts starts it once it is there.
    extensionClasses: SessionReplayExtensions,
    disable_session_recording: true,
    disable_external_dependency_loading: true,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: "*",
      maskTextFn: (text, element) => (element?.closest(PLAIN) ? text : stars(text)),
      maskAttributeFn: (name, value) => (WRITTEN.includes(name) ? stars(value) : value),
      attributeFilter: FOLLOWED,
      recordHeaders: false,
      recordBody: false,
      // The scene is a canvas, which is recorded as small pictures of it.
      captureCanvas: { recordCanvas: true, canvasFps: RATE, canvasQuality: "0.3" },
      canvasCapture: {
        resolutionScale: 0.5,
        // Asked right before each picture for what to black out in it, which is nothing. The graphics card
        // no longer has what it last showed, so the scene is drawn again here. No drawing, no picture.
        maskRegionsFn: () => (draw() ? [] : null),
      },
    },
    enable_recording_console_log: false,

    // Everything else that would look at the page stays off, whatever the project's settings say.
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_surveys: true,
  });
  return posthog;
}
