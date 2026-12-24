import { ARNANA, NPC, VIPIN, type Look } from "./figure/people";

// Who the card is from, who it is for, and what it says to each of them.
export type Person = {
  id: string;
  name: string;
  // Shown when their figure is tapped. Leave empty for none.
  note: string;
  // What floats over their head: a picture of their letter, from the sticker pictures, and the
  // letter and colour the card makes of its own where that picture is not there.
  initial: { letter: "A" | "V"; color: string; picture?: string };
  look: Look;
};

export const HOST: Person = {
  id: "vipin",
  name: "Vipin",
  note: "",
  initial: { letter: "V", color: "#2f9a66", picture: "/stickers/letters/v-heart.png" },
  look: VIPIN,
};

export const FRIENDS: [Person, Person] = [
  {
    id: "arnana",
    name: "Arnana",
    note: "",
    initial: { letter: "A", color: "#f58bb2", picture: "/stickers/letters/a-rain.png" },
    look: ARNANA,
  },
  {
    id: "npc",
    name: "NPC",
    note: "",
    initial: { letter: "A", color: "#f4a938", picture: "/stickers/letters/a-space.png" },
    look: NPC,
  },
];

// The letter inside the card. It can be written on the card itself, which keeps what is written in
// this browser; text put here is what the letter starts with.
export const LETTER = {
  greeting: `Dear ${FRIENDS[0].name} & ${FRIENDS[1].name},`,
  body: "",
  from: HOST.name,
};
