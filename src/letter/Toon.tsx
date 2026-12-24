import type { Look } from "../figure/people";

// The three friends as a drawn sticker, in a few poses that are shown in turn: getting ready,
// then two jumps. Each is drawn from the same looks as the figures on the card.

const INK = "#3b1d17";
const LINE = 3;

type Point = [number, number];
type Face = "ready" | "joy" | "wow";

// How one of them stands in one drawing.
type Stance = {
  // How far off the ground they are, and how high their hips are above their feet.
  lift: number;
  hip: number;
  // How far the head tips, in degrees.
  tilt: number;
  face: Face;
  // Each leg's knee and foot, from the middle of the hips: the left as seen, then the right.
  legs: [[Point, Point], [Point, Point]];
  // Where each hand is in the picture, and which way its elbow hangs from the straight line.
  hands: [Point, Point];
  elbows: [Point, Point];
};

type Drawing = { stances: [Stance, Stance, Stance]; shadow: number; extras: "none" | "hearts" | "stars" };

const GROUND = 352;
const PLACES = [176, 300, 424];
const SHOULDERS: Point[] = [
  [-29, -50],
  [29, -50],
];
const HIPS: Point[] = [
  [-13, 2],
  [13, 2],
];
// How far the middle of the head is above the hips.
const HEAD = 102;

// Where two neighbours' hands meet: between the first and second, and between the second and third.
const meet = (rise: number): [Point, Point] => [
  [238, rise],
  [362, rise],
];

function ready(): Drawing {
  const [a, b] = meet(304);
  const legs: Stance["legs"] = [
    [
      [-31, 13],
      [-19, 27],
    ],
    [
      [31, 13],
      [19, 27],
    ],
  ];
  const stance = (tilt: number, hands: [Point, Point]): Stance => ({
    lift: 0,
    hip: 27,
    tilt,
    face: "ready",
    legs,
    hands,
    elbows: [
      [-5, 3],
      [5, 3],
    ],
  });
  return {
    stances: [stance(-3, [[123, 313], a]), stance(0, [a, b]), stance(3, [b, [477, 313]])],
    shadow: 1,
    extras: "none",
  };
}

function up(): Drawing {
  const [a, b] = meet(180);
  const star: Stance["legs"] = [
    [
      [-25, 16],
      [-36, 30],
    ],
    [
      [25, 16],
      [36, 30],
    ],
  ];
  const kick: Stance["legs"] = [
    [
      [-32, 9],
      [-41, 20],
    ],
    [
      [20, 20],
      [26, 34],
    ],
  ];
  const mirrored: Stance["legs"] = [
    [
      [-20, 20],
      [-26, 34],
    ],
    [
      [32, 9],
      [41, 20],
    ],
  ];
  const stance = (tilt: number, legs: Stance["legs"], hands: [Point, Point], elbows: [Point, Point]): Stance => ({
    lift: 58,
    hip: 36,
    tilt,
    face: "joy",
    legs,
    hands,
    elbows,
  });
  return {
    stances: [
      stance(-8, kick, [[118, 171], a], [
        [-5, 6],
        [0, 7],
      ]),
      stance(0, star, [a, b], [
        [0, 7],
        [0, 7],
      ]),
      stance(8, mirrored, [b, [482, 171]], [
        [0, 7],
        [5, 6],
      ]),
    ],
    shadow: 0.58,
    extras: "hearts",
  };
}

function twist(): Drawing {
  const [a, b] = meet(213);
  const stance = (tilt: number, legs: Stance["legs"], hands: [Point, Point], elbows: [Point, Point]): Stance => ({
    lift: 44,
    hip: 36,
    tilt,
    face: "wow",
    legs,
    hands,
    elbows,
  });
  return {
    stances: [
      stance(
        5,
        [
          [
            [-29, 8],
            [-20, 26],
          ],
          [
            [22, 18],
            [38, 22],
          ],
        ],
        [[134, 178], a],
        [
          [-8, 4],
          [0, 12],
        ]
      ),
      stance(
        -4,
        [
          [
            [-21, 20],
            [-37, 24],
          ],
          [
            [30, 8],
            [22, 27],
          ],
        ],
        [a, b],
        [
          [0, 12],
          [0, 12],
        ]
      ),
      stance(
        -5,
        [
          [
            [-22, 18],
            [-38, 22],
          ],
          [
            [29, 8],
            [20, 26],
          ],
        ],
        [b, [490, 200]],
        [
          [0, 12],
          [4, 8],
        ]
      ),
    ],
    shadow: 0.7,
    extras: "stars",
  };
}

const DRAWINGS = [ready(), up(), twist()];
export const FRAMES = DRAWINGS.length;

const n = (value: number) => Number(value.toFixed(1));
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// A limb: a curve from one joint to the next but one, pulled toward the joint between.
const bow = (a: Point, b: Point, c: Point) => `M${n(a[0])} ${n(a[1])}Q${n(b[0])} ${n(b[1])} ${n(c[0])} ${n(c[1])}`;
// The first part of such a curve, and the rest of it.
function split(a: Point, b: Point, c: Point, t: number) {
  const first = mix(a, b, t);
  const second = mix(b, c, t);
  const at = mix(first, second, t);
  return { start: bow(a, first, at), end: bow(at, second, c), at };
}

// A stretch of such a curve, between two points along it.
function part(a: Point, b: Point, c: Point, from: number, to: number) {
  const point = (t: number) => mix(mix(a, b, t), mix(b, c, t), t);
  return bow(point(from), mix(mix(a, b, from), mix(b, c, from), to), point(to));
}

// A limb with its outline: the same line drawn twice, the wider one in ink underneath.
function Limb({ d, width, color }: { d: string; width: number; color: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + LINE * 2} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
    </>
  );
}

const outline = { stroke: INK, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
