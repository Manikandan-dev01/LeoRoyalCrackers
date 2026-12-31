import React from "react";
import { Box, Typography, GlobalStyles, Button } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";
import { motion, useReducedMotion } from "framer-motion";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import PhoneIcon from "@mui/icons-material/Phone";
import bgImage from "../../../assets/images4.jpg";

const BODY_FONT = "'Poppins', 'Inter', 'Segoe UI', sans-serif";

/* ---------- Firework burst (emerald/mint/gold theme) ---------- */
const PARTICLES = 18;

const Burst: React.FC<{
  top: string;
  left: string;
  color: string;
  delay: number;
  radius?: number;
}> = ({ top, left, color, delay, radius = 110 }) => (
  <Box sx={{ position: "absolute", top, left, width: 0, height: 0, pointerEvents: "none", zIndex: 1 }}>
    {Array.from({ length: PARTICLES }).map((_, i) => {
      const angle = (i / PARTICLES) * Math.PI * 2;
      return (
        <motion.span
          key={i}
          style={{
            position: "absolute",
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: color,
            boxShadow: `0 0 14px 3px ${color}`,
          }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius + 22,
            opacity: [0, 1, 1, 0],
            scale: [0.4, 1.2, 0.7, 0.1],
          }}
          transition={{
            duration: 2.1,
            delay,
            ease: "easeOut",
            repeat: Infinity,
            repeatDelay: 2.4,
          }}
        />
      );
    })}
  </Box>
);

/* ---------- Rising embers (emerald/mint/gold sparks) ---------- */
const EMBERS = 26;

const Embers: React.FC = () => (
  <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 1 }}>
    {Array.from({ length: EMBERS }).map((_, i) => {
      const size = 2 + (i % 3);
      const color = i % 3 === 0 ? "#34d399" : i % 3 === 1 ? "#6ee7b7" : "#fbbf24";
      return (
        <motion.span
          key={i}
          style={{
            position: "absolute",
            left: `${(i * 37) % 100}%`,
            bottom: -12,
            width: size,
            height: size,
            borderRadius: "50%",
            background: color,
            boxShadow: `0 0 ${size * 4}px ${size}px ${color}`,
          }}
          initial={{ y: 0, opacity: 0 }}
          animate={{
            y: [0, -(520 + (i % 5) * 140)],
            x: [0, (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 10)],
            opacity: [0, 0.85, 0],
          }}
          transition={{
            duration: 7 + (i % 5) * 1.6,
            delay: (i % 7) * 0.9,
            ease: "easeOut",
            repeat: Infinity,
          }}
        />
      );
    })}
  </Box>
);

const CloseSession: React.FC = () => {
  const reduceMotion = useReducedMotion();

  const handleWhatsApp = () => window.open("https://wa.me/9361463782", "_blank");
  const handleCall = () => window.open("tel:+919361463782", "_self");

  return (
    <Box sx={styles.mainContainer}>
      <GlobalStyles
        styles={{
          "@keyframes leoBorderSpin": {
            to: { transform: "rotate(360deg)" },
          },
          "@keyframes leoPanelZoom": {
            "0%": { transform: "scale(1)" },
            "100%": { transform: "scale(1.12)" },
          },
          "@media (prefers-reduced-motion: reduce)": {
            "*": {
              animationDuration: "0.001s !important",
              animationIterationCount: "1 !important",
            },
          },
        }}
      />

      {/* Emerald-themed blurred background image & overlay (matches Login/Register) */}
      <Box sx={styles.bgImage} />
      <Box sx={styles.bgOverlay} />

      {!reduceMotion && <Embers />}
      {!reduceMotion && (
        <>
          <Burst top="16%" left="11%" color="#34d399" delay={0.2} radius={115} />
          <Burst top="22%" left="87%" color="#6ee7b7" delay={1.3} radius={105} />
          <Burst top="78%" left="9%" color="#fbbf24" delay={2.3} radius={95} />
          <Burst top="82%" left="90%" color="#10b981" delay={3.1} radius={100} />
        </>
      )}

      <Box sx={styles.contentWrapper}>
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          style={{ width: "100%", display: "flex", justifyContent: "center" }}
        >
          <Box sx={styles.cardBorder}>
            <Box sx={styles.card}>
              {/* ===== LEFT / TOP EMERALD CURVED PANEL ===== */}
              <Box sx={styles.leftPanel}>
                <Box sx={styles.leftBgZoom} />
                <Box sx={styles.leftShade} />
                <Box sx={styles.leftCurveGlow} />
                <Box sx={styles.leftBottomCutout} />

                <Box sx={styles.logoWrap}>
                  <Box sx={styles.logoCircle}>
                    <LocalFireDepartmentIcon sx={styles.logoIcon} />
                  </Box>
                  <Typography sx={styles.brandName}>Leo Royal Crackers</Typography>
                </Box>

                <Box sx={styles.greetingBlock}>
                  <Typography sx={styles.mainGreeting}>Happy Diwali!</Typography>
                  <Box sx={styles.heroRule} />
                  <Typography sx={styles.tamilGreeting}>
                    இனிய தீபாவளி நல்வாழ்த்துகள்!
                  </Typography>
                </Box>

                <Box sx={{ display: { xs: "none", md: "block" }, height: 10 }} />
              </Box>

              {/* ===== RIGHT / BOTTOM WHITE CONTENT PANEL ===== */}
              <Box sx={styles.rightPanel}>
                <Box sx={styles.topRightAccent} />
                <Box sx={styles.mobileBottomAccent} />

                <Box sx={styles.contentInner}>
                  <Typography sx={styles.statusMain}>
                    We are closed for this season
                  </Typography>
                  <Typography sx={styles.statusSub}>
                    இந்த சீசனுக்கு எங்கள் விற்பனை முடிந்தது
                  </Typography>

                  <Box sx={styles.divider} />

                  <Typography sx={styles.contactText}>
                    For more details, please contact us
                  </Typography>
                  <Typography sx={styles.contactTextTamil}>
                    மேலும் விவரங்களுக்கு எங்களைத் தொடர்பு கொள்ளவும்
                  </Typography>

                  <Typography sx={styles.phoneNumber}>9597812061</Typography>

                  {/* Buttons kept with their original colors/themes */}
                  <Box sx={styles.buttonContainer}>
                    <Button
                      variant="contained"
                      startIcon={<WhatsAppIcon sx={{ fontSize: "24px !important" }} />}
                      onClick={handleWhatsApp}
                      sx={styles.whatsappBtn}
                    >
                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", ml: 0.5 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: "0.9rem", lineHeight: 1.2 }}>
                          WhatsApp
                        </Typography>
                        <Typography sx={{ fontSize: "0.7rem", lineHeight: 1.2, opacity: 0.9 }}>
                          வாட்ஸ்அப்
                        </Typography>
                      </Box>
                    </Button>

                    <Button
                      variant="outlined"
                      startIcon={<PhoneIcon sx={{ fontSize: "20px !important" }} />}
                      onClick={handleCall}
                      sx={styles.callBtn}
                    >
                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", ml: 0.5 }}>
                        <Typography sx={{ fontWeight: 600, fontSize: "0.9rem", lineHeight: 1.2 }}>
                          Call the shop
                        </Typography>
                        <Typography sx={{ fontSize: "0.7rem", lineHeight: 1.2, opacity: 0.85 }}>
                          கடையை அழைக்க
                        </Typography>
                      </Box>
                    </Button>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </motion.div>
      </Box>
    </Box>
  );
};

const styles: Record<string, SxProps<Theme>> = {
  mainContainer: {
    minHeight: "100dvh",
    width: "100vw",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#041c14",
    boxSizing: "border-box",
    fontFamily: BODY_FONT,
  },
  bgImage: {
    position: "absolute",
    inset: 0,
    backgroundImage: `url(${bgImage})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    transform: "scale(1.06)",
    filter: "blur(4px)",
    opacity: 0.55,
  },
  bgOverlay: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(ellipse at center, rgba(16, 185, 129, 0.22) 0%, rgba(4, 28, 20, 0.88) 72%, rgba(2, 16, 11, 0.96) 100%), linear-gradient(135deg, rgba(11, 99, 66, 0.45), rgba(6, 78, 59, 0.65))",
    zIndex: 0,
  },
  contentWrapper: {
    position: "relative",
    zIndex: 2,
    width: "100%",
    display: "flex",
    justifyContent: "center",
    padding: { xs: "14px", sm: "24px" },
  },
  cardBorder: {
    position: "relative",
    width: { xs: "100%", sm: "440px", md: "780px" },
    maxWidth: "100%",
    borderRadius: "26px",
    padding: "4px",
    overflow: "hidden",
    boxShadow: "0 32px 80px rgba(0, 0, 0, 0.65), 0 0 50px rgba(16, 185, 129, 0.28)",
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-65%",
      background:
        "conic-gradient(from 0deg, rgba(16,185,129,0.18) 0%, rgba(16,185,129,0.18) 52%, #34d399 68%, #a7f3d0 80%, #10b981 92%, rgba(16,185,129,0.18) 100%)",
      animation: "leoBorderSpin 7s linear infinite",
    },
  },
  card: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: { xs: "column", md: "row" },
    width: "100%",
    minHeight: { xs: "auto", md: "440px" },
    borderRadius: "22px",
    overflow: "hidden",
    backgroundColor: "#ffffff",
  },
  leftPanel: {
    position: "relative",
    flex: { xs: "0 0 auto", md: "0 0 40%" },
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: { xs: "center", md: "space-between" },
    padding: { xs: "30px 22px 36px", md: "40px 26px 34px" },
    overflow: "hidden",
    zIndex: 2,
    borderRadius: {
      xs: "0 0 50% 50% / 0 0 26% 26%",
      md: "0 52% 52% 0 / 0 65% 65% 0",
    },
    boxShadow: {
      xs: "0 12px 24px rgba(11, 99, 66, 0.2)",
      md: "12px 0 32px rgba(11, 99, 66, 0.18)",
    },
  },
  leftBgZoom: {
    position: "absolute",
    inset: 0,
    backgroundImage: `url(${bgImage})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    animation: "leoPanelZoom 18s ease-in-out infinite alternate",
    opacity: 0.35,
  },
  leftShade: {
    position: "absolute",
    inset: 0,
    background:
      "linear-gradient(155deg, rgba(6, 78, 59, 0.94) 0%, rgba(17, 130, 84, 0.9) 55%, rgba(16, 185, 129, 0.88) 100%)",
  },
  leftCurveGlow: {
    position: "absolute",
    width: "340px",
    height: "340px",
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(255,255,255,0.16) 0%, transparent 70%)",
    top: "-90px",
    right: "-110px",
    pointerEvents: "none",
  },
  leftBottomCutout: {
    display: { xs: "none", md: "block" },
    position: "absolute",
    width: "120px",
    height: "120px",
    borderRadius: "50%",
    backgroundColor: "rgba(255,255,255,0.09)",
    bottom: "-50px",
    left: "-40px",
    pointerEvents: "none",
  },
  logoWrap: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
  },
  logoCircle: {
    width: { xs: 60, md: 68 },
    height: { xs: 60, md: 68 },
    borderRadius: "50%",
    backgroundColor: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 12px 28px rgba(4, 38, 26, 0.35), 0 0 0 4px rgba(167, 243, 208, 0.3)",
  },
  logoIcon: {
    fontSize: { xs: 33, md: 36 },
    color: "#0e6f4a",
  },
  brandName: {
    fontFamily: BODY_FONT,
    fontWeight: 700,
    fontSize: { xs: "0.96rem", md: "1.02rem" },
    letterSpacing: "0.3px",
    color: "#ecfdf5",
  },
  greetingBlock: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    mt: { xs: 2, md: 0 },
    my: { md: "auto" },
  },
  mainGreeting: {
    fontFamily: "'Rozha One', 'Georgia', serif",
    color: "#ffffff",
    fontSize: { xs: "1.9rem", sm: "2.1rem", md: "2.25rem" },
    lineHeight: 1.15,
    fontWeight: 400,
    textShadow: "0 4px 14px rgba(0, 0, 0, 0.25)",
  },
  heroRule: {
    width: 48,
    height: 3,
    borderRadius: 2,
    my: 1.4,
    background: "linear-gradient(90deg, #a7f3d0, #fbbf24)",
  },
  tamilGreeting: {
    fontFamily: BODY_FONT,
    color: "rgba(236, 253, 245, 0.92)",
    fontSize: { xs: "0.84rem", sm: "0.9rem" },
    fontWeight: 500,
  },
  rightPanel: {
    position: "relative",
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: { xs: "28px 20px 32px", sm: "32px 28px", md: "38px 36px" },
    backgroundColor: "#ffffff",
    backgroundImage:
      "radial-gradient(circle at 100% 0%, rgba(16, 185, 129, 0.08), transparent 45%), radial-gradient(circle at 0% 100%, rgba(110, 231, 183, 0.1), transparent 40%)",
    overflow: "hidden",
  },
  topRightAccent: {
    position: "absolute",
    top: "-68px",
    right: "-68px",
    width: "160px",
    height: "160px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #10b981 0%, #0b6342 100%)",
    pointerEvents: "none",
    display: { xs: "none", md: "block" },
  },
  mobileBottomAccent: {
    position: "absolute",
    bottom: "-58px",
    left: "-58px",
    width: "120px",
    height: "120px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #10b981 0%, #0b6342 100%)",
    pointerEvents: "none",
    display: { xs: "block", md: "none" },
  },
  contentInner: {
    position: "relative",
    zIndex: 1,
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  },
  statusMain: {
    fontFamily: BODY_FONT,
    color: "#0e6f4a",
    fontSize: { xs: "1.15rem", sm: "1.28rem" },
    fontWeight: 700,
    lineHeight: 1.25,
  },
  statusSub: {
    fontFamily: BODY_FONT,
    color: "#527366",
    fontSize: "0.86rem",
    mt: 0.5,
  },
  divider: {
    width: 64,
    height: 2,
    borderRadius: 2,
    my: 2.2,
    background: "linear-gradient(90deg, transparent, #a7d7c5, transparent)",
  },
  contactText: {
    fontFamily: BODY_FONT,
    color: "#1e3a2f",
    fontSize: "0.88rem",
    fontWeight: 500,
  },
  contactTextTamil: {
    fontFamily: BODY_FONT,
    color: "#527366",
    fontSize: "0.78rem",
    mt: 0.3,
  },
  phoneNumber: {
    fontFamily: BODY_FONT,
    color: "#0f2e22",
    fontSize: { xs: "1.65rem", sm: "1.85rem" },
    fontWeight: 800,
    letterSpacing: "1px",
    mt: 0.8,
    mb: 2.8,
  },
  buttonContainer: {
    width: "100%",
    display: "flex",
    flexDirection: { xs: "column", sm: "row" },
    gap: "12px",
  },
  /* Original button colors & themes preserved as requested */
  whatsappBtn: {
    flex: 1,
    textTransform: "none",
    background: "linear-gradient(135deg, #f57c00 0%, #e65100 100%)",
    color: "#ffffff",
    borderRadius: "12px",
    padding: "9px 16px",
    boxShadow: "0 8px 20px rgba(230, 81, 0, 0.32)",
    justifyContent: "center",
    "&:hover": {
      background: "linear-gradient(135deg, #fb8c00 0%, #ef6c00 100%)",
    },
  },
  callBtn: {
    flex: 1,
    textTransform: "none",
    borderColor: "rgba(15, 46, 34, 0.25)",
    color: "#0f2e22",
    borderRadius: "12px",
    padding: "9px 16px",
    justifyContent: "center",
    backgroundColor: "rgba(15, 46, 34, 0.04)",
    "&:hover": {
      backgroundColor: "rgba(15, 46, 34, 0.09)",
      borderColor: "rgba(15, 46, 34, 0.4)",
    },
  },
};

export default CloseSession;
