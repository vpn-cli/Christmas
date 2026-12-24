# Christmas

A Christmas card for two friends, made as a small web page.

Three chibi figures hold hands and run on a little snowy Earth that turns under their feet. India and Japan are drawn on it from their real outlines, and a small model of the IIT Kharagpur main building stands at Kharagpur. Each of the three has their initial floating over their head. Tapping a figure makes all three jump. An envelope opens a letter over the card, with a drawn sticker of the three on one page and a page to write on.

## How it is made

Vite, React, TypeScript and three.js (through react-three-fiber). The figures, the planet, the buildings and the drawn stickers are all built in code, and the tune, "Jingle Bells", is played in the browser with the Web Audio API. There are no model files and no sound files.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:5180.

## Sticker pictures

Some of the stickers round the card, the clip in one figure's hair and the three initials over the heads are picture files that the card expects in `public/stickers`. Those files are not in this repository. Where an initial's picture is missing, the card shows a letter it builds itself.
