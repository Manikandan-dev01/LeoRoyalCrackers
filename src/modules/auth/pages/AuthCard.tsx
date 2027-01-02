import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import bgImage from "../../../assets/images4.jpg";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import CakeOutlinedIcon from "@mui/icons-material/CakeOutlined";
import WcOutlinedIcon from "@mui/icons-material/WcOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import type { SxProps, Theme } from "@mui/material";

import {
  Box,
  Typography,
  TextField,
  Button,
  CircularProgress,
  MenuItem,
  InputAdornment,
  IconButton,
  GlobalStyles,
} from "@mui/material";
import { loginAdmin, createSignUp, getApiErrorMessage, signUpKeys } from "../services/authApi";
import { useAuth } from "../../../context/AuthContext";
import { useCustomer } from "../../../context/CustomerContext";
import { useShopStatus } from "../../../context/ShopStatusContext";
import {
  isValidPhoneNumber,
  normalizePhoneNumber,
} from "../../../utils/customerStorage";
import { showSuccessToast, showErrorToast, showWarningToast } from "../../../utils/toast";

const BODY_FONT = "'Poppins', 'Inter', 'Segoe UI', sans-serif";

export interface AuthCardProps {
  initialMode: "customer" | "login" | "signup";
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.65, ease: "easeOut" },
  },
};

/* ---------- Firework burst (emerald/mint theme) ---------- */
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

const AuthCard: React.FC<AuthCardProps> = ({ initialMode }) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const queryClient = useQueryClient();
  const { login } = useAuth();
  const { updateCustomer } = useCustomer();
  const { isShopOpen } = useShopStatus();

  const [mode, setMode] = useState<"customer" | "login" | "signup">(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Customer Welcome state (always start empty; never prefill previous entries)
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custErrors, setCustErrors] = useState<{ name?: string; phone?: string }>({});

  // Login state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // SignUp state (preserving all existing fields + Full Name & Email)
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    age: "",
    gender: "",
    password: "",
    confirmPassword: "",
  });
  const [signupError, setSignupError] = useState<string | null>(null);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const switchMode = (nextMode: "customer" | "login" | "signup") => {
    if (nextMode === mode) return;
    setSignupError(null);
    setCustErrors({});
    if (nextMode === "customer") {
      setCustName("");
      setCustPhone("");
    }
    if (nextMode === "login") {
      setLoginUsername("");
      setLoginPassword("");
      setShowLoginPassword(false);
    }
    if (nextMode === "customer") {
      setCustName("");
      setCustPhone("");
    }
    if (nextMode === "login") {
      setLoginUsername("");
      setLoginPassword("");
      setShowLoginPassword(false);
    }
    setMode(nextMode);
    // Update browser URL cleanly without remounting or refreshing the card
    const nextUrl =
      nextMode === "customer"
        ? "/welcome"
        : nextMode === "login"
          ? "/login"
          : "/admin/signup";
    window.history.replaceState(null, "", nextUrl);
  };

  const handleCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: { name?: string; phone?: string } = {};
    const trimmedName = custName.trim();
    const cleanedPhone = normalizePhoneNumber(custPhone);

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

    setCustErrors(next);
    if (Object.keys(next).length > 0) return;

    const saved = updateCustomer({
      customerName: trimmedName,
      customerPhoneNumber: cleanedPhone,
    });
    showSuccessToast(`Welcome, ${saved.customerName}!`);
    navigate("/home", { replace: true });
  };

  /* ---------- Login mutation ---------- */
  const { mutateAsync: loginMutate, isPending: isLoginLoading } = useMutation({
    mutationFn: loginAdmin,
  });

  const handleLogin = async () => {
    if (!loginUsername || !loginPassword) {
      showWarningToast("Enter username and password");
      return;
    }

    try {
      const data = await loginMutate({ username: loginUsername, password: loginPassword });

      if (data.message === "Login successful") {
        // Unified app toast style & color (same react-toastify card as all other actions)
        showSuccessToast(`Welcome ${data.user_details?.name || "Admin"}`);
        login(data.user_details, data.token ?? "");
        navigate("/admin/home", { replace: true });
      } else {
        showErrorToast(data.message || "Invalid credentials");
      }
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Invalid name or password";

      showErrorToast(errorMsg);
    }
  };

  const handleLoginKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isLoginLoading) handleLogin();
  };

  /* ---------- SignUp mutation ---------- */
  const handleInputChange = (
    e:
      | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
      | { target: { name?: string; value: unknown } }
  ) => {
    const name = e.target.name as string;
    const value = e.target.value;
    if (name) {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 180,
      spread: 90,
      origin: { y: 0.6 },
      colors: ["#10b981", "#34d399", "#6ee7b7", "#fbbf24"],
    });
  };

  const signUpMutation = useMutation({
    mutationFn: createSignUp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: signUpKeys.all });
      triggerConfetti();
      showSuccessToast("Account created successfully!");
      setSignupError(null);
      setShowSignupPassword(false);
      setShowConfirm(false);
      setFormData({
        fullName: "",
        username: "",
        email: "",
        age: "",
        gender: "",
        password: "",
        confirmPassword: "",
      });
    },
    onError: (err) => {
      setSignupError(getApiErrorMessage(err));
    },
  });

  const isSignupLoading = signUpMutation.isPending;

  const handleSignUpSubmit = () => {
    setSignupError(null);

    const fullName = formData.fullName.trim();
    const username = formData.username.trim();
    const email = formData.email.trim();

    if (
      !fullName ||
      !username ||
      !email ||
      !formData.age ||
      !formData.gender ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setSignupError("Please fill out all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSignupError("Please enter a valid email address.");
      return;
    }

    if (formData.password.length < 6) {
      setSignupError("Password must be at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setSignupError("Passwords do not match.");
      return;
    }

    signUpMutation.mutate({
      name: fullName,
      username,
      email,
      age: Number(formData.age),
      gender: formData.gender,
      password: formData.password,
      confirmpassword: formData.confirmPassword,
    });
  };

  const startIcon = (icon: React.ReactNode) => ({
    startAdornment: (
      <InputAdornment position="start" sx={{ ml: 0.5, color: "#118254" }}>
        {icon}
      </InputAdornment>
    ),
  });

  const eyeToggle = (visible: boolean, toggle: () => void, label: string) => ({
    endAdornment: (
      <InputAdornment position="end">
        <IconButton
          aria-label={label}
          onClick={toggle}
          edge="end"
          size="small"
          sx={{ color: "#118254", mr: 0.3 }}
        >
          {visible ? (
            <VisibilityOffOutlinedIcon fontSize="small" />
          ) : (
            <VisibilityOutlinedIcon fontSize="small" />
          )}
        </IconButton>
      </InputAdornment>
    ),
  });

  const isLogin = mode === "login";
  const isCustomer = mode === "customer";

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
          "@media (prefers-reduced-motion: reduce)": {
            "*": {
              animationDuration: "0.001s !important",
              animationIterationCount: "1 !important",
            },
          },
        }}
      />

      {/* Persistent blurred background image + emerald overlay */}
      <Box sx={styles.bgImage} />
      <Box sx={styles.bgOverlay} />

      {/* Persistent rising embers + firework bursts */}
      {!reduceMotion && <Embers />}
      {!reduceMotion && (
        <>
          <Burst top="16%" left="11%" color="#34d399" delay={0.2} radius={115} />
          <Burst top="22%" left="87%" color="#6ee7b7" delay={1.3} radius={105} />
          <Burst top="78%" left="9%" color="#fbbf24" delay={2.3} radius={95} />
          <Burst top="82%" left="90%" color="#10b981" delay={3.1} radius={100} />
        </>
      )}

      {/* Single persistent card with animated emerald border */}
      <motion.div
        variants={cardVariants}
        initial="hidden"
        animate="visible"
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
            {/* ===== LEFT / TOP EMERALD CURVED PANEL ===== */}
            <Box sx={styles.leftPanel}>
              <Box sx={styles.leftBgZoom} />
              <Box sx={styles.leftShade} />
              <Box sx={styles.leftCurveGlow} />
              <Box sx={styles.leftBottomCutout} />

              {/* Brand Logo Circle */}
              <Box sx={styles.logoWrap}>
                <Box sx={styles.logoCircle}>
                  <LocalFireDepartmentIcon sx={styles.logoIcon} />
                </Box>
                <Typography sx={styles.brandName}>Leo Royal Crackers</Typography>
              </Box>

              {/* Desktop Animated Welcome Copy & Toggle Pill Button */}
              <Box sx={styles.leftContentDesktop}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
                  >
                    <Typography sx={styles.welcomeTitle}>
                      {isCustomer
                        ? "Happy Diwali!"
                        : isLogin
                          ? "Welcome Back!"
                          : "Hello, Friend!"}
                    </Typography>
                    <Box sx={styles.heroRule} />
                    <Typography sx={styles.welcomeSubtitle}>
                      {isCustomer ? (
                        <>
                          Explore factory-direct crackers,
                          <br />
                          festive combo offers &amp; quick
                          <br />
                          WhatsApp ordering.
                        </>
                      ) : isLogin ? (
                        <>
                          Admin portal sign in only.
                          <br />
                          Shopping as a customer?
                        </>
                      ) : (
                        <>
                          Create an authorized admin account
                          <br />
                          to manage orders and products
                        </>
                      )}
                    </Typography>

                    {(isCustomer || isLogin) && (
                      <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                        <Button
                          variant="outlined"
                          startIcon={
                            isCustomer ? (
                              <AdminPanelSettingsOutlinedIcon fontSize="small" />
                            ) : undefined
                          }
                          onClick={() => switchMode(isCustomer ? "login" : "customer")}
                          sx={styles.outlinePillBtn}
                        >
                          {isCustomer ? "ADMIN" : "CUSTOMER"}
                        </Button>
                      </motion.div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </Box>

              {/* Spacer to keep vertical balance after removing bottom links */}
              <Box sx={{ display: { xs: "none", md: "block" }, height: 12 }} />

              {/* Mobile-only ADMIN / CUSTOMER switch button */}
              {(isCustomer || isLogin) && (
                <Box
                  sx={{
                    position: "relative",
                    zIndex: 2,
                    display: { xs: "flex", md: "none" },
                    justifyContent: "center",
                    mt: 1.8,
                  }}
                >
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={
                      isCustomer ? (
                        <AdminPanelSettingsOutlinedIcon fontSize="small" />
                      ) : undefined
                    }
                    onClick={() => switchMode(isCustomer ? "login" : "customer")}
                    sx={{
                      ...styles.outlinePillBtn,
                      py: 0.65,
                      px: 2.6,
                      fontSize: "0.74rem",
                    }}
                  >
                    {isCustomer ? "ADMIN" : "CUSTOMER"}
                  </Button>
                </Box>
              )}
            </Box>

            {/* ===== RIGHT / BOTTOM WHITE FORM PANEL ===== */}
            <Box sx={styles.rightPanel}>
              <Box sx={styles.topRightAccent} />
              <Box sx={styles.mobileBottomAccent} />

              <AnimatePresence mode="wait">
                {isCustomer ? (
                  <motion.div
                    key="customer-form"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    style={{
                      position: "relative",
                      zIndex: 1,
                      width: "100%",
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <Box
                      component="form"
                      onSubmit={handleCustomerSubmit}
                      noValidate
                      sx={{ ...styles.formInner, maxWidth: "330px" }}
                    >
                      {isShopOpen === false && (
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.3, ease: "easeOut" }}
                          style={{ width: "100%", maxWidth: "310px", marginBottom: "14px" }}
                        >
                          <Box
                            sx={{
                              position: "relative",
                              width: "100%",
                              px: 1.4,
                              py: 0.95,
                              borderRadius: "14px",
                              background:
                                "linear-gradient(120deg, #fff1f2 0%, #ffe4e6 45%, #fff7ed 100%)",
                              border: "1px solid #fda4af",
                              borderLeft: "4px solid #e11d48",
                              display: "flex",
                              alignItems: "center",
                              gap: 1.2,
                              boxShadow:
                                "0 10px 22px -6px rgba(225, 29, 72, 0.22), inset 0 1px 0 rgba(255,255,255,0.85)",
                              boxSizing: "border-box",
                              overflow: "hidden",
                            }}
                          >
                            {/* Soft glow circle accent */}
                            <Box
                              sx={{
                                position: "absolute",
                                top: -18,
                                right: -14,
                                width: 64,
                                height: 64,
                                borderRadius: "50%",
                                background:
                                  "radial-gradient(circle, rgba(251, 113, 133, 0.28) 0%, transparent 70%)",
                                pointerEvents: "none",
                              }}
                            />

                            {/* Icon with halo ring */}
                            <Box
                              sx={{
                                position: "relative",
                                width: 32,
                                height: 32,
                                borderRadius: "10px",
                                background: "linear-gradient(135deg, #fb7185 0%, #e11d48 100%)",
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                boxShadow:
                                  "0 4px 10px rgba(225, 29, 72, 0.3), 0 0 0 3px rgba(251, 113, 133, 0.22)",
                              }}
                            >
                              <StorefrontOutlinedIcon sx={{ fontSize: 17 }} />
                            </Box>

                            {/* Text hierarchy */}
                            <Box sx={{ textAlign: "left", flex: 1, minWidth: 0, position: "relative" }}>
                              <Typography
                                sx={{
                                  fontSize: "0.74rem",
                                  fontWeight: 800,
                                  color: "#9f1239",
                                  letterSpacing: "0.25px",
                                  lineHeight: 1.2,
                                  fontFamily: BODY_FONT,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                Shop Closed
                              </Typography>
                              <Typography
                                sx={{
                                  fontSize: "0.68rem",
                                  fontWeight: 500,
                                  color: "#9a3412",
                                  lineHeight: 1.3,
                                  mt: 0.15,
                                  fontFamily: BODY_FONT,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                Please check back soon!
                              </Typography>
                            </Box>

                            {/* Live pulsing status pill */}
                            <Box
                              sx={{
                                position: "relative",
                                px: 0.9,
                                py: 0.35,
                                borderRadius: "999px",
                                bgcolor: "#e11d48",
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                gap: 0.5,
                                flexShrink: 0,
                                boxShadow: "0 3px 8px rgba(225, 29, 72, 0.3)",
                              }}
                            >
                              <motion.span
                                animate={{ opacity: [1, 0.3, 1], scale: [1, 1.25, 1] }}
                                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  backgroundColor: "#ffffff",
                                  display: "inline-block",
                                }}
                              />
                              <Typography
                                sx={{
                                  fontSize: "0.58rem",
                                  fontWeight: 800,
                                  letterSpacing: "0.5px",
                                  lineHeight: 1,
                                  fontFamily: BODY_FONT,
                                }}
                              >
                                OFF
                              </Typography>
                            </Box>
                          </Box>
                        </motion.div>
                      )}

                      <Typography sx={styles.formHeading}>welcome</Typography>
                      <Typography sx={styles.formSubHeading}>
                        Enter your details to start shopping
                      </Typography>

                      <Box sx={styles.inputStack}>
                        <TextField
                          fullWidth
                          placeholder="Customer Name"
                          name="customer_entry_name"
                          variant="outlined"
                          value={custName}
                          onChange={(e) => {
                            setCustName(e.target.value);
                            if (custErrors.name) {
                              setCustErrors((prev) => ({ ...prev, name: undefined }));
                            }
                          }}
                          error={Boolean(custErrors.name)}
                          helperText={custErrors.name}
                          autoComplete="off"
                          sx={styles.pillInput}
                          slotProps={{ input: startIcon(<PersonOutlineIcon fontSize="small" />) }}
                        />

                        <TextField
                          fullWidth
                          placeholder="Customer Phone Number"
                          name="customer_entry_phone"
                          type="tel"
                          inputMode="numeric"
                          variant="outlined"
                          value={custPhone}
                          onChange={(e) => {
                            setCustPhone(normalizePhoneNumber(e.target.value));
                            if (custErrors.phone) {
                              setCustErrors((prev) => ({ ...prev, phone: undefined }));
                            }
                          }}
                          error={Boolean(custErrors.phone)}
                          helperText={custErrors.phone}
                          autoComplete="off"
                          sx={styles.pillInput}
                          slotProps={{
                            htmlInput: { maxLength: 10 },
                            input: startIcon(<PhoneOutlinedIcon fontSize="small" />),
                          }}
                        />
                      </Box>

                      <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        style={{ display: "flex", justifyContent: "center", marginTop: "22px" }}
                      >
                        <Button
                          type="submit"
                          sx={{ ...styles.submitPillBtn, minWidth: "220px" }}
                          endIcon={<ArrowForwardIcon />}
                        >
                          WELCOME &amp; CONTINUE
                        </Button>
                      </motion.div>

                      <Typography sx={styles.helperText}>
                        Saved only in your browser for quick order autofill.
                      </Typography>
                    </Box>
                  </motion.div>
                ) : isLogin ? (
                  <motion.div
                    key="login-form"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.26, ease: "easeOut" }}
                    style={{
                      position: "relative",
                      zIndex: 1,
                      width: "100%",
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <Box sx={{ ...styles.formInner, maxWidth: "310px" }}>
                      <Typography sx={styles.formHeading}>welcome</Typography>
                      <Typography sx={styles.formSubHeading}>
                        Login in to your account to continue
                      </Typography>

                      <Box sx={styles.inputStack}>
                        <TextField
                          fullWidth
                          placeholder="Username"
                          name="admin_entry_user"
                          variant="outlined"
                          value={loginUsername}
                          onChange={(e) => setLoginUsername(e.target.value)}
                          onKeyDown={handleLoginKeyDown}
                          autoComplete="off"
                          sx={styles.pillInput}
                          slotProps={{ input: startIcon(<PersonOutlineIcon fontSize="small" />) }}
                        />

                        <TextField
                          fullWidth
                          placeholder="Password"
                          name="admin_entry_pass"
                          type={showLoginPassword ? "text" : "password"}
                          variant="outlined"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          onKeyDown={handleLoginKeyDown}
                          autoComplete="new-password"
                          sx={styles.pillInput}
                          slotProps={{
                            input: {
                              ...startIcon(<LockOutlinedIcon fontSize="small" />),
                              ...eyeToggle(
                                showLoginPassword,
                                () => setShowLoginPassword((s) => !s),
                                "Toggle password visibility"
                              ),
                            },
                          }}
                        />
                      </Box>

                      <Typography sx={styles.helperText}>
                        Admin portal access only
                      </Typography>

                      <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        style={{ display: "flex", justifyContent: "center" }}
                      >
                        <Button
                          sx={styles.submitPillBtn}
                          onClick={handleLogin}
                          disabled={isLoginLoading}
                        >
                          {isLoginLoading ? (
                            <CircularProgress size={20} color="inherit" />
                          ) : (
                            "LOG IN"
                          )}
                        </Button>
                      </motion.div>
                    </Box>
                  </motion.div>
                ) : (
                  <motion.div
                    key="signup-form"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.26, ease: "easeOut" }}
                    style={{
                      position: "relative",
                      zIndex: 1,
                      width: "100%",
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <Box sx={{ ...styles.formInner, maxWidth: "390px" }}>
                      <Typography sx={styles.formHeading}>create account</Typography>
                      <Typography sx={styles.formSubHeading}>
                        Fill in your details to get started
                      </Typography>

                      <Box sx={styles.formGrid}>
                        <Box sx={{ gridColumn: "1 / -1" }}>
                          <TextField
                            fullWidth
                            placeholder="Full Name"
                            name="fullName"
                            variant="outlined"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            autoComplete="name"
                            sx={styles.pillInput}
                            slotProps={{ input: startIcon(<BadgeOutlinedIcon fontSize="small" />) }}
                          />
                        </Box>

                        <TextField
                          fullWidth
                          placeholder="Username"
                          name="username"
                          variant="outlined"
                          value={formData.username}
                          onChange={handleInputChange}
                          autoComplete="off"
                          sx={styles.pillInput}
                          slotProps={{ input: startIcon(<PersonOutlineIcon fontSize="small" />) }}
                        />

                        <TextField
                          fullWidth
                          placeholder="Email"
                          name="email"
                          type="email"
                          variant="outlined"
                          value={formData.email}
                          onChange={handleInputChange}
                          autoComplete="email"
                          sx={styles.pillInput}
                          slotProps={{ input: startIcon(<EmailOutlinedIcon fontSize="small" />) }}
                        />

                        <TextField
                          fullWidth
                          placeholder="Age"
                          name="age"
                          type="number"
                          variant="outlined"
                          value={formData.age}
                          onChange={handleInputChange}
                          sx={styles.pillInput}
                          slotProps={{ input: startIcon(<CakeOutlinedIcon fontSize="small" />) }}
                        />

                        <TextField
                          fullWidth
                          select
                          name="gender"
                          variant="outlined"
                          value={formData.gender}
                          onChange={handleInputChange}
                          sx={styles.pillInput}
                          slotProps={{
                            input: startIcon(<WcOutlinedIcon fontSize="small" />),
                            select: {
                              displayEmpty: true,
                              MenuProps: { slotProps: { paper: { sx: styles.menuPaper } } },
                              renderValue: (selected: unknown) => {
                                if (!selected) {
                                  return (
                                    <span style={{ color: "#3f6e5a", opacity: 0.9 }}>
                                      Gender
                                    </span>
                                  );
                                }
                                return selected as string;
                              },
                            },
                          }}
                        >
                          <MenuItem value="" disabled>
                            Gender
                          </MenuItem>
                          <MenuItem value="Male">Male</MenuItem>
                          <MenuItem value="Female">Female</MenuItem>
                          <MenuItem value="Other">Other</MenuItem>
                        </TextField>

                        <TextField
                          fullWidth
                          placeholder="Password"
                          name="password"
                          type={showSignupPassword ? "text" : "password"}
                          variant="outlined"
                          value={formData.password}
                          onChange={handleInputChange}
                          autoComplete="new-password"
                          sx={styles.pillInput}
                          slotProps={{
                            input: {
                              ...startIcon(<LockOutlinedIcon fontSize="small" />),
                              ...eyeToggle(
                                showSignupPassword,
                                () => setShowSignupPassword((s) => !s),
                                "Toggle password visibility"
                              ),
                            },
                          }}
                        />

                        <TextField
                          fullWidth
                          placeholder="Confirm Password"
                          name="confirmPassword"
                          type={showConfirm ? "text" : "password"}
                          variant="outlined"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          autoComplete="new-password"
                          sx={styles.pillInput}
                          slotProps={{
                            input: {
                              ...startIcon(<LockOutlinedIcon fontSize="small" />),
                              ...eyeToggle(
                                showConfirm,
                                () => setShowConfirm((s) => !s),
                                "Toggle confirm password visibility"
                              ),
                            },
                          }}
                        />
                      </Box>

                      {signupError && <Typography sx={styles.errorText}>{signupError}</Typography>}

                      <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        style={{ display: "flex", justifyContent: "center", marginTop: "22px" }}
                      >
                        <Button
                          sx={styles.submitPillBtn}
                          onClick={handleSignUpSubmit}
                          disabled={isSignupLoading}
                        >
                          {isSignupLoading ? (
                            <CircularProgress size={20} color="inherit" />
                          ) : (
                            "SIGN UP"
                          )}
                        </Button>
                      </motion.div>
                    </Box>
                  </motion.div>
                )}
              </AnimatePresence>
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
    width: { xs: "100%", sm: "410px", md: "780px" },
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
    minHeight: { xs: "auto", md: "490px" },
    backgroundColor: "#ffffff",
    borderRadius: "22px",
    overflow: "hidden",
  },
  leftPanel: {
    position: "relative",
    flex: { xs: "0 0 auto", md: "0 0 38%" },
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: { xs: "center", md: "space-between" },
    padding: { xs: "28px 22px 34px", md: "38px 24px 32px" },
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
    width: "360px",
    height: "360px",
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
    mt: { xs: 0, md: 1 },
  },
  logoCircle: {
    width: { xs: 60, md: 72 },
    height: { xs: 60, md: 72 },
    borderRadius: "50%",
    backgroundColor: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 12px 28px rgba(4, 38, 26, 0.35), 0 0 0 4px rgba(167, 243, 208, 0.3)",
  },
  logoIcon: {
    fontSize: { xs: 33, md: 38 },
    color: "#0e6f4a",
  },
  brandName: {
    fontFamily: BODY_FONT,
    fontWeight: 700,
    fontSize: { xs: "0.96rem", md: "1.05rem" },
    letterSpacing: "0.3px",
    color: "#ecfdf5",
  },
  leftContentDesktop: {
    position: "relative",
    zIndex: 1,
    display: { xs: "none", md: "flex" },
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    px: 1,
    my: "auto",
  },
  welcomeTitle: {
    fontFamily: BODY_FONT,
    fontWeight: 700,
    fontSize: "2.05rem",
    lineHeight: 1.2,
    color: "#ffffff",
    mb: 1,
  },
  heroRule: {
    width: 48,
    height: 3,
    borderRadius: 2,
    mb: 1.8,
    background: "linear-gradient(90deg, #a7f3d0, #fbbf24)",
  },
  welcomeSubtitle: {
    fontFamily: BODY_FONT,
    fontSize: "0.86rem",
    lineHeight: 1.65,
    color: "rgba(236, 253, 245, 0.9)",
    mb: 3.5,
  },
  outlinePillBtn: {
    borderRadius: "999px",
    border: "1.5px solid rgba(255, 255, 255, 0.88)",
    color: "#ffffff",
    fontFamily: BODY_FONT,
    fontWeight: 600,
    fontSize: "0.78rem",
    letterSpacing: "1.3px",
    px: 5.5,
    py: 1.15,
    textTransform: "uppercase",
    transition: "all 0.25s ease",
    "&:hover": {
      backgroundColor: "#ffffff",
      color: "#0b6342",
      borderColor: "#ffffff",
      boxShadow: "0 10px 24px rgba(0, 0, 0, 0.22)",
    },
  },
  rightPanel: {
    position: "relative",
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: { xs: "28px 20px 32px", sm: "32px 26px", md: "36px 34px" },
    backgroundColor: "#ffffff",
    backgroundImage:
      "radial-gradient(circle at 100% 0%, rgba(16, 185, 129, 0.08), transparent 45%), radial-gradient(circle at 0% 100%, rgba(110, 231, 183, 0.1), transparent 40%)",
    overflow: "hidden",
  },
  topRightAccent: {
    position: "absolute",
    top: "-68px",
    right: "-68px",
    width: "165px",
    height: "165px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #10b981 0%, #0b6342 100%)",
    pointerEvents: "none",
    display: { xs: "none", md: "block" },
  },
  mobileBottomAccent: {
    position: "absolute",
    bottom: "-58px",
    left: "-58px",
    width: "124px",
    height: "124px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #10b981 0%, #0b6342 100%)",
    pointerEvents: "none",
    display: { xs: "block", md: "none" },
  },
  formInner: {
    position: "relative",
    zIndex: 1,
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  formHeading: {
    fontFamily: BODY_FONT,
    fontWeight: 700,
    fontSize: { xs: "1.85rem", md: "2.25rem" },
    color: "#0e6f4a",
    letterSpacing: "-0.4px",
    textTransform: "lowercase",
    lineHeight: 1.1,
    mb: 0.7,
  },
  formSubHeading: {
    fontFamily: BODY_FONT,
    fontSize: "0.84rem",
    color: "#527366",
    textAlign: "center",
    mb: 3.1,
  },
  inputStack: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  formGrid: {
    width: "100%",
    display: "grid",
    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
    columnGap: "14px",
    rowGap: "14px",
  },
  pillInput: {
    "& .MuiOutlinedInput-root": {
      borderRadius: "999px",
      backgroundColor: "#cbe9dd",
      fontFamily: BODY_FONT,
      fontSize: "0.9rem",
      color: "#0f2e22",
      transition: "all 0.25s ease",
      "& fieldset": {
        border: "1.5px solid transparent",
      },
      "&:hover": {
        backgroundColor: "#bfe4d5",
      },
      "&.Mui-focused": {
        backgroundColor: "#eaf8f2",
        boxShadow: "0 0 0 4px rgba(16, 185, 129, 0.2)",
        "& fieldset": {
          borderColor: "#10b981",
        },
      },
      "& input": {
        padding: "12.5px 14px 12.5px 4px",
        fontFamily: BODY_FONT,
        color: "#0f2e22",
        "&::placeholder": {
          color: "#3f6e5a",
          opacity: 0.9,
        },
        "&:-webkit-autofill": {
          WebkitBoxShadow: "0 0 0 100px #cbe9dd inset",
          WebkitTextFillColor: "#0f2e22",
          borderRadius: "999px",
        },
      },
      "& .MuiSelect-select": {
        padding: "12.5px 14px 12.5px 4px",
        fontFamily: BODY_FONT,
        fontSize: "0.9rem",
        color: "#0f2e22",
      },
      "& .MuiSvgIcon-root": {
        color: "#118254",
      },
    },
  },
  menuPaper: {
    mt: 0.5,
    borderRadius: "14px",
    background: "#ffffff",
    border: "1px solid #cbe9dd",
    boxShadow: "0 12px 28px rgba(11, 99, 66, 0.16)",
    color: "#0f2e22",
    "& .MuiMenuItem-root": {
      fontFamily: BODY_FONT,
      fontSize: "0.9rem",
      "&:hover": { backgroundColor: "#e6f6ef" },
      "&.Mui-selected": { backgroundColor: "#cbe9dd" },
    },
  },
  errorText: {
    width: "100%",
    mt: 1.8,
    color: "#b91c1c",
    fontFamily: BODY_FONT,
    fontSize: "0.82rem",
    textAlign: "center",
    fontWeight: 500,
    padding: "8px 14px",
    borderRadius: "999px",
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
  },
  helperText: {
    fontFamily: BODY_FONT,
    fontSize: "0.76rem",
    color: "#527366",
    mt: 1.8,
    mb: 2.5,
    fontWeight: 500,
  },
  submitPillBtn: {
    minWidth: "184px",
    height: "46px",
    borderRadius: "999px",
    background: "linear-gradient(135deg, #10b981 0%, #0e6f4a 100%)",
    color: "#ffffff",
    fontFamily: BODY_FONT,
    fontWeight: 700,
    fontSize: "0.86rem",
    letterSpacing: "1.1px",
    textTransform: "uppercase",
    boxShadow: "0 10px 24px rgba(16, 185, 129, 0.4)",
    position: "relative",
    overflow: "hidden",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    "&::after": {
      content: '""',
      position: "absolute",
      top: 0,
      left: "-60%",
      width: "40%",
      height: "100%",
      background:
        "linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.45), transparent)",
      transform: "skewX(-20deg)",
      transition: "left 0.7s ease",
    },
    "&:hover::after": { left: "130%" },
    "&:hover": {
      background: "linear-gradient(135deg, #059669 0%, #0b6342 100%)",
      boxShadow: "0 14px 30px rgba(16, 185, 129, 0.5)",
      transform: "translateY(-1px)",
    },
    "&.Mui-disabled": {
      color: "#ffffff",
      opacity: 0.72,
    },
  },
  switchText: {
    fontFamily: BODY_FONT,
    fontSize: "0.82rem",
    color: "#527366",
    mt: 2.3,
  },
  switchLink: {
    color: "#0e6f4a",
    fontWeight: 700,
    cursor: "pointer",
    textDecoration: "underline",
    textUnderlineOffset: "3px",
    "&:hover": {
      color: "#10b981",
    },
  },
};

export default AuthCard;
