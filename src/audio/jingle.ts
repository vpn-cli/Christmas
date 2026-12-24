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
