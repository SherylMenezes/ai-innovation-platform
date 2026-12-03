// Preview of the connected Level 2 → Level 3 flow.
// Open http://localhost:5173/level2-preview.html while `npm run dev` runs.
// Not part of the main app bundle.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import LevelFlow from "../LevelFlow";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LevelFlow
      onBackToDashboard={() => alert("This would go back to the Student dashboard.")}
      onBackToLevel1={() => alert("This would go back to Level 1 (Problem Canvas).")}
      onLevel2Saved={(payload) => console.log("[Level 2] save payload", payload)}
      onLevel3Saved={(payload) => console.log("[Level 3] save payload", payload)}
      onStartLevel4={() => alert("Level 4 (Submit) isn't built yet.")}
    />
  </StrictMode>
);
