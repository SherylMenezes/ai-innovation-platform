// Standalone preview of Level 3. Open http://localhost:5173/level3-preview.html
// while `npm run dev` runs. Reads the result Level 2 saved in this browser;
// without one it shows a demo idea. Not part of the main app bundle.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Level3Evaluate from "./Level3Evaluate";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Level3Evaluate
      onBackToDashboard={() => alert("This would go back to the Student dashboard.")}
      onBackToLevel2={() => { window.location.href = "/level2-preview.html"; }}
      onBackToLevel1={() => alert("This would go back to Level 1 (Problem Canvas).")}
      onSaveAndContinue={(payload) => console.log("[Level 3] save payload", payload)}
      onStartNextLevel={() => alert("Level 4 (Submit) isn't built yet.")}
    />
  </StrictMode>
);
