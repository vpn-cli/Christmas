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

function Legs({ look, stance }: { look: Look; stance: Stance }) {
  const { bottoms } = look;
  const shorts = bottoms.kind === "shorts";
  const skirt = bottoms.kind === "skirt";
  return (
    <>
      {stance.legs.map(([knee, foot], index) => {
        const leg = split(HIPS[index], knee, foot, 0.44);
        const whole = bow(HIPS[index], knee, foot);
        // The shoe points the way the shin does.
        const lean = (Math.atan2(foot[1] - knee[1], foot[0] - knee[0]) * 180) / Math.PI - 90;
        const shoe = (
          <g transform={`translate(${n(foot[0])} ${n(foot[1])}) rotate(${n(lean * 0.6)})`}>
            <ellipse cx={index ? 3 : -3} cy={3} rx={12.5} ry={8} fill={look.shoes.upper} {...outline} />
            <path d={`M${index ? -6 : -12} 7h18`} stroke={INK} strokeWidth={2} strokeLinecap="round" opacity={0.35} />
          </g>
        );
        // Oversized jeans are wide all the way down, and sit on top of the shoes. The wash is
        // paler down the front, and the cloth folds above the hem.
        if (bottoms.baggy) {
          return (
            <g key={index}>
              {shoe}
              <Limb d={split(HIPS[index], knee, foot, 0.86).start} width={25} color={bottoms.color} />
              <path
                d={part(HIPS[index], knee, foot, 0.2, 0.62)}
                fill="none"
                stroke="#fff"
                strokeWidth={8}
                strokeLinecap="round"
                opacity={0.26}
              />
              <path
                d={part(HIPS[index], knee, foot, 0.74, 0.76)}
                fill="none"
                stroke={INK}
                strokeWidth={15}
                strokeDasharray="1.6 400"
                opacity={0.3}
              />
            </g>
          );
        }
        return (
          <g key={index}>
            <Limb d={whole} width={14} color={shorts || skirt ? look.skin : bottoms.color} />
            {shorts && <Limb d={leg.start} width={17} color={bottoms.color} />}
            {/* Stockings to above the knee, banded at the top */}
            {skirt && bottoms.stockings && (
              <>
                <path d={part(HIPS[index], knee, foot, 0.58, 1)} fill="none" stroke={bottoms.stockings.color} strokeWidth={14} strokeLinecap="round" />
                <path
                  d={part(HIPS[index], knee, foot, 0.56, 1)}
                  fill="none"
                  stroke={bottoms.stockings.band}
                  strokeWidth={14}
                  strokeDasharray="3.2 400"
                />
              </>
            )}
            {shoe}
          </g>
        );
      })}
      {skirt ? (
        // A short pleated skirt, flaring out from under the jumper.
        <>
          <path
            d="M-24-6L-38 9Q-28 16-18.5 11.5Q-9.5 17 0 12.5Q9.5 17 18.5 11.5Q28 16 38 9L24-6Z"
            fill={bottoms.color}
            {...outline}
          />
          {bottoms.stripe && (
            <path
              d="M-34.6 5.2Q-27 11.2-18.5 7.2Q-9.5 12.4 0 8.2Q9.5 12.4 18.5 7.2Q27 11.2 34.6 5.2"
              fill="none"
              stroke={bottoms.stripe}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          )}
          <path d="M-11-3L-18.5 11M0-3V12M11-3L18.5 11" stroke={INK} strokeWidth={1.6} strokeLinecap="round" opacity={0.28} />
        </>
      ) : bottoms.baggy ? (
        <rect x={-31} y={-4} width={62} height={18} rx={7} fill={bottoms.color} {...outline} />
      ) : (
        <rect x={-25} y={-4} width={50} height={15} rx={7} fill={bottoms.color} {...outline} />
      )}
    </>
  );
}

// What is knitted into the band across the jumper.
function Knitted({ look }: { look: Look }) {
  const color = look.jumper.figure;
  return (
    <>
      {[-17, 0, 17].map((x) => {
        if (look.jumper.motif === "heart") {
          return (
            <path
              key={x}
              transform={`translate(${x} -30)`}
              d="M0 5.5C-7-1-5-6.5-1.6-6.5-0.6-6.5 0-5.6 0-4.6 0-5.6 0.6-6.5 1.6-6.5 5-6.5 7-1 0 5.5Z"
              fill={color}
            />
          );
        }
        if (look.jumper.motif === "flake") {
          return (
            <path
              key={x}
              transform={`translate(${x} -30)`}
              d="M0-6.5V6.5M-5.6-3.3 5.6 3.3M-5.6 3.3 5.6-3.3"
              stroke={color}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
          );
        }
        return <path key={x} transform={`translate(${x} -30)`} d="M0-7 5-1H2.6L6 4.6H1.4V7.4H-1.4V4.6H-6L-2.6-1H-5Z" fill={color} />;
      })}
    </>
  );
}

// The lines drawn on dark leather, which the ink would not show on.
const SEAM = "#857a77";

function Body({ look }: { look: Look }) {
  const { jumper, scarf, jacket } = look;
  // A T-shirt has no pattern, band or ribbing: only the line of its neck.
  const plain = jumper.motif === "plain";
  return (
    <>
      {/* A short jumper is drawn to the waist: the same one, less tall from the neck down. */}
      <g transform={jumper.short ? "translate(0 -60) scale(1 0.88) translate(0 60)" : undefined}>
      <path
        d="M-14-60Q-30-58-31-44L-33-4Q-33 4-25 4H25Q33 4 33-4L31-44Q30-58 14-60Q0-54-14-60Z"
        fill={jumper.base}
        {...outline}
      />
      {plain ? (
        <path d="M-13-56.5Q0-48.5 13-56.5" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" opacity={0.35} />
      ) : (
        <>
          <path d="M-31.3-42H31.3L32.3-19H-32.3Z" fill={jumper.band} />
          <path d="M-31.3-42H31.3M-32.3-19H32.3" stroke={jumper.line} strokeWidth={2.4} />
          <Knitted look={look} />
          <path d="M-32.8-7H32.8L33-4Q33 4 25 4H-25Q-33 4-33-4Z" fill={jumper.trim} />
          <path d="M-14-60Q0-52 14-60" fill="none" stroke={jumper.trim} strokeWidth={5} strokeLinecap="round" />
        </>
      )}
      <path
        d="M-14-60Q-30-58-31-44L-33-4Q-33 4-25 4H25Q33 4 33-4L31-44Q30-58 14-60Q0-54-14-60Z"
        fill="none"
        {...outline}
      />
      </g>
      {/* A jacket, open over the jumper: each half with its lapel, zip and pocket. On someone well
          built it is broad at the shoulders and narrows to the waist. */}
      {jacket &&
        [-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path
              d={look.strong ? "M11-62Q37-62.5 40-45.5L36.5-4Q36.5 7 28.5 7H12.5L9-34Z" : "M11-62Q34-61 36-45L38-4Q38 7 29 7H12.5L9-34Z"}
              fill={jacket.color}
              {...outline}
            />
            <path
              d="M11-62L26-52 21-46 27-41 10.4-18 9-34Z"
              fill={jacket.fleece ?? jacket.color}
              stroke={jacket.kind === "leather" ? SEAM : INK}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {jacket.kind === "leather" && (
              <path d="M29.5-50Q33.4-38 33.6-24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.2} />
            )}
            {/* The chest, where it shows through leather */}
            {look.strong && <path d="M15-27Q25-21 34-28" fill="none" stroke={SEAM} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />}
            <path d="M13.4-15L14.6 5" stroke={jacket.metal} strokeWidth={2.2} strokeDasharray="2.6 2.2" />
            <path d="M21-9L32-12.5" stroke={jacket.metal} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={24.6} cy={-42.4} r={1.7} fill={jacket.metal} />
          </g>
        ))}
      {scarf && (
        <g transform={`scale(${scarf.side} 1)`}>
          <path d="M6-56L22-52 20-24 6-27Z" fill={scarf.a} {...outline} />
          <path d="M6.6-43.5 21.2-40 20.7-33 6.3-36.4Z" fill={scarf.b} />
          <path d="M-22-64Q0-52 22-64L23-54Q0-41-23-54Z" fill={scarf.a} {...outline} />
          <path d="M-9-57.5-7.6-47.6M4-57 3.4-47M15-60.5 16.6-50.6" stroke={scarf.b} strokeWidth={4.6} />
        </g>
      )}
    </>
  );
}

function Arms({ look, stance, at, joined }: { look: Look; stance: Stance; at: Point; joined: [boolean, boolean] }) {
  // Someone well built has broader shoulders, and arms that are fuller in the upper arm.
  const broad = Boolean(look.strong);
  const width = broad ? 15.5 : 14;
  const sleeve = look.jacket?.color ?? look.jumper.base;
  return (
    <>
      {stance.hands.map((hand, index) => {
        // The picture's point, as measured from this one's hips. A hand that holds another stops
        // just short of it, so the two lie side by side.
        const short = joined[index] ? (index ? -5 : 5) : 0;
        const reach: Point = [hand[0] - at[0] + short, hand[1] - at[1]];
        const shoulder: Point = [SHOULDERS[index][0] + (broad ? (index ? 3 : -3) : 0), SHOULDERS[index][1]];
        const middle = mix(shoulder, reach, 0.5);
        const elbow: Point = [middle[0] + stance.elbows[index][0], middle[1] + stance.elbows[index][1]];
        const arm = bow(shoulder, elbow, reach);
        const muscle = part(shoulder, elbow, reach, 0.04, 0.5);
        return (
          <g key={index}>
            {broad ? (
              // The outlines of the arm and its upper part go down first, so no line crosses the arm.
              <>
                <path d={arm} fill="none" stroke={INK} strokeWidth={width + LINE * 2} strokeLinecap="round" />
                <path d={muscle} fill="none" stroke={INK} strokeWidth={19 + LINE * 2} strokeLinecap="round" />
                <path d={arm} fill="none" stroke={sleeve} strokeWidth={width} strokeLinecap="round" />
                <path d={muscle} fill="none" stroke={sleeve} strokeWidth={19} strokeLinecap="round" />
                <path
                  d={part(shoulder, elbow, reach, 0.14, 0.4)}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={3}
                  strokeLinecap="round"
                  opacity={0.16}
                />
              </>
            ) : (
              <Limb d={arm} width={width} color={sleeve} />
            )}
            {look.jacket ? (
              // A jacket's sleeve ends in a seam at the wrist.
              <path
                d={split(shoulder, elbow, reach, 0.8).end}
                fill="none"
                stroke={look.jacket.kind === "leather" ? SEAM : INK}
                strokeWidth={width}
                strokeDasharray="2.2 400"
                opacity={look.jacket.kind === "leather" ? 1 : 0.5}
              />
            ) : (
              <path d={split(shoulder, elbow, reach, 0.72).end} fill="none" stroke={look.jumper.trim} strokeWidth={width} />
            )}
            <circle cx={n(reach[0])} cy={n(reach[1])} r={9.5} fill={look.skin} {...outline} />
          </g>
        );
      })}
    </>
  );
}

// Short curls, as a cloud of rounds over the top of the head, stopping above the ears.
const CURLS: [number, number, number][] = [];
for (let i = 0; i <= 9; i++) {
  const angle = ((171 - i * 18) * Math.PI) / 180;
  CURLS.push([Math.cos(angle) * 46, -Math.sin(angle) * 43 - 3, i % 2 ? 14.5 : 13.5]);
}
for (let i = 0; i <= 5; i++) CURLS.push([-30 + i * 12, -32 + (i % 2) * 3, 12]);
for (let i = 0; i <= 3; i++) CURLS.push([-22.5 + i * 15, -45, 13.5]);

// Hair that is drawn as one shape: what shows behind the head, what lies over it in front, and the
// light it catches. Both kinds are parted in the middle, with the forehead showing between.
const HAIR = {
  // Long smooth hair, wavy toward its ends.
  long: {
    back: "M-56-14C-64 2-58 14-63 26C-68 38-60 48-66 60C-72 74-60 84-50 78C-46 88-32 88-28 78C-24 84-14 80-14 70L-14 60H14L14 70C14 80 24 84 28 78C32 88 46 88 50 78C60 84 72 74 66 60C60 48 68 38 63 26C58 14 64 2 56-14Z",
    front:
      "M0-55C36-55 58-31 54 4C50 14 60 20 56 30C52 40 62 46 57 56C54 66 44 66 42 56C48 46 38 40 42 30C45 20 38 12 40 2C40-18 24-34 3-41L0-44L-3-41C-24-34-40-18-40 2C-38 12-45 20-42 30C-38 40-48 46-42 56C-44 66-54 66-57 56C-62 46-52 40-56 30C-60 20-50 14-54 4C-58-31-36-55 0-55Z",
    tuft: null,
    shine: "M-34-34Q-24-46-8-48M30-22Q40-8 39 8",
  },
  // A mop of loose curls down to the jaw, with one that stands up on top.
  mop: {
    back: "M-56-6C-62 14-56 30-46 35H46C56 30 62 14 56-6Z",
    front:
      "M0-57C6-68 30-70 38-58C52-62 66-46 58-34C72-28 72-4 61 2C72 10 70 32 56 33C50 38 42 34 43 26C47 16 41 8 43-4C44-22 26-36 3-43L0-46L-3-43C-26-36-44-22-43-4C-41 8-47 16-43 26C-42 34-50 38-56 33C-70 32-72 10-61 2C-72-4-72-28-58-34C-66-46-52-62-38-58C-28-72-8-66 0-57Z",
    tuft: "M5-60C2-76 19-81 25-70C18-73 12-70 13-59Z",
    shine:
      "M19-57q9-6 16 2M44-41q10-3 12 7M53-15q9 2 8 12M49 12q9 1 9 11M-21-59q-9-5-15 3M-46-41q-9-2-11 8M-55-13q-8 3-7 12M-50 13q-8 2-8 11M7-50q10-4 18 3M-9-51q-10-3-17 4",
  },
};

// How a head of hair is drawn: a cloud of small rounds, or one of the shapes above.
function drawn(look: Look) {
  const spec = look.hair.spec;
  if (spec.style === "smooth") return HAIR.long;
  return spec.style === "curls" && spec.hang ? HAIR.mop : null;
}

// A hat that stands up, then flops over to the left as seen.
function Hat({ cap, fur }: { cap: string; fur: string }) {
  return (
    <>
      <path d="M22-64C24-98 2-122-26-116C-46-112-58-100-62-86C-52-96-42-98-36-92C-38-78-34-64-28-54Z" fill={cap} {...outline} />
      <Limb d="M-29-51L22-62" width={15} color={fur} />
      <circle cx={-64} cy={-82} r={10.5} fill={fur} {...outline} />
    </>
  );
}

function Eye({ x, face, lashes }: { x: number; face: Face; lashes: boolean }) {
  const out = Math.sign(x);
  if (face === "joy") {
    return (
      <>
        <path d={`M${x - 8} 9Q${x} -1 ${x + 8} 9`} fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
        {lashes && <path d={`M${x + out * 8} 8l${out * 4.6} 1.2`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />}
      </>
    );
  }
  return (
    <>
      <ellipse cx={x} cy={6} rx={6.6} ry={8.8} fill="#2a1512" />
      <circle cx={x - 2.2} cy={2.6} r={2.5} fill="#fff" />
      <circle cx={x + 2.6} cy={10.2} r={1.2} fill="#fff" />
      {lashes && (
        <path
          d={`M${x + out * 5.4} ${-0.6}l${out * 5} -3.6M${x + out * 6.8} 3.8l${out * 5.4} -1.4`}
          stroke={INK}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      )}
    </>
  );
}
