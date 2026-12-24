// The card's own sticker sheet. Every sticker is drawn here, on a 100 by 100 square.

const RED = "#cf3a34";
const DEEP = "#a52a26";
const GREEN = "#23684a";
const LEAF = "#3c9468";
const GOLD = "#f3b53a";
const AMBER = "#dd9c27";
const CREAM = "#fff3dc";
const GINGER = "#c98548";
const BROWN = "#8a5330";
const INK = "#3b1d1a";
const PINK = "#f4a7a1";

const HOOK = "M40 88V42a17 17 0 0 1 34 0v5";

function CandyCane() {
  return (
    <>
      <path d={HOOK} fill="none" stroke="#ffd9d2" strokeWidth="15" strokeLinecap="round" />
      <path d={HOOK} fill="none" stroke={RED} strokeWidth="15" strokeDasharray="8 10" />
      <path d="M40 66l-13-7v14zM40 66l13-7v14z" fill={GREEN} stroke={GREEN} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="40" cy="66" r="4.5" fill={LEAF} />
    </>
  );
}

function Gingerbread() {
  return (
    <>
      <g stroke={GINGER} strokeLinecap="round">
        <line x1="27" y1="52" x2="73" y2="52" strokeWidth="15" />
        <line x1="50" y1="42" x2="50" y2="64" strokeWidth="24" />
        <line x1="46" y1="64" x2="37" y2="85" strokeWidth="15" />
        <line x1="54" y1="64" x2="63" y2="85" strokeWidth="15" />
      </g>
      <circle cx="50" cy="27" r="16" fill={GINGER} />
      <circle cx="39.5" cy="30.5" r="3" fill={PINK} />
      <circle cx="60.5" cy="30.5" r="3" fill={PINK} />
      <circle cx="44" cy="25" r="2.2" fill={INK} />
      <circle cx="56" cy="25" r="2.2" fill={INK} />
      <path d="M44 31q6 5 12 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <g fill="none" stroke={CREAM} strokeWidth="3" strokeLinecap="round">
        <path d="M25 47q3 5 0 10M75 47q-3 5 0 10M32 80q5 3 9 0M59 80q5 3 9 0" />
      </g>
      <circle cx="50" cy="49" r="3" fill={RED} />
      <circle cx="50" cy="59" r="3" fill={GREEN} />
    </>
  );
}

function Mitten() {
  return (
    <>
      <ellipse cx="28" cy="55" rx="9" ry="12.5" transform="rotate(-24 28 55)" fill={DEEP} />
      <path d="M34 74V44a18 18 0 0 1 36 0v30z" fill={RED} />
      <rect x="30" y="70" width="44" height="17" rx="6" fill={CREAM} />
      <path d="M41 74v9M52 74v9M63 74v9" stroke="#e4d0a8" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M52 61l-9-9a5.4 5.4 0 0 1 9-6 5.4 5.4 0 0 1 9 6z" fill={CREAM} />
    </>
  );
}

const HOLLY_LEAF = "M50 58C40 63 34 56 29 59 28 50 20 51 15 44 23 40 21 32 27 29 34 34 39 29 44 36 48 42 50 50 50 58Z";

function Holly() {
  return (
    <>
      <path d={HOLLY_LEAF} fill={GREEN} />
      <path d={HOLLY_LEAF} fill={LEAF} transform="translate(100 0) scale(-1 1)" />
      <path d="M46 54L24 39M54 54l22-15" stroke="#1b5038" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <circle cx="42.5" cy="63" r="8" fill={DEEP} />
      <circle cx="57.5" cy="63" r="8" fill={RED} />
      <circle cx="50" cy="52" r="8" fill={RED} />
      <circle cx="47.5" cy="49.5" r="2" fill={CREAM} opacity="0.75" />
      <circle cx="55" cy="60.5" r="2" fill={CREAM} opacity="0.75" />
    </>
  );
}

function Bauble() {
  return (
    <>
      <circle cx="50" cy="15" r="5.5" fill="none" stroke={AMBER} strokeWidth="3" />
      <rect x="42.5" y="20" width="15" height="12" rx="3" fill={GOLD} />
      <circle cx="50" cy="59" r="28" fill={RED} />
      <path
        d="M24 59l6.5-7 6.5 7 6.5-7 6.5 7 6.5-7 6.5 7 6.5-7 6.5 7"
        fill="none"
        stroke={CREAM}
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <g fill={GOLD}>
        <circle cx="38" cy="43" r="2.8" />
        <circle cx="50" cy="40" r="2.8" />
        <circle cx="62" cy="43" r="2.8" />
        <circle cx="38" cy="74" r="2.8" />
        <circle cx="50" cy="77" r="2.8" />
        <circle cx="62" cy="74" r="2.8" />
      </g>
    </>
  );
}

function Star() {
  return (
    <>
      <path
        d="M50 12L60.6 37.4 88 39.6 67.1 57.6 73.5 84.4 50 70 26.5 84.4 32.9 57.6 12 39.6 39.4 37.4Z"
        fill={GOLD}
        stroke={GOLD}
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <circle cx="39" cy="55.5" r="3.2" fill={PINK} />
      <circle cx="61" cy="55.5" r="3.2" fill={PINK} />
      <circle cx="44" cy="49" r="2.5" fill={INK} />
      <circle cx="56" cy="49" r="2.5" fill={INK} />
      <path d="M44 56q6 5.5 12 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

function Cocoa() {
  return (
    <>
      <path d="M41 24q-5-6 0-12M55 25q5-6 0-12" fill="none" stroke={CREAM} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M70 52h6a10 10 0 0 1 0 20h-6" fill="none" stroke={GREEN} strokeWidth="7" strokeLinecap="round" />
      <path d="M26 40h46v30a14 14 0 0 1-14 14H40a14 14 0 0 1-14-14z" fill={GREEN} />
      <ellipse cx="49" cy="40" rx="23" ry="6.5" fill="#6b3a22" />
      <rect x="37" y="32" width="11" height="9" rx="2.6" fill="#fffaf2" />
      <rect x="50" y="34" width="11" height="9" rx="2.6" fill="#fffaf2" transform="rotate(12 55 38)" />
      <path d="M49 71l-8.5-8.5a5 5 0 0 1 8.5-5.6 5 5 0 0 1 8.5 5.6z" fill={CREAM} />
    </>
  );
}

function Stocking() {
  return (
    <>
      <path d="M40 22h26v32l14 14a13 13 0 0 1-9 22H53a13 13 0 0 1-13-13z" fill={RED} />
      <path d="M40 40h26v6H40zM40 51h26v6H40z" fill={CREAM} opacity="0.92" />
      <rect x="35" y="13" width="36" height="17" rx="6.5" fill={CREAM} />
      <path
        d="M60 69l2 4.6 5 .4-3.8 3.3 1.2 4.9-4.4-2.6-4.4 2.6 1.2-4.9-3.8-3.3 5-.4z"
        fill={GOLD}
        stroke={GOLD}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </>
  );
}

function Snowflake() {
  return (
    <>
      <circle cx="50" cy="50" r="35" fill={GREEN} />
      <g fill="none" stroke={CREAM} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round">
        {[0, 60, 120, 180, 240, 300].map((turn) => (
          <path key={turn} d="M50 50V25M50 34l-6-6M50 34l6-6" transform={`rotate(${turn} 50 50)`} />
        ))}
      </g>
    </>
  );
}

function Present() {
  return (
    <>
      <rect x="24" y="44" width="52" height="42" rx="5" fill={GOLD} />
      <rect x="20" y="34" width="60" height="15" rx="5" fill="#f8cb62" />
      <rect x="44" y="34" width="12" height="52" fill={RED} />
      <ellipse cx="39" cy="26" rx="11" ry="7.5" transform="rotate(-18 39 26)" fill={RED} />
      <ellipse cx="61" cy="26" rx="11" ry="7.5" transform="rotate(18 61 26)" fill={RED} />
      <circle cx="50" cy="30" r="5.5" fill={DEEP} />
    </>
  );
}

function Bell() {
  return (
    <>
      <circle cx="50" cy="80" r="6.5" fill={AMBER} />
      <path d="M50 24c-14 0-20 12-20 26 0 10-4 16-8 20h56c-4-4-8-10-8-20 0-14-6-26-20-26z" fill={GOLD} />
      <rect x="19" y="66" width="62" height="9" rx="4.5" fill={AMBER} />
      <ellipse cx="40" cy="20" rx="10.5" ry="7" transform="rotate(-18 40 20)" fill={RED} />
      <ellipse cx="60" cy="20" rx="10.5" ry="7" transform="rotate(18 60 20)" fill={RED} />
      <circle cx="50" cy="23" r="5" fill={DEEP} />
    </>
  );
}

// A round robin in a woolly hat.
function Robin() {
  return (
    <>
      <path d="M44 84v8M56 84v8" stroke={AMBER} strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="24" cy="61" rx="7" ry="13" transform="rotate(14 24 61)" fill="#6f4226" />
      <ellipse cx="76" cy="61" rx="7" ry="13" transform="rotate(-14 76 61)" fill="#6f4226" />
      <circle cx="50" cy="59" r="28" fill={BROWN} />
      <ellipse cx="50" cy="68" rx="19" ry="17" fill={CREAM} />
      <ellipse cx="50" cy="58" rx="17" ry="12.5" fill="#e8623a" />
      <circle cx="41" cy="46" r="3.1" fill={INK} />
      <circle cx="59" cy="46" r="3.1" fill={INK} />
      <circle cx="42" cy="45" r="1" fill="#fff" />
      <circle cx="60" cy="45" r="1" fill="#fff" />
      <path d="M46 50l4 6 4-6z" fill={GOLD} stroke={GOLD} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M30 37Q50 6 70 37Z" fill={RED} />
      <rect x="27" y="32" width="46" height="9.5" rx="4.75" fill={CREAM} />
      <circle cx="50" cy="19" r="6.5" fill={CREAM} />
    </>
  );
}

function Fir() {
  return (
    <>
      <rect x="45" y="78" width="10" height="13" rx="2" fill={BROWN} />
      <g strokeWidth="5" strokeLinejoin="round">
        <path d="M50 50L80 82H20Z" fill={GREEN} stroke={GREEN} />
        <path d="M50 32L74 62H26Z" fill={LEAF} stroke={LEAF} />
        <path d="M50 18L68 42H32Z" fill={GREEN} stroke={GREEN} />
      </g>
      <circle cx="50" cy="14" r="6" fill={GOLD} />
      <circle cx="43" cy="52" r="3.3" fill={RED} />
      <circle cx="59" cy="57" r="3.3" fill={GOLD} />
      <circle cx="37" cy="74" r="3.3" fill={GOLD} />
      <circle cx="62" cy="75" r="3.3" fill={RED} />
      <circle cx="50" cy="35" r="3.3" fill={CREAM} />
    </>
  );
}

export const ART = {
  cane: { label: "Candy cane", Art: CandyCane },
  gingerbread: { label: "Gingerbread", Art: Gingerbread },
  mitten: { label: "Mitten", Art: Mitten },
  holly: { label: "Holly", Art: Holly },
  bauble: { label: "Bauble", Art: Bauble },
  star: { label: "Star", Art: Star },
  cocoa: { label: "Mug of cocoa", Art: Cocoa },
  stocking: { label: "Stocking", Art: Stocking },
  snowflake: { label: "Snowflake", Art: Snowflake },
  present: { label: "Present", Art: Present },
  bell: { label: "Bell", Art: Bell },
  robin: { label: "Robin", Art: Robin },
  fir: { label: "Fir tree", Art: Fir },
} as const;

export type StickerId = keyof typeof ART;
