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
