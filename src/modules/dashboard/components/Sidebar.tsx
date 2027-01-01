import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import logo from "../../../assets/finallogo.png";
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import useIsMobile from "../../../hooks/useIsMobile";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage, type TranslationKey } from "../../../context/LanguageContext";
import { showInfoToast } from "../../../utils/toast";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  sidebarOpen?: boolean;
}

const menuSections: {
  titleKey: TranslationKey;
  items: { labelKey: TranslationKey; path: string; badgeKey?: TranslationKey; icon: React.ReactNode }[];
}[] = [
  {
    titleKey: "mainMenu",
    items: [
      { labelKey: "home", path: "/admin/home", icon: <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /> },
      { labelKey: "product", path: "/productdetails", icon: <><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></> },
      { labelKey: "addOffers", path: "/addoffers", badgeKey: "hot", icon: <><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></> },
    ],
  },
  {
    titleKey: "storeManagement",
    items: [
      { labelKey: "customer", path: "/Customer", icon: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></> },
      { labelKey: "invoice", path: "/invoice", icon: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></> },
      { labelKey: "signup", path: "/admin/signup", icon: <><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" /></> },
    ],
  },
];

const css = `
.rgk-sb { scrollbar-width: thin; scrollbar-color: #ffd9a8 transparent; }
.rgk-sb::-webkit-scrollbar { width: 6px; }
.rgk-sb::-webkit-scrollbar-thumb { background: #ffd9a8; border-radius: 6px; }

/* Flexbox layout to align logo and exit icon properly without overlapping */
.rgk-brand-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; margin-bottom: 12px; margin-top: 4px; border-bottom: 1px solid rgba(234, 88, 12, 0.15); }
.rgk-brand-info { display: flex; align-items: center; gap: 10px; }

.rgk-brand-logo { width: 44px; height: 44px; border-radius: 50%; background: #fff; padding: 2px; box-sizing: border-box; flex-shrink: 0;
  box-shadow: 0 0 0 2px #ffa726, 0 4px 10px rgba(244, 81, 30, 0.2); }
.rgk-brand-logo img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; display: block; }
.rgk-brand-text { display: flex; flex-direction: column; gap: 2px; }
.rgk-brand-name { font-size: 0.95rem; font-weight: 800; color: #1e293b; letter-spacing: .2px; line-height: 1.1; }
.rgk-brand-tag { font-size: 0.65rem; font-weight: 600; color: #ea580c; line-height: 1.2; }

.rgk-item { position: relative; display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 12px; cursor: pointer;
  color: #1e293b; font-weight: 600; font-size: .92rem; transition: all .2s ease; }
.rgk-item .ico { width: 34px; height: 34px; border-radius: 10px; background: rgba(255,255,255,0.8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #ea580c; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
.rgk-item:hover { background: rgba(255, 237, 213, 0.5); color: #ea580c; transform: translateX(3px); }
.rgk-item:hover .ico { background: #ffedd5; color: #c2410c; }
.rgk-item.active { background: linear-gradient(90deg, #fff7ed, rgba(255,255,255,0.8)); color: #ea580c; font-weight: 700; border-left: 4px solid #ea580c; }
.rgk-item.active .ico { background: #ea580c; color: #ffffff; }

@media (max-width: 768px) {
  .rgk-sb { scrollbar-width: none; }
  .rgk-sb::-webkit-scrollbar { display: none; }
}
`;

export default function Sidebar({ open, onClose, sidebarOpen }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  const handleLogout = () => {
    logout();
    onClose();
    showInfoToast("Logged out successfully.");
    navigate("/admin/login", { replace: true });
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    onClose();
  };

  const isOpen = open ?? sidebarOpen ?? false;

  return (
    <>
      <style>{css}</style>

      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100dvh",
            backgroundColor: "rgba(15, 23, 42, 0.35)",
            backdropFilter: "blur(2px)",
            zIndex: 1150,
          }}
        />
      )}

      <aside
        className="rgk-sb"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          height: "100dvh",
          width: isMobile ? "min(240px, 80vw)" : "260px",
          backgroundColor: "#ffffff",
          padding: isMobile ? "12px" : "16px",
          borderRadius: "0 20px 20px 0",
          boxShadow: isOpen ? "10px 0 30px rgba(0,0,0,0.12)" : "none",
          transform: isOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
          zIndex: 1200,
          boxSizing: "border-box",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          fontFamily: "'Poppins', sans-serif",
        }}
      >
        {/* Brand Header */}
        <div className="rgk-brand-header">
          <div className="rgk-brand-info">
            <div className="rgk-brand-logo">
              <img src={logo} alt="Leo Royal Crackers Logo" />
            </div>
            <div className="rgk-brand-text">
              <span className="rgk-brand-name">Leo Royal Crackers</span>
              <span className="rgk-brand-tag">{t("tagline")}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px",
              borderRadius: "8px",
              transition: "all 0.2s ease",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#ffedd5";
              e.currentTarget.style.color = "#ff5a00";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "#64748b";
            }}
            aria-label="Close menu"
          >
            <ExitToAppIcon style={{ transform: "scaleX(-1)", fontSize: "22px" }} />
          </button>
        </div>

        {/* Menu Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", flexGrow: 1 }}>
          {menuSections.map((sec) => (
            <div key={sec.titleKey}>
              <div style={{
                fontSize: ".68rem",
                fontWeight: 700,
                letterSpacing: "1.2px",
                color: "#94a3b8",
                margin: "10px 0 6px 8px",
                textTransform: "uppercase"
              }}>
                {t(sec.titleKey)}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {sec.items.map((item) => {
                  const currentPath = location.pathname.toLowerCase();
                  const targetPath = item.path.toLowerCase();
                  const isActive = currentPath === targetPath || (targetPath !== "/admin/home" && currentPath.includes(targetPath.replace("/admin/", "")));

                  return (
                    <div
                      key={item.labelKey}
                      className={`rgk-item ${isActive ? "active" : ""}`}
                      onClick={() => handleNavigate(item.path)}
                    >
                      <div className="ico">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          {item.icon}
                        </svg>
                      </div>
                      <span style={{ flex: 1 }}>{t(item.labelKey)}</span>
                      {item.badgeKey && (
                        <span style={{
                          fontSize: "0.62rem",
                          fontWeight: 800,
                          padding: "2px 7px",
                          borderRadius: "999px",
                          background: "linear-gradient(135deg, #ef4444, #ea580c)",
                          color: "#ffffff",
                          boxShadow: "0 2px 4px rgba(234, 88, 12, 0.25)"
                        }}>
                          {t(item.badgeKey)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Space Utilization: Admin Workflow Card & Quick Logout */}
        <div style={{ marginTop: "auto", paddingTop: "14px", borderTop: "1px solid #f1f5f9" }}>
          {/* Admin Info Box */}
          <div style={{
            background: "linear-gradient(135deg, #fff7ed 0%, #dcfce7 100%)",
            border: "1px solid #fed7aa",
            borderRadius: "14px",
            padding: "10px 12px",
            marginBottom: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            boxShadow: "0 2px 6px rgba(11, 99, 66, 0.07)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #f97316, #ea580c)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "0.95rem",
                boxShadow: "0 2px 6px rgba(234, 88, 12, 0.3)",
                flexShrink: 0
              }}>
                {user?.name ? user.name.charAt(0).toUpperCase() : "A"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontWeight: 700,
                  fontSize: "0.86rem",
                  color: "#1e293b",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis"
                }}>
                  {user?.name || "Admin"}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "0.7rem", color: "#16a34a", fontWeight: 600 }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#16a34a", display: "inline-block" }}></span>
                  {t("adminAccess")}
                </div>
              </div>
            </div>

            <div style={{
              fontSize: "0.68rem",
              color: "#c2410c",
              fontWeight: 600,
              background: "rgba(255, 255, 255, 0.8)",
              padding: "4px 8px",
              borderRadius: "6px",
              textAlign: "center"
            }}>
              {t("seasonBadge")}
            </div>
          </div>

          {/* Quick Logout Button */}
          <button
            onClick={handleLogout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "8px 12px",
              borderRadius: "10px",
              border: "1px solid #fee2e2",
              background: "#fef2f2",
              color: "#dc2626",
              fontWeight: 600,
              fontSize: "0.82rem",
              cursor: "pointer",
              transition: "all 0.2s ease",
              fontFamily: "'Poppins', sans-serif"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#fee2e2";
              e.currentTarget.style.borderColor = "#fca5a5";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#fef2f2";
              e.currentTarget.style.borderColor = "#fee2e2";
            }}
          >
            <ExitToAppIcon style={{ fontSize: "18px" }} />
            <span>{t("logoutSession")}</span>
          </button>

          <div style={{
            textAlign: "center",
            fontSize: "0.62rem",
            color: "#94a3b8",
            marginTop: "8px",
            fontWeight: 500
          }}>
            Leo Royal Crackers Admin • v1.0
          </div>
        </div>
      </aside>
    </>
  );
}
