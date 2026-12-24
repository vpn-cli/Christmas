# Christmas

A Christmas card for two friends, made as a small web page.

Three chibi figures hold hands and run on a little snowy Earth that turns under their feet. India and Japan are drawn on it from their real outlines, and a small model of the IIT Kharagpur main building stands at Kharagpur. Each of the three has their initial floating over their head. Tapping a figure makes all three jump. An envelope opens a letter over the card, with a drawn sticker of the three on one page and a page to write on.

## How it is made

Vite, React, TypeScript and three.js (through react-three-fiber). The figures, the planet, the buildings and the drawn stickers are all built in code, and there are no model files. A music box plays "Jingle Bells" with the Web Audio API where the card's own song is missing.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:5180.

## The song and the bongo cats

The card plays `public/audio/christmas-songs.mp3`, and three bongo cats play along with it, stroke by stroke, while the figures step on its beat. Neither the song nor the cats' pictures are in this repository, as they are other people's work:

- The song is "Bongo Cat - Christmas Songs", by Beebo.
- The cat is StrayRogue's drawing, and the bongos were DitzyFlama's idea. The pictures come from [bongo.cat](https://github.com/Externalizable/bongo.cat).

Two Python scripts make what the card needs of them. They use numpy, scipy, Pillow and ffmpeg.

```sh
python tools/cats.py tools/pictures                           # cuts the cats out of bongo.cat's pictures, into public/cats
python tools/score.py public/audio/christmas-songs.mp3        # writes down who plays when, in src/cats/score.ts
```

## Sticker pictures

Some of the stickers round the card, the clip in one figure's hair and the three initials over the heads are picture files that the card expects in `public/stickers`. Those files are not in this repository. Where an initial's picture is missing, the card shows a letter it builds itself.
