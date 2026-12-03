// Preview entry for the Student Panel without logging in.
// Open http://localhost:5173/student-panel-preview.html while `npm run dev` runs.
// CompanyPanel.css is loaded here because in the real app it arrives via App.jsx.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../company/CompanyPanel.css";
import StudentPanel from "./StudentPanel";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <StudentPanel />
  </StrictMode>
);
