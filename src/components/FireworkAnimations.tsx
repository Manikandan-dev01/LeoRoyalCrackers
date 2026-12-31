/**
 * src/components/FireworkAnimations.tsx
 *
 * Reusable decorative animation components used on the Login, SignUp
 * and CloseSession pages. Extracted to avoid code duplication.
 */

import React from "react";
import { Box } from "@mui/material";
import { motion } from "framer-motion";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const PARTICLES = 18;
const EMBERS    = 26;

// ---------------------------------------------------------------------------
// Firework Burst
// ---------------------------------------------------------------------------
interface BurstProps {
  top:     string;
  left:    string;
  color:   string;
  delay:   number;
  radius?: number;
}

export const Burst: React.FC<BurstProps> = ({ top, left, color, delay, radius = 110 }) => (
  <Box sx={{ position: "absolute", top, left, width: 0, height: 0, pointerEvents: "none", zIndex: 1 }}>
    {Array.from({ length: PARTICLES }).map((_, i) => {
      const angle = (i / PARTICLES) * Math.PI * 2;
      return (
        <motion.span
          key={i}
          style={{
            position:     "absolute",
            width:        6,
            height:       6,
            borderRadius: "50%",
            background:   color,
            boxShadow:    `0 0 14px 3px ${color}`,
          }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{
            x:       Math.cos(angle) * radius,
            y:       Math.sin(angle) * radius + 22,
            opacity: [0, 1, 1, 0],
            scale:   [0.4, 1.2, 0.7, 0.1],
          }}
          transition={{
            duration:    2,
            delay,
            ease:        "easeOut",
            repeat:      Infinity,
            repeatDelay: 2.4,
          }}
        />
      );
    })}
  </Box>
);

// ---------------------------------------------------------------------------
// Rising Embers
// ---------------------------------------------------------------------------
export const Embers: React.FC = () => (
  <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 1 }}>
    {Array.from({ length: EMBERS }).map((_, i) => {
      const size  = 2 + (i % 3);
      const color = i % 3 === 0 ? "#ffc94d" : i % 3 === 1 ? "#10b981" : "#ff6b81";
      return (
        <motion.span
          key={i}
          style={{
            position:     "absolute",
            left:         `${(i * 37) % 100}%`,
            bottom:       -12,
            width:        size,
            height:       size,
            borderRadius: "50%",
            background:   color,
            boxShadow:    `0 0 ${size * 4}px ${size}px ${color}`,
          }}
          initial={{ y: 0, opacity: 0 }}
          animate={{
            y:       [0, -(500 + (i % 5) * 140)],
            x:       [0, (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 10)],
            opacity: [0, 0.9, 0],
          }}
          transition={{
            duration: 7 + (i % 5) * 1.6,
            delay:    (i % 7) * 0.9,
            ease:     "easeOut",
            repeat:   Infinity,
          }}
        />
      );
    })}
  </Box>
);

// ---------------------------------------------------------------------------
// Standard burst layout used on Login / SignUp
// ---------------------------------------------------------------------------
export const StandardBursts: React.FC = () => (
  <>
    <Burst top="16%" left="12%" color="#ffc94d" delay={0.2}  radius={120} />
    <Burst top="24%" left="86%" color="#ff4d6d" delay={1.2}  radius={110} />
    <Burst top="78%" left="8%"  color="#10b981" delay={2.2}  radius={100} />
    <Burst top="80%" left="90%" color="#7cf2c4" delay={3.0}  radius={95}  />
  </>
);
