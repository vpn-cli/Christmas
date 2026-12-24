// "Jingle Bells" (James Lord Pierpont, 1857, long in the public domain), played on a music box
// with sleigh bells. Everything is made in the browser: there is no sound file.

// Seconds to a beat.
export const BEAT = 0.3;
const BAR = 4;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// The pitch of a note such as "E5", in hertz.
function pitch(name: string) {
  const octave = Number(name.slice(-1));
  const semitone = SEMITONES[name[0]] + (name[1] === "#" ? 1 : 0);
  return 440 * Math.pow(2, (semitone - 9) / 12 + (octave - 4));
}

// A tune, one bar to a line: notes and their lengths in beats. "-" is a rest.
type Bar = [note: string, beats: number][];

const REFRAIN_START: Bar[] = [
  [["E5", 1], ["E5", 1], ["E5", 2]],
  [["E5", 1], ["E5", 1], ["E5", 2]],
  [["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", 0.5]],
  [["E5", 3], ["-", 1]],
  [["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", 0.5]],
  [["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5]],
];
const REFRAIN: Bar[] = [
  ...REFRAIN_START,
  [["E5", 1], ["D5", 1], ["D5", 1], ["E5", 1]],
  [["D5", 2], ["G5", 2]],
  ...REFRAIN_START,
  [["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1]],
  [["C5", 3], ["-", 1]],
];
const VERSE: Bar[] = [
  [["G4", 1], ["E5", 1], ["D5", 1], ["C5", 1]],
  [["G4", 3], ["G4", 0.5], ["G4", 0.5]],
  [["G4", 1], ["E5", 1], ["D5", 1], ["C5", 1]],
  [["A4", 3], ["-", 1]],
  [["A4", 1], ["F5", 1], ["E5", 1], ["D5", 1]],
  [["B4", 3], ["-", 1]],
  [["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1]],
  [["E5", 3], ["-", 1]],
  [["G4", 1], ["E5", 1], ["D5", 1], ["C5", 1]],
  [["G4", 3], ["-", 1]],
  [["G4", 1], ["E5", 1], ["D5", 1], ["C5", 1]],
  [["A4", 3], ["A4", 1]],
  [["A4", 1], ["F5", 1], ["E5", 1], ["D5", 1]],
  [["G5", 1], ["G5", 1], ["G5", 1], ["G5", 1]],
  [["A5", 1], ["G5", 1], ["F5", 1], ["D5", 1]],
  [["C5", 2], ["G5", 2]],
];
// The chord under each bar.
const REFRAIN_CHORDS = "C C C C F C D G C C C C F C G C".split(" ");
const VERSE_CHORDS = "C C C F F G G C C C C F F C G C".split(" ");

const CHORDS: Record<string, { bass: [string, string]; notes: string[] }> = {
  C: { bass: ["C3", "G2"], notes: ["E4", "G4", "C5"] },
  F: { bass: ["F2", "C3"], notes: ["F4", "A4", "C5"] },
  G: { bass: ["G2", "D3"], notes: ["D4", "G4", "B4"] },
  D: { bass: ["D3", "A2"], notes: ["D4", "F#4", "A4"] },
};

type Sound = { beat: number; play: (at: number) => void };

let context: AudioContext | null = null;
let output: GainNode | null = null;
let noise: AudioBuffer | null = null;

// A struck bar of a music box: a clear note with a bright ring that dies away quickly.
function chime(frequency: number, at: number, level: number, ring = 1.3) {
  if (!context || !output) return;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0005, at + ring);
  gain.connect(output);
  for (const [multiple, share, life] of [
    [1, 1, 1],
    [2, 0.32, 0.6],
    [4.02, 0.14, 0.25],
  ]) {
    const tone = context.createOscillator();
    tone.type = "sine";
    tone.frequency.value = frequency * multiple;
    const part = context.createGain();
    part.gain.setValueAtTime(share, at);
    part.gain.exponentialRampToValueAtTime(0.0005, at + ring * life);
    tone.connect(part).connect(gain);
    tone.start(at);
    tone.stop(at + ring + 0.05);
  }
}

// A soft low note, for the bass and the chords.
function hum(frequency: number, at: number, level: number, length: number) {
  if (!context || !output) return;
  const tone = context.createOscillator();
  tone.type = "triangle";
  tone.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
  tone.connect(gain).connect(output);
  tone.start(at);
  tone.stop(at + length + 0.05);
}

// One shake of the sleigh bells: a bright hiss with a few small bells ringing in it.
function sleigh(at: number, level: number) {
  if (!context || !output || !noise) return;
  const hiss = context.createBufferSource();
  hiss.buffer = noise;
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 7600;
  band.Q.value = 1.4;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.14);
  hiss.connect(band).connect(gain).connect(output);
  hiss.start(at, Math.random() * 0.5, 0.2);
  for (const frequency of [4180, 5320, 6650]) {
    const bell = context.createOscillator();
    bell.type = "sine";
    bell.frequency.value = frequency * (1 + (Math.random() - 0.5) * 0.02);
    const ring = context.createGain();
    ring.gain.setValueAtTime(level * 0.16, at);
    ring.gain.exponentialRampToValueAtTime(0.0005, at + 0.16);
    bell.connect(ring).connect(output);
    bell.start(at);
    bell.stop(at + 0.2);
  }
}

// Everything that sounds in one pass through the tune: refrain, verse, then round again.
function arrange() {
  const sounds: Sound[] = [];
  let bar = 0;
  const add = (bars: Bar[], chords: string[]) => {
    bars.forEach((notes, index) => {
      const start = (bar + index) * BAR;
      let beat = start;
      for (const [note, beats] of notes) {
        if (note !== "-") {
          const frequency = pitch(note);
          const ring = Math.max(0.9, beats * BEAT + 0.7);
          sounds.push({
            beat,
            play: (at) => {
              chime(frequency, at, 0.2, ring);
              // The same note an octave up, quietly, for sparkle.
              chime(frequency * 2, at, 0.045, ring * 0.7);
            },
          });
        }
        beat += beats;
      }
      const chord = CHORDS[chords[index]];
      sounds.push({ beat: start, play: (at) => hum(pitch(chord.bass[0]), at, 0.2, 0.5) });
      sounds.push({ beat: start + 2, play: (at) => hum(pitch(chord.bass[1]), at, 0.16, 0.45) });
      for (const offbeat of [1, 3]) {
        sounds.push({
          beat: start + offbeat,
          play: (at) => chord.notes.forEach((note) => hum(pitch(note), at, 0.035, 0.22)),
        });
      }
      for (let shake = 0; shake < BAR; shake++) {
        sounds.push({ beat: start + shake, play: (at) => sleigh(at, shake % 2 ? 0.05 : 0.075) });
      }
    });
    bar += bars.length;
  };
  add(REFRAIN, REFRAIN_CHORDS);
  add(VERSE, VERSE_CHORDS);
  sounds.sort((a, b) => a.beat - b.beat);
  return { sounds, beats: bar * BAR };
}

let tune: ReturnType<typeof arrange> | null = null;
let timer: number | undefined;
// When the tune's first beat fell, on the audio clock, and what is queued next.
let origin = 0;
let next = 0;
let round = 0;
let playing = false;

function queue() {
  if (!context || !tune) return;
  // Queue a little ahead of the clock, so the timing stays steady while the page is busy.
  const until = context.currentTime + 0.3;
  for (;;) {
    const sound = tune.sounds[next];
    const at = origin + (round * tune.beats + sound.beat) * BEAT;
    if (at > until) break;
    if (at >= context.currentTime - 0.05) sound.play(Math.max(at, context.currentTime));
    next++;
    if (next >= tune.sounds.length) {
      next = 0;
      round++;
    }
  }
}

function ready() {
  if (context) return context;
  const Audio = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio) return null;
  context = new Audio();
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 6;
  output = context.createGain();
  output.gain.value = 0;
  output.connect(limiter).connect(context.destination);

  noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return context;
}

// Makes the sound ready in answer to a tap, so that the tune may start a little later without one.
export function wakeTune() {
  void ready()?.resume();
}

// Starts the tune from the top. Browsers only allow this in answer to a tap or a key.
export function startTune() {
  const audio = ready();
  if (!audio || !output || playing) return;
  void audio.resume();
  tune ??= arrange();
  playing = true;
  origin = audio.currentTime + 0.12;
  next = 0;
  round = 0;
  output.gain.cancelScheduledValues(audio.currentTime);
  output.gain.setValueAtTime(output.gain.value, audio.currentTime);
  output.gain.linearRampToValueAtTime(0.9, audio.currentTime + 0.25);
  queue();
  timer = window.setInterval(queue, 50);
}

export function stopTune() {
  if (!context || !output || !playing) return;
  playing = false;
  window.clearInterval(timer);
  output.gain.cancelScheduledValues(context.currentTime);
  output.gain.setValueAtTime(output.gain.value, context.currentTime);
  output.gain.linearRampToValueAtTime(0, context.currentTime + 0.18);
}

// The beat the tune is on, for the figures to move to, or null while it is off.
export function beatNow() {
  if (!context || !playing) return null;
  return Math.max(0, (context.currentTime - origin) / BEAT);
}

// A few bright notes, for a tap. Heard only while the tune is on.
const SCALE = ["C6", "D6", "E6", "G6", "A6", "C7"].map(pitch);
export function ting(step: number) {
  if (!context || !playing) return;
  chime(SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length], context.currentTime, 0.12, 0.9);
}
export function flourish() {
  if (!context || !playing) return;
  const at = context.currentTime;
  [0, 2, 3, 5].forEach((step, index) => chime(SCALE[step], at + index * 0.07, 0.1, 0.8));
}

// The tune rests while the card is out of sight.
document.addEventListener("visibilitychange", () => {
  if (!context || !playing) return;
  if (document.hidden) void context.suspend();
  else void context.resume();
});
