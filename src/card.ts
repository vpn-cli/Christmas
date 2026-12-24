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

// The letter inside the card. Each line of the body is a paragraph. The marks are words in it that
// are picked out: under a marker, said louder, or with each letter in its friend's colour.
export const LETTER = {
  greeting: "Dear",
  body: `Both may not be my source of protein. But serotonin? Absolutely.
Innate urge to get jacked enough to protect both and carry the whole world on my shoulders for them. Anon, ofc. Till that fair day, carrying each on each side and giving a tour? Parfait.
Them waddling around with me around the globe like it was already conquered. Precisely, that's what AVA is for. AVA v/s the world.
Merry Christmas to my jalapeños. The world can keep its sweets. I'd still pick them. Got a sour tongue for sweets anyways, which they might know already!`,
  marks: [
    { words: "serotonin? Absolutely.", as: "marker" },
    { words: "AVA", as: "letters" },
    { words: "Merry Christmas to my jalapeños.", as: "loud" },
  ] as { words: string; as: "marker" | "loud" | "letters" }[],
  from: HOST.name,
};
