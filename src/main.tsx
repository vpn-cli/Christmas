import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import "@fontsource-variable/dynapuff";
import "@fontsource-variable/nunito";
import "@fontsource-variable/caveat";
import "./styles.css";
import App from "./App";
import { Marked } from "./Marked";
import { counted } from "./analytics";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <Marked />
    {counted && <Analytics />}
  </StrictMode>
);
