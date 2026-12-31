/**
 * src/components/AdminScrollControls.tsx
 *
 * Sleek, compact floating scroll controls matching the dark pill tooltip aesthetic:
 * 1. Bottom-Left: 52px dark-slate frosted circular progress spinner with glowing
 *    orange-gold arc and live percentage.
 * 2. Bottom-Right: 44px dark-slate Back-to-Top button with right-aligned tooltip.
 */

import React, { useEffect, useRef, useState, useCallback } from "react";

const SPINNER_SIZE = 52;
const STROKE_WIDTH = 3.5;
const HIDE_DELAY_MS = 1000;
const FADE_MS = 220;
const OFFSET = 22;

const CENTER = SPINNER_SIZE / 2;
const R = (SPINNER_SIZE - STROKE_WIDTH) / 2 - 2.5;
const CIRCUM = 2 * Math.PI * R;

function getDocumentScrollProgress(): number {
  if (typeof window === "undefined") return 0;
  const el = document.documentElement;
  const body = document.body;
  const scrollTop = el.scrollTop || body.scrollTop || 0;
  const scrollHeight = Math.max(el.scrollHeight, body.scrollHeight);
  const clientHeight = el.clientHeight || window.innerHeight;
  const max = scrollHeight - clientHeight;
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, scrollTop / max));
}

export const AdminScrollControls: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setVisible(false);
    }, HIDE_DELAY_MS);
  }, [clearHideTimer]);

  const handleScroll = useCallback(() => {
    if (!isMountedRef.current) return;
    setProgress(getDocumentScrollProgress());
    setVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    isMountedRef.current = true;
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", handleScroll, { passive: true });
    window.addEventListener("touchmove", handleScroll, { passive: true });

    return () => {
      isMountedRef.current = false;
      clearHideTimer();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", handleScroll);
      window.removeEventListener("touchmove", handleScroll);
    };
  }, [handleScroll, clearHideTimer]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
    document.body.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pct = Math.round(progress * 100);
  const filled = CIRCUM * progress;

  // Position of the glowing indicator dot along the circular track
  const angleRad = progress * Math.PI * 2 - Math.PI / 2;
  const dotX = CENTER + R * Math.cos(angleRad);
  const dotY = CENTER + R * Math.sin(angleRad);

  return (
    <>
      {/* 1. Sleek Dark-Slate Glowing Scroll Progress Spinner (Bottom-Left) */}
      <div
        className="leo-scroll-spinner"
        aria-hidden="true"
        style={{
          position: "fixed",
          bottom: OFFSET,
          left: OFFSET,
          width: SPINNER_SIZE,
          height: SPINNER_SIZE,
          borderRadius: "50%",
          background: "linear-gradient(145deg, #0f172a 0%, #1e293b 100%)",
          boxShadow: "0 10px 26px rgba(15, 23, 42, 0.34), 0 0 14px rgba(249, 115, 22, 0.16)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9990,
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0) scale(1)" : "translateY(10px) scale(0.88)",
          pointerEvents: "none",
          transition: `opacity ${FADE_MS}ms ease, transform ${FADE_MS}ms ease`,
        }}
      >
        <svg
          width={SPINNER_SIZE}
          height={SPINNER_SIZE}
          viewBox={`0 0 ${SPINNER_SIZE} ${SPINNER_SIZE}`}
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <linearGradient id="leoScrollGlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>

          {/* Subtle track */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={R}
            fill="none"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth={STROKE_WIDTH}
          />

          {/* Progress arc rotated to start at 12 o'clock */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={R}
            fill="none"
            stroke="url(#leoScrollGlowGrad)"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${CIRCUM - filled}`}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
            style={{ transition: "stroke-dasharray 0.08s linear" }}
          />

          {/* Traveling indicator dot */}
          {progress > 0.01 && (
            <circle
              cx={dotX}
              cy={dotY}
              r={3.2}
              fill="#fde047"
              style={{ filter: "drop-shadow(0 0 4px #f97316)" }}
            />
          )}
        </svg>

        <span
          style={{
            fontFamily: "'Poppins', 'Inter', sans-serif",
            fontSize: "0.7rem",
            fontWeight: 700,
            color: "#ffffff",
            fontVariantNumeric: "tabular-nums",
            position: "relative",
            zIndex: 1,
          }}
        >
          {pct}%
        </span>
      </div>

      {/* 2. Sleek Dark-Slate Back-to-Top Button (Bottom-Right, right-aligned tooltip) */}
      <button
        type="button"
        className="leo-back-to-top leo-tooltip leo-tooltip-right"
        data-tooltip="Back to top"
        onClick={scrollToTop}
        aria-label="Back to top"
        style={{
          position: "fixed",
          bottom: OFFSET,
          right: OFFSET,
          width: 44,
          height: 44,
          borderRadius: "14px",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          cursor: "pointer",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "#ffffff",
          boxShadow: "0 10px 24px rgba(15, 23, 42, 0.28)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9991,
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0) scale(1)" : "translateY(10px) scale(0.88)",
          pointerEvents: visible ? "auto" : "none",
          transition: `opacity ${FADE_MS}ms ease, transform ${FADE_MS}ms ease, background 0.2s ease, box-shadow 0.2s ease`,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "linear-gradient(135deg, #f97316 0%, #ea580c 100%)";
          e.currentTarget.style.transform = "translateY(-3px) scale(1.05)";
          e.currentTarget.style.boxShadow = "0 12px 26px rgba(234, 88, 12, 0.38)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)";
          e.currentTarget.style.transform = "translateY(0) scale(1)";
          e.currentTarget.style.boxShadow = "0 10px 24px rgba(15, 23, 42, 0.28)";
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 19V5" />
          <polyline points="6 11 12 5 18 11" />
        </svg>
      </button>
    </>
  );
};

export default AdminScrollControls;
