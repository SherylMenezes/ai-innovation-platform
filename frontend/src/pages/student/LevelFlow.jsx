import { useState } from "react";
import Level2Ideate from "./level2/Level2Ideate";
import Level3Evaluate from "./level3/Level3Evaluate";

// Connects Level 2 (Ideate) → Level 3 (Evaluate) for one challenge.
// Level 2's save payload is passed straight into Level 3; Level 2 also saves
// it in the browser (levelUtils.level2ResultKey), so Level 3 can reopen
// on its own. Callbacks let the host app handle navigation and persistence.
export default function LevelFlow({
  challengeId = "inst-201",
  startLevel = 2,
  onBackToDashboard,
  onBackToLevel1,
  onLevel2Saved,
  onLevel3Saved,
  onStartLevel4,
}) {
  const [level, setLevel] = useState(startLevel);
  const [level2Result, setLevel2Result] = useState(null);

  if (level === 3) {
    return (
      <Level3Evaluate
        key={level2Result?.chosenIdea?.title || "saved"}
        challengeId={challengeId}
        level2Result={level2Result}
        onBackToDashboard={onBackToDashboard}
        onBackToLevel2={() => setLevel(2)}
        onBackToLevel1={onBackToLevel1}
        onSaveAndContinue={onLevel3Saved}
        onStartNextLevel={onStartLevel4}
      />
    );
  }
  return (
    <Level2Ideate
      challengeId={challengeId}
      onSaveAndContinue={(payload) => { setLevel2Result(payload); onLevel2Saved?.(payload); }}
      onStartNextLevel={() => setLevel(3)}
      onBackToDashboard={onBackToDashboard}
      onBackToLevel1={onBackToLevel1}
    />
  );
}
