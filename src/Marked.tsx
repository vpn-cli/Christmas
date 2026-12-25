import { useEffect, useState } from "react";
import { marked, visitor } from "./analytics";

// For the host only, on the visit that has ?me=1 or ?me=0 in its address: whether it took, and the code
// that this browser's own visits go by on the dashboard, to tell them from the friends'.
export function Marked() {
  const [code, setCode] = useState<string | null>(null);
  const [read, setRead] = useState(false);
  useEffect(() => void visitor().then(setCode), []);
  if (!marked || read) return null;
  return (
    <button type="button" className="marked" onClick={() => setRead(true)}>
      {marked === "out" ? "This browser is left out now." : "This browser is counted again."}
      {code && (
        <>
          {" "}
          Its visits so far go by <b>{code}</b>.
        </>
      )}
    </button>
  );
}
