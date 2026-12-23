import type { CSSProperties } from "react";
import { CloudSnow, Move, Wind } from "lucide-react";
import { IS_COARSE_POINTER } from "../snowConfig";
import { ModalCloud } from "./ModalCloud";

const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const backdropStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 20,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 20,
  background: "rgba(15, 23, 42, 0.24)",
  backdropFilter: "blur(8px)",
  WebkitBackdropFilter: "blur(8px)",
  pointerEvents: "auto",
};

const cardStyle: CSSProperties = {
  position: "relative",
  width: "100%",
  maxWidth: 360,
  padding: "20px 26px 24px",
  color: "#1e293b",
  fontFamily: FONT_FAMILY,
  textAlign: "center",
};

const rowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  textAlign: "left",
  fontSize: 14,
  lineHeight: 1.4,
  color: "#334155",
};

const iconBadgeStyle: CSSProperties = {
  flexShrink: 0,
  width: 34,
  height: 34,
  borderRadius: 10,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(255, 255, 255, 0.75)",
  border: "1px solid rgba(148, 163, 184, 0.25)",
  color: "#475569",
};

const buttonStyle: CSSProperties = {
  width: "100%",
  marginTop: 22,
  padding: "12px 20px",
  borderRadius: 999,
  border: "none",
  background: "#1e293b",
  color: "#ffffff",
  fontFamily: FONT_FAMILY,
  fontSize: 15,
  fontWeight: 600,
  cursor: "pointer",
  boxShadow: "0 6px 18px rgba(15, 23, 42, 0.2)",
  WebkitTapHighlightColor: "transparent",
};

interface WelcomeModalProps {
  name: string;
  onDismiss: () => void;
}

export function WelcomeModal({ name, onDismiss }: WelcomeModalProps) {
  const instructions = IS_COARSE_POINTER
    ? [
        { Icon: CloudSnow, text: "Tap the cloud to drop extra snow" },
        { Icon: Move, text: "Drag and pinch to look around and zoom" },
        { Icon: Wind, text: "Shake your phone or tap Shake to swirl the snow" },
      ]
    : [
        { Icon: CloudSnow, text: "Click the cloud to drop extra snow" },
        { Icon: Move, text: "Drag and scroll to look around and zoom" },
        { Icon: Wind, text: "Shake your phone, click Shake to swirl the snow" },
      ];

  return (
    <div
      style={backdropStyle}
      onClick={onDismiss}
      role="dialog"
      aria-modal="true"
    >
      <div style={cardStyle} onClick={(e) => e.stopPropagation()}>
        <ModalCloud cloudSlotHeight={125} />

        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ height: 125 }} aria-hidden="true" />

          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              lineHeight: 1.25,
              letterSpacing: "-0.01em",
              color: "#0f172a",
            }}
          >
            Merry Christmas {name}
          </h1>
          <p
            style={{
              margin: "6px 0 20px",
              fontSize: 14,
              fontWeight: 500,
              color: "#64748b",
            }}
          >
            Lots of love from the McClymonts!
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {instructions.map(({ Icon, text }) => (
              <div key={text} style={rowStyle}>
                <span style={iconBadgeStyle}>
                  <Icon size={17} />
                </span>
                <span>{text}</span>
              </div>
            ))}
          </div>

          <button type="button" style={buttonStyle} onClick={onDismiss}>
            Let it snow
          </button>
        </div>
      </div>
    </div>
  );
}
