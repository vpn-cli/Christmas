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
