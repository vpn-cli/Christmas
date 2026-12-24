// The post: what the envelope on the card and the letter inside it share.
export const STICKERS = `${import.meta.env.BASE_URL}stickers/`;

// A stamp with a sticker on it, its edge cut into small bites.
export function Stamp({ image, price, className = "" }: { image: string; price: string; className?: string }) {
  return (
    <span className={`stamp ${className}`} aria-hidden="true">
      <span className="stamp__paper">
        <span className="stamp__picture">
          <img src={`${STICKERS}${image}`} alt="" draggable={false} />
          <span className="stamp__price">{price}</span>
        </span>
      </span>
    </span>
  );
}

// The mark the post office strikes across the stamps: a ring with words round it, the day in its
// middle, and wavy lines running off it.
export function Postmark({ id }: { id: string }) {
  return (
    <svg className="postmark" viewBox="0 0 150 84" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path id={id} d="M42 70.5a28.5 28.5 0 1 1 .1 0" stroke="none" />
      <circle cx="42" cy="42" r="38" />
      <circle cx="42" cy="42" r="22" />
      <path d="M84 24q8-7 16 0t16 0 16 0 16 0M86 36q8-7 16 0t16 0 16 0 14 0M86 48q8-7 16 0t16 0 16 0 14 0M84 60q8-7 16 0t16 0 16 0 16 0" />
      <g fill="currentColor" stroke="none" fontFamily="var(--display)" fontWeight="700" textAnchor="middle">
        <text fontSize="10.5" letterSpacing="0.6">
          <textPath href={`#${id}`} startOffset="50%">
            SPEED MAIL ♥ XMAS
          </textPath>
        </text>
        <text x="42" y="42" fontSize="15">
          25
        </text>
        <text x="42" y="54" fontSize="10.5">
          DEC
        </text>
      </g>
    </svg>
  );
}

// The envelope on the front of the card: airmail, addressed and stamped, with Snoopy bringing it on
// his scooter. The whole of it is the button that opens the letter.
export function Envelope({ to, from, ref, onOpen }: { to: string; from: string; ref: React.Ref<HTMLButtonElement>; onOpen: () => void }) {
  return (
    <button type="button" className="envelope" ref={ref} onClick={onOpen}>
      <span className="envelope__paper">
        <span className="envelope__to">
          <small>For</small> {to}
        </span>
        <span className="envelope__say">{from} wants to say something</span>
        <span className="envelope__open">Open your speed mail</span>
        <Stamp image="hello-kitty.png" price="25" className="envelope__stamp" />
      </span>
      <span className="envelope__rider" aria-hidden="true">
        <i />
        <i />
        <i />
        <img src={`${STICKERS}snoopy-v1/r5c2.png`} alt="" draggable={false} />
      </span>
    </button>
  );
}
