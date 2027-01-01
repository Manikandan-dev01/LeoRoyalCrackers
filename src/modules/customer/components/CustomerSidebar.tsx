import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import logo from "../../../assets/finallogo.png";
import useIsMobile from "../../../hooks/useIsMobile";
import { useCustomer } from "../../../context/CustomerContext";
import { useLanguage } from "../../../context/LanguageContext";

interface CustomerSidebarProps {
  open: boolean;
  onClose: () => void;
  onEditProfile?: () => void;
}

const css = `
.leo-csb { scrollbar-width: thin; scrollbar-color: #ffd9a8 transparent; }
.leo-csb::-webkit-scrollbar { width: 6px; }
.leo-csb::-webkit-scrollbar-thumb { background: #ffd9a8; border-radius: 6px; }
.leo-csb-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; margin-bottom: 12px; margin-top: 4px; border-bottom: 1px solid rgba(234, 88, 12, 0.15); }
.leo-csb-brand { display: flex; align-items: center; gap: 10px; }
.leo-csb-logo { width: 44px; height: 44px; border-radius: 50%; background: #fff; padding: 2px; box-sizing: border-box; flex-shrink: 0; box-shadow: 0 0 0 2px #ffa726, 0 4px 10px rgba(244, 81, 30, 0.2); }
.leo-csb-logo img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; display: block; }
.leo-csb-name { font-size: 0.95rem; font-weight: 800; color: #1e293b; letter-spacing: .2px; line-height: 1.1; }
.leo-csb-tag { font-size: 0.65rem; font-weight: 600; color: #ea580c; line-height: 1.2; }
.leo-csb-item { position: relative; display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 12px; cursor: pointer; color: #1e293b; font-weight: 600; font-size: .92rem; transition: all .2s ease; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; }
.leo-csb-item .ico { width: 34px; height: 34px; border-radius: 10px; background: rgba(255,255,255,0.8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #ea580c; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
.leo-csb-item:hover { background: rgba(255, 237, 213, 0.5); color: #ea580c; transform: translateX(3px); }
.leo-csb-item:hover .ico { background: #ffedd5; color: #c2410c; }
.leo-csb-item.active { background: linear-gradient(90deg, #fff7ed, rgba(255,255,255,0.8)); color: #ea580c; font-weight: 700; border-left: 4px solid #ea580c; }
.leo-csb-item.active .ico { background: #ea580c; color: #ffffff; }
`;

export default function CustomerSidebar({ open, onClose, onEditProfile }: CustomerSidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { customer } = useCustomer();
  const { t } = useLanguage();

  const items = [
    {
      label: t("home"),
      path: "/",
      match: (p: string) => p === "/" || p === "/home",
      icon: <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    },
    {
      label: t("product"),
      path: "/products",
      match: (p: string) => p.startsWith("/products"),
      icon: (
        <>
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </>
      ),
    },
    {
      label: "Orders",
      path: "/orders",
      match: (p: string) => p.startsWith("/orders"),
      icon: (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </>
      ),
    },
    {
      label: t("about"),
      path: "/about",
      match: (p: string) => p === "/about",
      icon: (
        <>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </>
      ),
    },
  ];

  const currentPath = location.pathname.toLowerCase();

  const handleNavigate = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <>
      <style>{css}</style>

      {open && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.35)",
            backdropFilter: "blur(2px)",
            zIndex: 1150,
          }}
        />
      )}

      <aside
        className="leo-csb"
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
          boxShadow: open ? "10px 0 30px rgba(0,0,0,0.12)" : "none",
          transform: open ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
          zIndex: 1200,
          boxSizing: "border-box",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          fontFamily: "'Poppins', 'Noto Sans Tamil', sans-serif",
        }}
      >
        <div className="leo-csb-header">
          <div className="leo-csb-brand">
            <div className="leo-csb-logo">
              <img src={logo} alt="Leo Royal Crackers Logo" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="leo-csb-name">Leo Royal Crackers</span>
              <span className="leo-csb-tag">{t("tagline")}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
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
            }}
          >
            <ExitToAppIcon style={{ transform: "scaleX(-1)", fontSize: "22px" }} />
          </button>
        </div>

        {/* Menu — strictly Home, Products, Orders, About */}
        <div style={{ display: "flex", flexDirection: "column", gap: "4px", flexGrow: 1 }}>
          <div
            style={{
              fontSize: ".68rem",
              fontWeight: 700,
              letterSpacing: "1.2px",
              color: "#94a3b8",
              margin: "8px 0 6px 8px",
              textTransform: "uppercase",
            }}
          >
            {t("mainMenu")}
          </div>

          {items.map((item) => {
            const active = item.match(currentPath);
            return (
              <div
                key={item.path}
                className={`leo-csb-item ${active ? "active" : ""}`}
                onClick={() => handleNavigate(item.path)}
              >
                <div className="ico">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {item.icon}
                  </svg>
                </div>
                <span style={{ flex: 1 }}>{item.label}</span>
              </div>
            );
          })}
        </div>

        {/* Customer Profile Card */}
        {customer && (
          <div style={{ marginTop: "auto", paddingTop: "14px", borderTop: "1px solid #f1f5f9" }}>
            <div
              style={{
                background: "linear-gradient(135deg, #fff7ed 0%, #dcfce7 100%)",
                border: "1px solid #fed7aa",
                borderRadius: "14px",
                padding: "10px 12px",
                marginBottom: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #10b981, #0b6342)",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "0.95rem",
                    flexShrink: 0,
                  }}
                >
                  {customer.customerName.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "0.86rem",
                      color: "#1e293b",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {customer.customerName}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#475569", fontWeight: 600 }}>
                    {customer.customerPhoneNumber}
                  </div>
                </div>
              </div>
            </div>

            {onEditProfile && (
              <button
                onClick={() => {
                  onClose();
                  onEditProfile();
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  border: "1px solid #fed7aa",
                  background: "#fff7ed",
                  color: "#ea580c",
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  fontFamily: "'Poppins', sans-serif",
                }}
              >
                <EditOutlinedIcon style={{ fontSize: "17px" }} />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
