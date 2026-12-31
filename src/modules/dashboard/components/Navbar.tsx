import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import MenuIcon from '@mui/icons-material/Menu';
import HomeIcon from '@mui/icons-material/Home';
import Switch from '@mui/material/Switch';
import { styled } from '@mui/material/styles';

import Badge from '@mui/material/Badge';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import useIsMobile from "../../../hooks/useIsMobile";
import { useAuth } from "../../../context/AuthContext";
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

  const isDetailsPage = isProductDetails || isCustomer || isAddOffers || isInvoice || isAbout;
  const isAdminRoute = path.startsWith("/admin") || isDetailsPage;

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
      navigate("/home");
    }
  };

  const handleToggle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.checked;
    setIsActive(newValue);

    // DB Update: 1 for Active, 0 for Closed
    if (shopId !== null) {
      try {
        await updateShopStatus(shopId, newValue ? 1 : 0);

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
        {/* Left Side: Home icon (details pages) | Menu + Logo Text (home page) */}
        <div style={{ display: "flex", alignItems: "center", gap: isMobile ? "4px" : "16px", minWidth: "0", flexShrink: 0 }}>
          {isDetailsPage && isAdmin && isAdminRoute ? (
            /* Home navigation icon on detail pages */
            <button
              onClick={handleGoHome}
              className="leo-tooltip leo-tooltip-bottom leo-tooltip-left"
              data-tooltip="Back to Home"
              style={{
                ...iconButtonStyle,
                padding: isMobile ? "6px" : "8px",
                background: "#ffedd5",
                border: "1px solid #fed7aa",
                color: "#ff5a00",
              }}
              aria-label="Go to Home"
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#ffedd5";
                e.currentTarget.style.borderColor = "#f97316";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#fff7ed";
                e.currentTarget.style.borderColor = "#fed7aa";
              }}
            >
              <HomeIcon style={{ fontSize: isMobile ? "18px" : "22px", color: "#ea580c" }} />
            </button>
          ) : (
            isAdmin && isAdminRoute && !isDetailsPage && (
              <button
                onClick={onToggleSidebar}
                style={{
                  ...iconButtonStyle,
                  padding: isMobile ? "6px" : "8px",
                  visibility: sidebarOpen && !isMobile ? "hidden" : "visible",
                  opacity: sidebarOpen && !isMobile ? 0 : 1,
                }}
                aria-label="Toggle menu"
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f1f5f9")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#ffffff")}
              >
                <MenuIcon style={{ fontSize: isMobile ? "18px" : "22px" }} />
              </button>
            )
          )}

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
            <div style={{ display: "inline-block", animation: "marquee 15s linear infinite", fontSize: "0.95rem", fontWeight: 600, color: "#ff5a00", fontFamily: "'Poppins', sans-serif" }}>
              🎉 Welcome to Leo Royal Crackers! Big Diwali Sale is Live - Get up to 90% OFF on all crackers! Order now and celebrate with joy! 🎇
            </div>
          </div>
        )}

        {/* Right Side: Toggle + Logout button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? "6px" : "15px", flexShrink: 0 }}>

          {isAdmin && isAdminRoute && !isDetailsPage && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', marginRight: isMobile ? '8px' : '16px' }}>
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
                  fontFamily: "'Poppins', sans-serif",
                  transition: 'color 0.3s'
                }}>
                  {isActive ? 'Active' : 'Closed'}
                </span>
                <div style={{ transform: isMobile ? "scale(0.85)" : "scale(1)", transformOrigin: "right center", display: "flex" }}>
                  <ActiveSwitch checked={isActive} onChange={handleToggle} />
                </div>
              </div>
            </>
          )}

          {/* Logout icon: ONLY shown when Admin is logged in and NOT on details page */}
          {isAdmin && isAdminRoute && !isDetailsPage && (
            <button
              onClick={handleLogout}
              className="leo-tooltip leo-tooltip-bottom leo-tooltip-right"
              data-tooltip="Logout"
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

      {isAdmin && isAdminRoute && !isDetailsPage && <Sidebar open={sidebarOpen} onClose={onToggleSidebar} />}
    </>
  );
}
