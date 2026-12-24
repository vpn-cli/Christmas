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
