// The card's sound: the song in public/audio, played round and round, or the music box where that
// file is missing. Everything on the card that moves in time asks here what the beat is.
import { BEAT, END, FIRST } from "../cats/score";
import * as box from "./jingle";

const SONG = `${import.meta.env.BASE_URL}audio/christmas-songs.mp3`;
// The file is recorded very loud.
const LEVEL = 0.62;

// The song, fetched and unpacked while the cover is still shut, or null if there is none.
let loaded: Promise<AudioBuffer | null> | null = null;
let missing = false;
export function loadMusic() {
  loaded ??= (async () => {
    const audio = box.audio();
    if (!audio) return null;
    const answer = await fetch(SONG);
    if (!answer.ok) return null;
    return await audio.decodeAudioData(await answer.arrayBuffer());
  })()
    .catch(() => null)
    .then((song) => {
      missing = !song;
      return song;
    });
  return loaded;
}

// The song while it plays. `origin` is when it would have begun, on the audio clock, had it played
// without a stop, so that time since then never jumps, not even when the song starts again.
let playing: { source: AudioBufferSourceNode; gain: GainNode; origin: number } | null = null;
let wanted = false;
// How far the song had got when it was last turned off.
let reached = 0;

function play(song: AudioBuffer) {
  const audio = box.audio();
  if (!audio || playing) return;
  const source = audio.createBufferSource();
  source.buffer = song;
  source.loop = true;
  source.loopEnd = Math.min(END, song.duration);
  const gain = audio.createGain();
  const at = audio.currentTime + 0.05;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(LEVEL, at + 0.12);
  source.connect(gain).connect(audio.destination);
  source.start(at, reached % source.loopEnd);
  playing = { source, gain, origin: at - reached };
}

// Browsers only allow sound in answer to a tap or a key. This is called from one when the music is to
// start a little later.
export function allowSound() {
  void box.audio()?.resume();
}

export function startMusic() {
  wanted = true;
  allowSound();
  void loadMusic().then((song) => {
    // It may have been turned off again while the song was on its way.
    if (!wanted) return;
    if (song) play(song);
    else box.startTune();
  });
}

export function stopMusic() {
  wanted = false;
  box.stopTune();
  const audio = box.audio();
  if (!audio || !playing) return;
  const { source, gain, origin } = playing;
  reached = Math.max(0, audio.currentTime - origin);
  gain.gain.cancelScheduledValues(audio.currentTime);
  gain.gain.setValueAtTime(gain.gain.value, audio.currentTime);
  gain.gain.linearRampToValueAtTime(0, audio.currentTime + 0.18);
  source.stop(audio.currentTime + 0.2);
  playing = null;
}

// A picture drawn now is seen about this much later, in seconds.
const SCREEN = 0.022;

// Seconds of the song heard so far, or null while it is off: as it will be when what is being drawn
// is seen. What the clock has reached is heard a moment later too, more so through wireless
// earphones, and it is the hearing that counts.
function heard() {
  const audio = box.audio();
  if (!audio || !playing) return null;
  return audio.currentTime - (audio.outputLatency || 0) + SCREEN - playing.origin;
}

// How far into the song it is, in seconds.
export function songNow() {
  const time = heard();
  return time === null || time < 0 ? null : time % END;
}

// The beat the music is on, counted from its first, or null while it is off.
export function beatNow() {
  const time = heard();
  return time === null ? box.beatNow() : Math.max(0, (time - FIRST) / BEAT);
}

// Seconds from one beat to the next, music or none.
export const beatLength = () => (missing ? box.BEAT : BEAT);

// A few bright notes, for a tap, heard only while the music is on. The song is in A until its last
// part, which is in C, as the music box is.
const IN_A = ["A5", "B5", "C#6", "E6", "F#6", "A6"].map(box.pitch);
const IN_C = ["C6", "D6", "E6", "G6", "A6", "C7"].map(box.pitch);
const TO_C = 56;

function notes() {
  const time = songNow();
  if (time !== null) return time < TO_C ? IN_A : IN_C;
  return box.beatNow() === null ? null : IN_C;
}
export function ting(step: number) {
  const scale = notes();
  if (scale) box.pling(scale[((step % scale.length) + scale.length) % scale.length], 0, 0.12, 0.9);
}
export function flourish() {
  const scale = notes();
  if (scale) [0, 2, 3, 5].forEach((step, index) => box.pling(scale[step], index * 0.07, 0.1, 0.8));
}

// The music rests while the card is out of sight.
document.addEventListener("visibilitychange", () => {
  if (!wanted) return;
  if (document.hidden) void box.audio()?.suspend();
  else void box.audio()?.resume();
});
