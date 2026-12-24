import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { beatNow, flourish, startTune, stopTune } from "./audio/jingle";
import { FRIENDS, HOST } from "./card";
import { Letter } from "./letter/Letter";
import { Stickers } from "./stickers/Stickers";

// The scene is the heavy part, so the cover is shown first and the scene loads behind it.
const Stage = lazy(() => import("./scene/Stage"));

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setReduced(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);
  return reduced;
}
