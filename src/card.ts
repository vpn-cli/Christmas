import { ARNANA, NPC, VIPIN, type Look } from "./figure/people";

// Who the card is from, who it is for, and what it says to each of them.
export type Person = {
  id: string;
  name: string;
  // Shown when their figure is tapped. Leave empty for none.
  note: string;
  // The letter that floats over their head, and its colour.
  initial: { letter: "A" | "V"; color: string };
  look: Look;
};

export const HOST: Person = {
  id: "vipin",
  name: "Vipin",
  note: "",
  initial: { letter: "V", color: "#2f9a66" },
  look: VIPIN,
};

export const FRIENDS: [Person, Person] = [
  { id: "arnana", name: "Arnana", note: "", initial: { letter: "A", color: "#f58bb2" }, look: ARNANA },
  { id: "npc", name: "NPC", note: "", initial: { letter: "A", color: "#f4a938" }, look: NPC },
];

// The letter inside the card. It can be written on the card itself, which keeps what is written in
// this browser; text put here is what the letter starts with.
export const LETTER = {
  greeting: `Dear ${FRIENDS[0].name} & ${FRIENDS[1].name},`,
  body: "",
  from: HOST.name,
};
