import type posthogSlim from "posthog-js/dist/module.slim";

// Who comes by, and what they do with the card, counted by PostHog. Vercel counts the visits too
// (src/main.tsx). Only the visit and the actions named here are sent: never what is written on the
// card or in the letter, and nothing is recorded from the screen.

// The project's public key. It can only send events in, not read them.
const KEY = "phc_yXqUK6W5AGziHTzZ8FfNKCHL5tmJ5dTuKMAbba7KVbw7";
// vercel.json passes this path on to PostHog.
const HOST = "/ingest";

export type Actions = {
  card_unwrapped: undefined;
  letter_opened: undefined;
  // Which of the three it was, in the order of FRIENDS in src/card.ts, and not by name.
  friend_tapped: { who: "host" | "friend_1" | "friend_2" };
  music_toggled: { on: boolean };
};

// Opening the card once with ?me=1 leaves this browser out of the counting, and ?me=0 puts it back.
const ME = "merry-christmas-me";

function readMine() {
  try {
    const url = new URL(window.location.href);
    const me = url.searchParams.get("me");
    if (me === "1") localStorage.setItem(ME, "1");
    if (me === "0") localStorage.removeItem(ME);
    if (me !== null) {
      url.searchParams.delete("me");
      window.history.replaceState(window.history.state, "", url);
    }
    return localStorage.getItem(ME) === "1";
  } catch {
    return false;
  }
}

const local = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

/** Whether this visit is counted: on the live address, and not in the host's own browser. */
export const counted = import.meta.env.PROD && !local && !readMine();

let posthog: typeof posthogSlim | undefined;
let waiting: (() => void)[] = [];

export function track<Name extends keyof Actions>(
  name: Name,
  ...[about]: Actions[Name] extends undefined ? [] : [Actions[Name]]
) {
  if (!counted || !KEY) return;
  const timestamp = new Date();
  const send = () => posthog?.capture(name, about, { timestamp });
  if (posthog) send();
  else waiting.push(send);
}

async function start() {
  try {
    const library = (await import("posthog-js/dist/module.slim")).default;
    library.init(KEY, {
      api_host: HOST,
      ui_host: "https://us.posthog.com",
      person_profiles: "always",
      persistence: "localStorage",
      respect_dnt: true,
      capture_pageview: true,
      capture_pageleave: true,
      // Everything that would look at the page itself stays off, whatever the project's settings say.
      advanced_disable_flags: true,
      autocapture: false,
      rageclick: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_exceptions: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
    });
    posthog = library;
    waiting.forEach((send) => send());
  } catch {
    // Blocked or offline: the card does without it.
  }
  waiting = [];
}

// It is fetched once the browser has a moment, so it does not hold up the wrapping.
if (counted && KEY) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(() => void start(), { timeout: 2000 });
  else setTimeout(() => void start(), 1500);
}
