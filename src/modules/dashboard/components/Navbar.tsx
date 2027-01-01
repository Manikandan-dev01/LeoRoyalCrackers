import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import MenuIcon from '@mui/icons-material/Menu';
import Switch from '@mui/material/Switch';
import { styled } from '@mui/material/styles';

import Badge from '@mui/material/Badge';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import useIsMobile from "../../../hooks/useIsMobile";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../context/LanguageContext";
import { useCustomer } from "../../../context/CustomerContext";
import { useShopStatus } from "../../../context/ShopStatusContext";
import CustomerSidebar from "../../customer/components/CustomerSidebar";
import {
  isValidPhoneNumber,
  normalizePhoneNumber,
} from "../../../utils/customerStorage";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Menu,
  TextField,
  Box,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import { fetchShopStatus, updateShopStatus } from "../../auth/services/authApi";
import { fetchPendingCustomers } from "../../customers/services/customersApi";
import { showSuccessToast, showErrorToast, showInfoToast } from "../../../utils/toast";



// Stylish Custom Toggle Switch
const ActiveSwitch = styled(Switch)(({ theme }) => ({
  width: 44,
  height: 24,
  padding: 0,
  display: 'flex',
  '& .MuiSwitch-switchBase': {
    padding: 2,
    '&.Mui-checked': {
      transform: 'translateX(20px)',
      color: '#fff',
      '& + .MuiSwitch-track': {
        opacity: 1,
        backgroundColor: '#10b981',
      },
    },
  },
  '& .MuiSwitch-thumb': {
    width: 20,
    height: 20,
    borderRadius: 10,
    boxShadow: '0 2px 4px 0 rgb(0 35 11 / 20%)',
  },
  '& .MuiSwitch-track': {
    borderRadius: 12,
    opacity: 1,
    backgroundColor: '#ef4444',
    boxSizing: 'border-box',
  },
}));

interface NavbarProps {
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  pendingCount?: number;
}

export default function Navbar({
  sidebarOpen = false,
  onToggleSidebar = () => { },
  pendingCount = 0
}: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { isAdmin, logout } = useAuth();
  const { isTamil, toggleLanguage, t } = useLanguage();
  const { customer, updateCustomer } = useCustomer();
  const { isShopOpen, shopId: ctxShopId, setShopOpenLocal } = useShopStatus();

  const [customerMenuAnchor, setCustomerMenuAnchor] = useState<null | HTMLElement>(null);
  const [customerSidebarOpen, setCustomerSidebarOpen] = useState(false);
  const [internalAdminSidebarOpen, setInternalAdminSidebarOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editErrors, setEditErrors] = useState<{ name?: string; phone?: string }>({});

  const openEditProfile = () => {
    setCustomerMenuAnchor(null);
    setEditName(customer?.customerName || "");
    setEditPhone(customer?.customerPhoneNumber || "");
    setEditErrors({});
    setEditProfileOpen(true);
  };

  const handleSaveProfile = () => {
    const next: { name?: string; phone?: string } = {};
    const trimmed = editName.trim();
    const cleaned = normalizePhoneNumber(editPhone);
    if (!trimmed || trimmed.length < 2) next.name = "Enter a valid name (min 2 chars).";
    if (!isValidPhoneNumber(cleaned)) next.phone = "Enter a valid 10-digit phone number.";
    setEditErrors(next);
    if (Object.keys(next).length > 0) return;
    updateCustomer({ customerName: trimmed, customerPhoneNumber: cleaned });
    setEditProfileOpen(false);
    showSuccessToast("Profile updated!");
  };

  const [isActive, setIsActive] = useState(true);
  const [shopId, setShopId] = useState<number | null>(null); // புதிதாக சேர்க்கப்பட்டது
  const [globalCount, setGlobalCount] = useState(pendingCount);

  useEffect(() => {
    if (pendingCount > 0) {
      setGlobalCount(pendingCount);
    }
  }, [pendingCount]);

  const path = location.pathname.toLowerCase();
  const isProductDetails = path.includes("productdetails");
  const isCustomer = path.includes("customer");
  const isAddOffers = path.includes("addoffers");
  const isInvoice = path.includes("invoice");
  const isAbout = path.includes("about");
  const isAdminAbout = path.startsWith("/admin/about");
  const isAdminSignup = path.startsWith("/admin/signup");

  const isDetailsPage = isProductDetails || isCustomer || isAddOffers || isInvoice || isAdminAbout || isAdminSignup;
  const isAdminRoute = path.startsWith("/admin") || isDetailsPage;
  const isCustomerView = !isAdminRoute;

  const isAdminSidebarOpen = isDetailsPage ? internalAdminSidebarOpen : sidebarOpen;
  const toggleAdminSidebar = isDetailsPage
    ? () => setInternalAdminSidebarOpen((prev) => !prev)
    : onToggleSidebar;
  const openAdminSidebar = () => {
    if (isDetailsPage) {
      setInternalAdminSidebarOpen(true);
    } else if (!sidebarOpen) {
      onToggleSidebar();
    }
  };

  useEffect(() => {
    if (!isAdmin || !isAdminRoute) return;
    const getShopStatus = async () => {
      try {
        const data = await fetchShopStatus();
        if (data && data.length > 0) {
          const currentShop = data[0];
          setShopId(currentShop.id || null);
          setIsActive(currentShop.ShopFlag === 1);
        }
      } catch (error) {
        console.error("Error fetching shop status:", error);
      }
    };
    const getCount = async () => {
      try {
        const data = await fetchPendingCustomers();
        const uniqueOrders = new Set(data.map((item: { customer_uid: string }) => item.customer_uid));
        setGlobalCount(uniqueOrders.size);
      } catch (error) {
        console.error("Error fetching count:", error);
      }
    };
    getShopStatus();
    getCount();
  }, [isAdmin, isAdminRoute]);

  const handleLogout = () => {
    logout();
    showInfoToast("Logged out successfully.");
    navigate("/admin/login", { replace: true });
  };

  const handleGoHome = () => {
    if (isAdmin && isAdminRoute) {
      navigate("/admin/home");
    } else {
      navigate("/");
    }
  };

  useEffect(() => {
    if (typeof isShopOpen === "boolean") {
      setIsActive(isShopOpen);
    }
    if (ctxShopId !== null) {
      setShopId(ctxShopId);
    }
  }, [isShopOpen, ctxShopId]);

  const handleToggle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.checked;
    setIsActive(newValue);

    // DB Update: 1 for Active, 0 for Closed
    if (shopId !== null) {
      try {
        await updateShopStatus(shopId, newValue ? 1 : 0);
        // Broadcast immediately to Customer screens (same tab & other tabs) without page refresh
        setShopOpenLocal(newValue, shopId);

        // --- Success Toast ---
        showSuccessToast(`Shop is now ${newValue ? "Active" : "Closed"}!`, {
          position: "top-right",
          autoClose: 3000,
        });

      } catch (error) {
        console.error("Error updating shop status:", error);
        setIsActive(!newValue);

        // --- Error Toast ---
        showErrorToast("Failed to update shop status. Try again!", {
          position: "top-right",
          autoClose: 3000,
        });
      }
    }

    // முன்பு இங்கிருந்த `if (!newValue) { navigate("/CloseSession"); }` நீக்கப்பட்டுவிட்டது.
  };

  const iconButtonStyle: React.CSSProperties = {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    cursor: "pointer",
    padding: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#0f172a",
    borderRadius: "10px",
    transition: "all 0.2s ease",
  };

  const brandGradient: React.CSSProperties = {
    background: "linear-gradient(45deg, #facc15, #f97316, #e11d48)",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    color: "transparent",
    fontFamily: "'Arial Black', Impact, sans-serif",
    fontWeight: 900,
    fontStyle: "italic",
    textTransform: "uppercase",
    whiteSpace: "nowrap",
    display: "inline-block",
    paddingRight: "6px",
  };

  return (
    <>
      <nav
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          marginLeft: "0",
          padding: isMobile ? "0 8px" : "0 20px",
          height: "60px",
          boxSizing: "border-box",
          zIndex: 1100,
          background: "#fbfdfe",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          transition: "margin-left 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), width 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
          boxShadow: "0 1px 8px rgba(15,23,42,0.08)",
        }}
      >
        {/* Left Side: 3-line Menu Icon (all Admin & Customer screens) + Logo Text */}
        <div style={{ display: "flex", alignItems: "center", gap: isMobile ? "4px" : "16px", minWidth: "0", flexShrink: 0 }}>
          {isAdmin && isAdminRoute ? (
            <button
              onClick={toggleAdminSidebar}
              style={{
                ...iconButtonStyle,
                padding: isMobile ? "6px" : "8px",
                visibility: isAdminSidebarOpen && !isMobile ? "hidden" : "visible",
                opacity: isAdminSidebarOpen && !isMobile ? 0 : 1,
              }}
              aria-label="Toggle menu"
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#f1f5f9";
                if (!isMobile && !isAdminSidebarOpen) openAdminSidebar();
              }}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#ffffff")}
            >
              <MenuIcon style={{ fontSize: isMobile ? "18px" : "22px" }} />
            </button>
          ) : isCustomerView ? (
            <button
              onClick={() => setCustomerSidebarOpen((prev) => !prev)}
              style={{
                ...iconButtonStyle,
                padding: isMobile ? "6px" : "8px",
              }}
              aria-label="Toggle customer menu"
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#fff7ed";
                if (!isMobile && !customerSidebarOpen) setCustomerSidebarOpen(true);
              }}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#ffffff")}
            >
              <MenuIcon style={{ fontSize: isMobile ? "18px" : "22px" }} />
            </button>
          ) : null}

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: isMobile ? "0px" : "2px",
            marginLeft: isMobile ? "2px" : "8px",
            paddingRight: isMobile ? "2px" : "10px",
            whiteSpace: "nowrap",
          }}>
            {/* LEO big, ROYAL small below it */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
              <span style={{
                ...brandGradient,
                fontSize: isMobile ? "15px" : "26px",
                letterSpacing: isMobile ? "0px" : "1px",
                lineHeight: 1,
                paddingRight: "4px",
              }}>
                Leo
              </span>
              <span style={{
                ...brandGradient,
                fontSize: isMobile ? "6px" : "9px",
                letterSpacing: isMobile ? "2px" : "4px",
                lineHeight: 1,
                marginTop: isMobile ? "0px" : "1px",
                paddingLeft: isMobile ? "2px" : "4px",
                paddingRight: "2px",
              }}>
                Royal
              </span>
            </div>

            {/* CRACKERS same size as LEO */}
            <span style={{
              ...brandGradient,
              fontSize: isMobile ? "15px" : "26px",
              letterSpacing: isMobile ? "0px" : "1px",
              lineHeight: 1,
            }}>
              Crackers
            </span>
          </div>
        </div>

        {!isMobile && (
          <div style={{ overflow: "hidden", whiteSpace: "nowrap", flex: 1, minWidth: 0, margin: "0 20px" }}>
            <div style={{ display: "inline-block", animation: "marquee 15s linear infinite", fontSize: "0.95rem", fontWeight: 600, color: "#ff5a00", fontFamily: "'Poppins', 'Noto Sans Tamil', sans-serif" }}>
              {t("marquee")}
            </div>
          </div>
        )}

        {/* Right Side: EN/TA Language Toggle + Notification + Active Toggle + Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? "6px" : "12px", flexShrink: 0 }}>

          {/* Compact Vertical Dual-Color Language Toggle (Green = EN, Blue = TA) */}
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={`Switch language to ${isTamil ? "English" : "Tamil"}`}
            title={isTamil ? "Tamil (click for English)" : "English (click for Tamil)"}
            style={{
              position: "relative",
              width: isMobile ? "24px" : "26px",
              height: isMobile ? "34px" : "38px",
              borderRadius: "6px",
              border: "none",
              padding: "2px",
              cursor: "pointer",
              backgroundColor: "#e2e8f0",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "2px",
              boxShadow: "0 2px 6px rgba(15, 23, 42, 0.14)",
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: "100%",
                flex: 1,
                borderRadius: "4px",
                backgroundColor: "#10b981",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: isMobile ? "7px" : "8px",
                letterSpacing: "0.2px",
                lineHeight: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                userSelect: "none",
                opacity: isTamil ? 0.5 : 1,
                transform: isTamil ? "scale(0.95)" : "scale(1)",
                transition: "opacity 0.2s ease, transform 0.2s ease",
                fontFamily: "'Poppins', sans-serif",
              }}
            >
              EN
            </span>
            <span
              style={{
                width: "100%",
                flex: 1,
                borderRadius: "4px",
                backgroundColor: "#4f63b6",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: isMobile ? "7px" : "8px",
                letterSpacing: "0.2px",
                lineHeight: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                userSelect: "none",
                opacity: isTamil ? 1 : 0.5,
                transform: isTamil ? "scale(1)" : "scale(0.95)",
                transition: "opacity 0.2s ease, transform 0.2s ease",
                fontFamily: "'Poppins', sans-serif",
              }}
            >
              TA
            </span>
          </button>

          {isAdmin && isAdminRoute && !isDetailsPage && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', marginRight: isMobile ? '2px' : '4px' }}>
                <Badge
                  badgeContent={globalCount}
                  color="error"
                  sx={{ '& .MuiBadge-badge': { fontWeight: 'bold' } }}
                >
                  <NotificationsActiveIcon sx={{ color: "#f59e0b", fontSize: isMobile ? 24 : 28 }} />
                </Badge>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? "4px" : "8px",
                background: '#f8fafc',
                padding: isMobile ? "4px 6px" : "6px 12px",
                borderRadius: '20px',
                border: '1px solid #e2e8f0',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)'
              }}>
                <span style={{
                  fontSize: isMobile ? "0.7rem" : "0.85rem",
                  fontWeight: 600,
                  color: isActive ? '#10b981' : '#ef4444',
                  fontFamily: "'Poppins', 'Noto Sans Tamil', sans-serif",
                  transition: 'color 0.3s'
                }}>
                  {isActive ? t("active") : t("closed")}
                </span>
                <div style={{ transform: isMobile ? "scale(0.85)" : "scale(1)", transformOrigin: "right center", display: "flex" }}>
                  <ActiveSwitch checked={isActive} onChange={handleToggle} />
                </div>
              </div>
            </>
          )}

          {/* Customer Profile Avatar + Name (only on Customer view) */}
          {isCustomerView && customer && (
            <button
              type="button"
              onClick={(e) => setCustomerMenuAnchor(e.currentTarget)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: isMobile ? "6px" : "8px",
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                borderRadius: "999px",
                padding: isMobile ? "3px 8px 3px 3px" : "4px 12px 4px 4px",
                cursor: "pointer",
                maxWidth: isMobile ? "115px" : "190px",
                flexShrink: 0,
              }}
              aria-label="Customer profile"
            >
              <span
                style={{
                  width: isMobile ? "24px" : "28px",
                  height: isMobile ? "24px" : "28px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #10b981, #0b6342)",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: isMobile ? "0.72rem" : "0.82rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {customer.customerName.charAt(0).toUpperCase()}
              </span>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: isMobile ? "0.72rem" : "0.82rem",
                  color: "#1e293b",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontFamily: "'Poppins', sans-serif",
                }}
              >
                {customer.customerName}
              </span>
            </button>
          )}

          {/* Logout icon: ONLY shown when Admin is logged in and NOT on details page */}
          {isAdmin && isAdminRoute && !isDetailsPage && (
            <button
              onClick={handleLogout}
              className="leo-tooltip leo-tooltip-bottom leo-tooltip-right"
              data-tooltip={t("logout")}
              style={{ ...iconButtonStyle, padding: isMobile ? "6px" : "8px" }}
              aria-label="Logout"
              onMouseEnter={(e) => (e.currentTarget.style.background = "#fee2e2")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#ffffff")}
            >
              <svg width={isMobile ? "16" : "20"} height={isMobile ? "16" : "20"} viewBox="0 0 24 24" fill="none"
                stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 17l5-5-5-5" />
                <line x1="15" y1="12" x2="3" y2="12" />
                <path d="M20 3v18" />
              </svg>
            </button>
          )}
        </div>
      </nav>

      <style>
        {`
          @keyframes marquee {
            0% { transform: translateX(100%); }
            100% { transform: translateX(-100%); }
          }
        `}
      </style>

      {isAdmin && isAdminRoute && <Sidebar open={isAdminSidebarOpen} onClose={toggleAdminSidebar} />}
      {isCustomerView && (
        <>
          <CustomerSidebar
            open={customerSidebarOpen}
            onClose={() => setCustomerSidebarOpen(false)}
            onEditProfile={openEditProfile}
          />
          <Menu
            anchorEl={customerMenuAnchor}
            open={Boolean(customerMenuAnchor)}
            onClose={() => setCustomerMenuAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{
              paper: {
                sx: {
                  mt: 1,
                  minWidth: 230,
                  borderRadius: "16px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 14px 32px rgba(15, 23, 42, 0.14)",
                  p: 1.5,
                  fontFamily: "'Poppins', sans-serif",
                },
              },
            }}
          >
            <Box sx={{ px: 1, pb: 1.2, borderBottom: "1px solid #f1f5f9", mb: 1.2 }}>
              <Typography sx={{ fontWeight: 700, fontSize: "0.92rem", color: "#0f172a" }}>
                {customer?.customerName}
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.6, mt: 0.3, color: "#64748b" }}>
                <PhoneOutlinedIcon sx={{ fontSize: 14 }} />
                <Typography sx={{ fontSize: "0.8rem", fontWeight: 600 }}>
                  {customer?.customerPhoneNumber}
                </Typography>
              </Box>
            </Box>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<EditOutlinedIcon fontSize="small" />}
              onClick={openEditProfile}
              sx={{
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 700,
                borderColor: "#fed7aa",
                backgroundColor: "#fff7ed",
                color: "#ea580c",
                "&:hover": { borderColor: "#ea580c", backgroundColor: "#ffedd5" },
              }}
            >
              Edit Profile
            </Button>
          </Menu>

          <Dialog
            open={editProfileOpen}
            onClose={() => setEditProfileOpen(false)}
            maxWidth="xs"
            fullWidth
            slotProps={{ paper: { sx: { borderRadius: "20px", p: 0.5 } } }}
          >
            <DialogTitle sx={{ fontWeight: 800, color: "#0f172a", fontFamily: "'Poppins', sans-serif" }}>
              Edit Customer Profile
            </DialogTitle>
            <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "10px !important" }}>
              <TextField
                label="Customer Name"
                fullWidth
                value={editName}
                onChange={(e) => {
                  setEditName(e.target.value);
                  if (editErrors.name) setEditErrors((prev) => ({ ...prev, name: undefined }));
                }}
                error={Boolean(editErrors.name)}
                helperText={editErrors.name}
              />
              <TextField
                label="Customer Phone Number"
                fullWidth
                type="tel"
                value={editPhone}
                onChange={(e) => {
                  setEditPhone(normalizePhoneNumber(e.target.value));
                  if (editErrors.phone) setEditErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                error={Boolean(editErrors.phone)}
                helperText={editErrors.phone}
                slotProps={{ htmlInput: { maxLength: 10 } }}
              />
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
              <Button onClick={() => setEditProfileOpen(false)} sx={{ textTransform: "none", fontWeight: 600, color: "#64748b" }}>
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={handleSaveProfile}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: "10px",
                  background: "linear-gradient(135deg, #10b981 0%, #0b6342 100%)",
                }}
              >
                Save Changes
              </Button>
            </DialogActions>
          </Dialog>
        </>
      )}
    </>
  );
}
