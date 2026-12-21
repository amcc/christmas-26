import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import { Check, Share2, Wind } from "lucide-react";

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
  onGust: () => void;
}

export function SceneOverlay({ onGust }: SceneOverlayProps) {
  const { active, progress } = useProgress();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleShare = useCallback(async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {active && progress < 100 && (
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
          bottom: "calc(18px + env(safe-area-inset-bottom))",
          display: "flex",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <button type="button" style={pillStyle} onClick={onGust}>
          <Wind size={16} />
          Shake
        </button>
        <button type="button" style={pillStyle} onClick={handleShare}>
          {copied ? <Check size={16} /> : <Share2 size={16} />}
          {copied ? "Copied" : "Share"}
        </button>
      </div>
    </div>
  );
}
