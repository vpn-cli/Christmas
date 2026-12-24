import { useEffect, useRef, useState } from "react";
import { ting } from "../audio/jingle";
import { ART, type StickerId } from "./art";

// Where a sticker is stuck: its middle, as a share of the card, its width as a share of the card's
// width, and its tilt. A sticker is either one of the card's own drawings (`art`) or one of the
// sticker pictures in public/stickers (`file`), which are shown just as they are.
type Spot = { x: number; y: number; size: number; tilt: number } & ({ art: StickerId } | { file: string; label: string });

// A phone held upright has room for a few, in the corners and beside the scene.
const UPRIGHT: Spot[] = [
  { art: "star", x: 12, y: 9, size: 15, tilt: -14 },
  { file: "snoopy-v1/r2c3.png", label: "Snoopy in a bobble hat", x: 86, y: 13.5, size: 19, tilt: 10 },
  { art: "holly", x: 8, y: 33, size: 13, tilt: -20 },
  { file: "snoopy-winter/happy-dance.webp", label: "Snoopy dancing", x: 90, y: 36, size: 19, tilt: 12 },
  { file: "snoopy-winter/snowman.webp", label: "Snoopy snowman", x: 11, y: 95, size: 20, tilt: -8 },
  { file: "snoopy-winter/skating.webp", label: "Snoopy skating", x: 89, y: 95, size: 21, tilt: 8 },
];

// On a wide screen the greeting is on the left, so they gather above and below it, and down the right.
const WIDE: Spot[] = [
  { file: "snoopy-winter/blue-puffer.webp", label: "Snoopy in a blue coat", x: 5.5, y: 16, size: 6, tilt: -10 },
  { art: "star", x: 13, y: 10.5, size: 3.5, tilt: 12 },
  { file: "snoopy-v1/r2c3.png", label: "Snoopy in a bobble hat", x: 20.5, y: 16.5, size: 5.6, tilt: 8 },
  { art: "holly", x: 28.5, y: 11.5, size: 3.4, tilt: -14 },
  { file: "hello-kitty/hello-kitty-peeking.webp", label: "Hello Kitty peeking", x: 35.5, y: 18.5, size: 5.2, tilt: 6 },
  { file: "snoopy-winter/happy-dance.webp", label: "Snoopy dancing", x: 43, y: 15, size: 5, tilt: -8 },

  { file: "snoopy-winter/snowman.webp", label: "Snoopy snowman", x: 5.5, y: 86, size: 6, tilt: -8 },
  { art: "cane", x: 13, y: 81.5, size: 3.8, tilt: 14 },
  { file: "snoopy-winter/skating.webp", label: "Snoopy skating", x: 20.5, y: 87.5, size: 6.2, tilt: 6 },
  { file: "snoopy-v2/hug-bow.webp", label: "Snoopy hugging Woodstock", x: 29, y: 83.5, size: 5, tilt: -10 },
  { art: "bauble", x: 35.5, y: 90.5, size: 3.3, tilt: 10 },

  { art: "bell", x: 86, y: 13, size: 3.4, tilt: -12 },
  { file: "snoopy-winter/pompoms.webp", label: "Snoopy with pompoms", x: 93.5, y: 22, size: 6, tilt: 8 },
  { file: "snoopy-winter/pink-puffer-woodstock.webp", label: "Snoopy and Woodstock in a pink coat", x: 94.5, y: 43, size: 6, tilt: -6 },
  { file: "snoopy-v1/r2c1.png", label: "Snoopy hugging a star", x: 94, y: 63.5, size: 5.4, tilt: 10 },
  { file: "snoopy-winter/pink-puffer-heart.webp", label: "Snoopy in a pink coat", x: 94, y: 84.5, size: 6, tilt: -8 },
  { file: "hello-kitty.png", label: "Hello Kitty", x: 86.5, y: 33, size: 4.4, tilt: 8 },
];
