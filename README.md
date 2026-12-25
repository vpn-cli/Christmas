# Christmas

A Christmas card for two friends, made as a small web page.

It comes as a present: the screen is wrapped, tied with a ribbon and labelled, and Snoopy brings it along the ribbon while the card loads. "Unwrap to open" sends him off with the bow, and the paper tears.

Three chibi figures hold hands and run on a little snowy Earth that turns under their feet. India and Japan are drawn on it from their real outlines, with a small model of the IIT Kharagpur main building at Kharagpur and one of the Institute of Science Tokyo's main building at Ōokayama. Each of the three has their initial floating over their head. Tapping a figure makes all three jump. A piece of speed mail opens a letter over the card, with a drawn sticker of the three on one page and the letter on the other. Its words are in `src/card.ts`.

## How it is made

Vite, React, TypeScript and three.js (through react-three-fiber). The figures, the planet, the buildings and the drawn stickers are all built in code, and there are no model files. A music box plays "Jingle Bells" with the Web Audio API where the card's own song is missing.

## Who comes by

Visits are counted with Vercel Web Analytics and PostHog, on the live address only. PostHog is also told when the card is unwrapped, a friend is tapped, the letter is opened, or the music is switched on or off (`src/analytics.ts`).

PostHog records the visit as well, so that it can be watched again (`src/recording.ts`):

- **What the letter says, and every name, is masked** before it leaves the browser. In a recording all words are rows of stars, except the greeting, "Unwrap to open", "Open your speed mail" and "Tap anyone to make us jump".
- **The scene is a few small pictures, not a film:** one a second, one every two seconds on a phone, and one every five in a browser that cannot write WebP. There are none while the letter is open, and no more once a slow machine has had to step down.
- **What moves by its inline style stands still:** the bongo cats, and a sticker that is dragged. Following the cats cost more than all the rest of the recording.
- **The recorder is one of the card's own files,** fetched after the scene. In PostHog, "Record user sessions" has to be on in the project's settings.

To leave your own browser out of all of it, open the card once with `?me=1` at the end of its address. The card then says so, with the code that this browser's earlier visits go by on PostHog's dashboard, if it had any. `?me=0` puts it back. Each browser on each device keeps this for itself.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:5180.

## How it stays light

There is no server and no database: the card is a folder of files, so all the work is in loading and drawing them well.

- **The wrapping comes first** (`src/present`). It needs no 3D code. Everything else loads behind it, and how far Snoopy has come along the ribbon is how far that has got.
- **The figures are built off the main thread,** in a Web Worker (`src/figure/build.worker.ts`), with fewer points on a phone than on a computer.
- **The planet's map is a picture,** painted ahead of time. After changing what is on the map (`src/scene/atlas.ts`), run the dev server and open http://localhost:5180/bake.html, which paints it again into `public/world`.
- **Everything is drawn once behind the wrapping,** the scene (`src/scene/prepare.ts`) and the stickers and the letter on the page, so nothing is drawn for the first time while the paper tears.
- **Things that never move against each other are one mesh** (`src/figure/Merged.tsx`), and the far side of the planet is not drawn.
- **It steps down by itself.** Where drawing is slow, the picture gets a little coarser until it is smooth. Behind the open letter it is drawn only a few times a second.
- **Browsers keep what they have.** `vercel.json` lets them keep the built files, whose names change with their contents, for a year, and the pictures and the song for an hour before asking again.

What a chat app shows when the link is shared is in the head of `index.html`, with `public/preview.jpg`, a picture of the wrapping. Some apps cut a square out of its middle, so what matters is inside that square.

## Where it is

The card is at https://ava-greet.vercel.app, as the project "ava" on Vercel.

A push to `main` on GitHub publishes it. `.github/workflows/pipeline.yml` first type-checks and builds what was pushed on a clean machine, which it also does for every pull request. If that passes on `main`, it builds the card with Vercel's tool, publishes it, and asks the live address for an answer. Vercel's own link to GitHub is switched off in `vercel.json`, so nothing goes out that has not passed the check.

The pipeline reads three secrets of the repository on GitHub: `VERCEL_TOKEN`, a token made in the Vercel account's settings, and `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, which are in `.vercel/project.json` once `vercel link` has run. Without the token the publishing is skipped, and the live card stays as it is.

It can still be published from the laptop, with version 47.2.2 or later of Vercel's command line tool:

```sh
vercel build --prod
vercel deploy --prebuilt --prod
```

## The song and the bongo cats

The card plays `public/audio/christmas-songs.mp3`, and three bongo cats play and sing along with it, stroke by stroke, while the figures step on its beat. Both are other people's work:

- The song is "Bongo Cat - Christmas Songs", by Beebo.
- The cat is StrayRogue's drawing, and the bongos were DitzyFlama's idea. The pictures come from [bongo.cat](https://github.com/Externalizable/bongo.cat).

Two Python scripts make what the card needs of them. They use numpy, scipy, Pillow and ffmpeg.

```sh
python tools/cats.py tools/pictures                           # cuts the cats out of bongo.cat's pictures, into public/cats
python tools/score.py public/audio/christmas-songs.mp3        # writes down who plays when, in src/cats/score.ts
```

## Sticker pictures

Some of the stickers round the card, the clip in one figure's hair and the three initials over the heads are picture files in `public/stickers`. Snoopy is by Charles M. Schulz and belongs to Peanuts Worldwide, and Hello Kitty belongs to Sanrio. The built card only takes the files it shows. Where an initial's picture is missing, the card shows a letter it builds itself.
