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
  const url = new URL(window.location.href);
  const me = url.searchParams.get("me");
  const asked = me === "1" ? "out" : me === "0" ? "in" : null;
  if (me !== null) {
    url.searchParams.delete("me");
    window.history.replaceState(window.history.state, "", url);
  }
  try {
    if (asked === "out") localStorage.setItem(ME, "1");
    if (asked === "in") localStorage.removeItem(ME);
    return { asked, mine: localStorage.getItem(ME) === "1" };
  } catch {
    // A browser that keeps nothing is left out of this visit only.
    return { asked, mine: asked === "out" };
  }
}

const local = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
const { asked, mine } = import.meta.env.PROD && !local ? readMine() : { asked: null, mine: true };

/** Whether this visit is counted: on the live address, and not in the host's own browser. */
export const counted = !mine;

/** Whether this visit is the one that leaves the browser "out" or puts it back "in". */
export const marked = asked;

/**
 * The code this browser's visits go by, as PostHog and its dashboard show it, if it has been counted
 * before. PostHog makes it out of the number of the project and the id that it keeps in the browser.
 */
export async function visitor() {
  try {
    const { distinct_id: id } = JSON.parse(localStorage.getItem(`ph_${KEY}_posthog`) ?? "{}");
    if (!id) return null;
    const space = "932979b465c3442484670b66ec27bc22".match(/../g)!.map((pair) => parseInt(pair, 16));
    const named = new Uint8Array([...space, ...new TextEncoder().encode(`843953:${id}`)]);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-1", named));
    return [...hash.slice(0, 4)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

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
