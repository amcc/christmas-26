import { type CSSProperties, useState } from "react";
import { useProgress } from "@react-three/drei";
import { Wind } from "lucide-react";
import { useShake } from "../useShake";
import { WelcomeModal } from "./WelcomeModal";

const pillStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  padding: "10px 16px",
  borderRadius: 999,
  border: "1px solid rgba(255, 255, 255, 0.35)",
  background: "rgba(255, 255, 255, 0.22)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
  color: "#1e293b",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  pointerEvents: "auto",
  boxShadow: "0 4px 18px rgba(15, 23, 42, 0.14)",
  WebkitTapHighlightColor: "transparent",
};

interface SceneOverlayProps {
  name: string;
  onGust: () => void;
}

export function SceneOverlay({ name, onGust }: SceneOverlayProps) {
  const { active, progress } = useProgress();
  const [showWelcome, setShowWelcome] = useState(true);
  const enableMotion = useShake(onGust);

  const handleDismiss = () => {
    void enableMotion();
    setShowWelcome(false);
  };

  const handleShakeClick = () => {
    void enableMotion();
    onGust();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {showWelcome && <WelcomeModal name={name} onDismiss={handleDismiss} />}

      {!showWelcome && active && progress < 100 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ ...pillStyle, cursor: "default", pointerEvents: "none" }}>
            Loading snow...
          </div>
        </div>
      )}

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: "calc(16px + env(safe-area-inset-bottom))",
          padding: "0 16px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
        }}
      >
        <button type="button" style={pillStyle} onClick={handleShakeClick}>
          <Wind size={16} />
          Shake
        </button>
        <p
          style={{
            margin: 0,
            fontFamily: pillStyle.fontFamily,
            fontSize: 13,
            fontWeight: 500,
            color: "rgba(30, 41, 59, 0.85)",
            textShadow: "0 1px 6px rgba(255, 255, 255, 0.7)",
            textAlign: "center",
          }}
        >
          Lots of love from the McClymonts! <br />
        </p>
      </div>
    </div>
  );
}
