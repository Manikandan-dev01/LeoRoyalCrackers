const theme = {
  colors: {
    primary: "#ea580c",
    primaryHover: "#c2410c",
    primaryLight: "#fff7ed",
    secondary: "#0f172a",
    background: "#f8fafc",
    surface: "#ffffff",
    border: "#e2e8f0",
    textPrimary: "#0f172a",
    textSecondary: "#64748b",
    success: "#16a34a",
    danger: "#dc2626",
    warning: "#f59e0b",
    authEmeraldDeep: "#0b6342",
    authEmerald: "#10b981",
    authMintInput: "#cbe9dd",
  },
  fonts: {
    body: "'Poppins', 'Inter', system-ui, -apple-system, sans-serif",
    display: "'Rozha One', 'Georgia', serif",
  },
  radii: {
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    pill: "999px",
  },
} as const;

export default theme;
