// Preview of the redesigned landing page. Open
// http://localhost:5173/landing-preview.html while `npm run dev` runs.
// Not part of the main app bundle.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import LandingPageV2 from "./LandingPageV2";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LandingPageV2 onSelectRole={(role, mode) => alert(`Would open ${mode} for: ${role}`)} />
  </StrictMode>
);
