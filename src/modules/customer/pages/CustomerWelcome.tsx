import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Box,
  Button,
  GlobalStyles,
  InputAdornment,
  TextField,
  Typography,
  type SxProps,
  type Theme,
} from "@mui/material";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import bgImage from "../../../assets/images4.jpg";
import { StandardBursts, Embers } from "../../../components/FireworkAnimations";
import { useCustomer } from "../../../context/CustomerContext";
import {
  isValidPhoneNumber,
  normalizePhoneNumber,
} from "../../../utils/customerStorage";
import { showSuccessToast } from "../../../utils/toast";

const BODY_FONT = "'Poppins', 'Inter', 'Noto Sans Tamil', 'Segoe UI', sans-serif";

interface CustomerWelcomeProps {
  onComplete?: () => void;
}

const CustomerWelcome: React.FC<CustomerWelcomeProps> = ({ onComplete }) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { customer, updateCustomer } = useCustomer();

  const [name, setName] = useState(customer?.customerName || "");
  const [phone, setPhone] = useState(customer?.customerPhoneNumber || "");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  const validate = (): boolean => {
    const next: { name?: string; phone?: string } = {};
    const trimmedName = name.trim();
    const cleanedPhone = normalizePhoneNumber(phone);

    if (!trimmedName) {
      next.name = "Please enter your name.";
    } else if (trimmedName.length < 2) {
      next.name = "Name must be at least 2 characters.";
    }

    if (!cleanedPhone) {
      next.phone = "Please enter your phone number.";
    } else if (!isValidPhoneNumber(cleanedPhone)) {
      next.phone = "Enter a valid 10-digit phone number.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const saved = updateCustomer({
      customerName: name.trim(),
      customerPhoneNumber: normalizePhoneNumber(phone),
    });

    showSuccessToast(`Welcome, ${saved.customerName}!`);
    if (onComplete) {
      onComplete();
    } else {
      navigate("/", { replace: true });
    }
  };

  return (
    <Box sx={styles.pageWrapper}>
      <GlobalStyles
        styles={{
          "@keyframes leoBorderSpin": {
            to: { transform: "rotate(360deg)" },
          },
          "@keyframes leoPanelZoom": {
            "0%": { transform: "scale(1)" },
            "100%": { transform: "scale(1.12)" },
          },
        }}
      />

      {/* Festive background image + emerald overlay */}
      <Box sx={styles.bgImage} />
      <Box sx={styles.bgOverlay} />

      {!reduceMotion && <Embers />}
      {!reduceMotion && <StandardBursts />}

      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <Box sx={styles.cardBorder}>
          <Box sx={styles.card}>
            {/* LEFT / TOP EMERALD PANEL */}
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

              <Box sx={styles.leftContentDesktop}>
                <Typography sx={styles.welcomeTitle}>Happy Diwali!</Typography>
                <Box sx={styles.heroRule} />
                <Typography sx={styles.welcomeSubtitle}>
                  Explore factory-direct crackers,
                  <br />
                  festive combo offers &amp; quick
                  <br />
                  WhatsApp ordering.
                </Typography>
              </Box>

              <Box sx={{ display: { xs: "none", md: "block" }, height: 12 }} />
            </Box>

            {/* RIGHT / BOTTOM WHITE FORM PANEL */}
            <Box sx={styles.rightPanel}>
              <Box sx={styles.topRightAccent} />
              <Box sx={styles.mobileBottomAccent} />

              <Box
                component="form"
                onSubmit={handleSubmit}
                noValidate
                sx={styles.formInner}
              >
                <Typography sx={styles.formHeading}>Welcome</Typography>
                <Typography sx={styles.formSubHeading}>
                  Enter your details to start shopping
                </Typography>

                <Box sx={styles.inputStack}>
                  <TextField
                    fullWidth
                    placeholder="Customer Name"
                    variant="outlined"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    error={Boolean(errors.name)}
                    helperText={errors.name}
                    autoComplete="name"
                    sx={styles.pillInput}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start" sx={{ ml: 0.5, color: "#118254" }}>
                            <PersonOutlineIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />

                  <TextField
                    fullWidth
                    placeholder="Customer Phone Number"
                    variant="outlined"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => {
                      setPhone(normalizePhoneNumber(e.target.value));
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    error={Boolean(errors.phone)}
                    helperText={errors.phone}
                    autoComplete="tel"
                    sx={styles.pillInput}
                    slotProps={{
                      htmlInput: { maxLength: 10 },
                      input: {
                        startAdornment: (
                          <InputAdornment position="start" sx={{ ml: 0.5, color: "#118254" }}>
                            <PhoneOutlinedIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Box>

                <motion.div
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  style={{ display: "flex", justifyContent: "center", width: "100%", marginTop: 22 }}
                >
                  <Button
                    type="submit"
                    sx={styles.submitPillBtn}
                    endIcon={<ArrowForwardIcon />}
                  >
                    Welcome &amp; Continue
                  </Button>
                </motion.div>

                <Typography sx={styles.helperText}>
                  Saved only in your browser for quick order autofill.
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      </motion.div>
    </Box>
  );
};

const styles: Record<string, SxProps<Theme>> = {
  pageWrapper: {
    minHeight: "100dvh",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#041c14",
    padding: { xs: "14px", sm: "24px", md: "32px" },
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
  },
  cardBorder: {
    position: "relative",
    width: { xs: "100%", sm: "420px", md: "760px" },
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
    backgroundColor: "#ffffff",
    borderRadius: "22px",
    overflow: "hidden",
  },
  leftPanel: {
    position: "relative",
    flex: { xs: "0 0 auto", md: "0 0 40%" },
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: { xs: "center", md: "space-between" },
    padding: { xs: "28px 22px 32px", md: "38px 24px 32px" },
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
    width: { xs: 58, md: 68 },
    height: { xs: 58, md: 68 },
    borderRadius: "50%",
    backgroundColor: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 10px 26px rgba(0, 0, 0, 0.24)",
  },
  logoIcon: {
    fontSize: { xs: 30, md: 36 },
    color: "#ea580c",
  },
  brandName: {
    fontWeight: 800,
    fontSize: { xs: "1.05rem", md: "1.15rem" },
    color: "#ffffff",
    textAlign: "center",
  },
  leftContentDesktop: {
    position: "relative",
    zIndex: 1,
    display: { xs: "none", md: "flex" },
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    px: 1,
  },
  welcomeTitle: {
    fontSize: "1.6rem",
    fontWeight: 800,
    color: "#ffffff",
  },
  heroRule: {
    width: "44px",
    height: "3px",
    borderRadius: "2px",
    backgroundColor: "#fbbf24",
    my: 1.5,
  },
  welcomeSubtitle: {
    fontSize: "0.85rem",
    color: "rgba(255,255,255,0.92)",
    lineHeight: 1.6,
  },
  rightPanel: {
    position: "relative",
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: { xs: "30px 22px 34px", md: "40px 38px" },
    backgroundColor: "#ffffff",
    overflow: "hidden",
  },
  topRightAccent: {
    position: "absolute",
    width: "130px",
    height: "130px",
    borderRadius: "50%",
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    top: "-55px",
    right: "-55px",
    pointerEvents: "none",
  },
  mobileBottomAccent: {
    display: { xs: "block", md: "none" },
    position: "absolute",
    width: "110px",
    height: "110px",
    borderRadius: "50%",
    backgroundColor: "rgba(234, 88, 12, 0.06)",
    bottom: "-45px",
    left: "-45px",
    pointerEvents: "none",
  },
  formInner: {
    position: "relative",
    zIndex: 1,
    width: "100%",
    maxWidth: "330px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  formHeading: {
    fontSize: { xs: "1.6rem", md: "1.85rem" },
    fontWeight: 800,
    color: "#0b6342",
    textTransform: "uppercase",
    letterSpacing: "1px",
    mb: 0.4,
  },
  formSubHeading: {
    fontSize: "0.82rem",
    color: "#64748b",
    textAlign: "center",
    mb: 3,
  },
  inputStack: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    gap: 1.8,
  },
  pillInput: {
    "& .MuiOutlinedInput-root": {
      borderRadius: "999px",
      backgroundColor: "#f0fdf4",
      fontFamily: BODY_FONT,
      fontSize: "0.9rem",
      color: "#0f172a",
      "& fieldset": { borderColor: "#bbf7d0" },
      "&:hover fieldset": { borderColor: "#34d399" },
      "&.Mui-focused fieldset": { borderColor: "#118254", borderWidth: "1.5px" },
    },
    "& .MuiFormHelperText-root": {
      ml: 2,
      fontFamily: BODY_FONT,
      fontSize: "0.74rem",
    },
  },
  submitPillBtn: {
    minWidth: "220px",
    borderRadius: "999px",
    py: 1.25,
    px: 3.5,
    fontWeight: 800,
    fontSize: "0.84rem",
    letterSpacing: "0.8px",
    color: "#ffffff",
    fontFamily: BODY_FONT,
    background: "linear-gradient(135deg, #10b981 0%, #0b6342 100%)",
    boxShadow: "0 10px 22px rgba(11, 99, 66, 0.3)",
    "&:hover": {
      background: "linear-gradient(135deg, #059669 0%, #064e3b 100%)",
      boxShadow: "0 12px 26px rgba(11, 99, 66, 0.38)",
    },
  },
  helperText: {
    fontSize: "0.74rem",
    color: "#94a3b8",
    textAlign: "center",
    mt: 2,
  },
};

export default CustomerWelcome;
