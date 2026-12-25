import type { PostHog } from "posthog-js/dist/module.slim";

// Who comes by, and what they do with the card, counted by PostHog, which also records the visit so
// that it can be watched again (src/recording.ts). Vercel counts the visits too (src/main.tsx). Never sent:
// what the letter says, and anyone's name.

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

// Opening the card once with ?me=1 leaves this browser out of all of it, and ?me=0 puts it back.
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

/** Whether this visit is counted and recorded: on the live address, and not in the host's own browser. */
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

let posthog: PostHog | undefined;
let waiting: (() => void)[] = [];

export function track<Name extends keyof Actions>(
  name: Name,
  ...[about]: Actions[Name] extends undefined ? [] : [Actions[Name]]
) {
  if (!counted) return;
  const timestamp = new Date();
  const send = () => posthog?.capture(name, about, { timestamp });
  if (posthog) send();
  else waiting.push(send);
}

let draw = () => false;
let begin = () => {};
const begun = new Promise<void>((resolve) => (begin = resolve));

/**
 * The recording can begin: the scene has its canvas, or will do without. Before that the recorder would
 * change how the canvas is made, and it is one thing less to load ahead of the scene. `picture` draws
 * the scene there and then, so that a picture can be taken of it, and says whether it did.
 */
export function film(picture?: () => boolean) {
  if (picture) draw = picture;
  begin();
}

async function start() {
  try {
    posthog = (await import("./recording")).open(KEY, HOST, () => draw());
    waiting.forEach((send) => send());
    await begun;
    await import("posthog-js/dist/posthog-recorder");
    posthog.startSessionRecording();
  } catch {
    // Blocked or offline: the card does without it.
  }
  waiting = [];
}

// It is fetched once the browser has a moment, so it does not hold up the wrapping.
if (counted) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(() => void start(), { timeout: 2000 });
  else setTimeout(() => void start(), 1500);
}
