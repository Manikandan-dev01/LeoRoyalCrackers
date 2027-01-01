import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import StorefrontIcon from "@mui/icons-material/Storefront";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import CurrencyRupeeOutlinedIcon from "@mui/icons-material/CurrencyRupeeOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import Navbar from "../../dashboard/components/Navbar";
import { useCustomer } from "../../../context/CustomerContext";
import { useLanguage } from "../../../context/LanguageContext";
import { normalizePhoneNumber } from "../../../utils/customerStorage";
import {
  fetchCompletedCustomers,
  fetchCustomerProducts,
  fetchPendingCustomers,
  type CustomerData,
  type CustomerProductPayload,
} from "../../customers/services/customersApi";

const formatINR = (val: number) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

type OrderRow = CustomerData & { orderStatus: "Pending" | "Completed" };
type FilterTab = "all" | "completed" | "pending";

const CustomerOrders: React.FC = () => {
  const navigate = useNavigate();
  const { customer } = useCustomer();
  const { isTamil } = useLanguage();

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedUid, setExpandedUid] = useState<string | null>(null);
  const [productsCache, setProductsCache] = useState<Record<string, CustomerProductPayload[]>>({});
  const [loadingProductsUid, setLoadingProductsUid] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!customer?.customerPhoneNumber) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const myPhone = normalizePhoneNumber(customer.customerPhoneNumber);

    try {
      const [pending, completed] = await Promise.all([
        fetchPendingCustomers().catch(() => [] as CustomerData[]),
        fetchCompletedCustomers().catch(() => [] as CustomerData[]),
      ]);

      const mapByUid = new Map<string, OrderRow>();

      for (const row of pending) {
        const rowPhone = normalizePhoneNumber(String(row.cus_mobileNumber || ""));
        if (rowPhone === myPhone && row.customer_uid) {
          mapByUid.set(row.customer_uid, { ...row, orderStatus: "Pending" });
        }
      }

      for (const row of completed) {
        const rowPhone = normalizePhoneNumber(String(row.cus_mobileNumber || ""));
        if (rowPhone === myPhone && row.customer_uid) {
          mapByUid.set(row.customer_uid, { ...row, orderStatus: "Completed" });
        }
      }

      const list = Array.from(mapByUid.values()).sort((a, b) => (b.id || 0) - (a.id || 0));
      setOrders(list);
    } catch (err) {
      console.error("Failed to load customer orders", err);
      setError("Unable to load your orders right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [customer?.customerPhoneNumber]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleToggleOrder = async (ord: OrderRow) => {
    const uid = ord.customer_uid;
    if (expandedUid === uid) {
      setExpandedUid(null);
      return;
    }

    setExpandedUid(uid);
    if (!productsCache[uid]) {
      // Seed immediately if backend included nested products on the order row
      if (Array.isArray(ord.products) && ord.products.length > 0) {
        setProductsCache((prev) => ({ ...prev, [uid]: ord.products! }));
        return;
      }

      setLoadingProductsUid(uid);
      try {
        const items = await fetchCustomerProducts(uid);
        setProductsCache((prev) => ({ ...prev, [uid]: Array.isArray(items) ? items : [] }));
      } catch (err) {
        console.error("Failed to load order products", err);
      } finally {
        setLoadingProductsUid(null);
      }
    }
  };

  const stats = useMemo(() => {
    const completedCount = orders.filter((o) => o.orderStatus === "Completed").length;
    const pendingCount = orders.filter((o) => o.orderStatus === "Pending").length;
    const totalSpent = orders.reduce(
      (sum, o) => sum + Number(o.total_net_amount || 0),
      0
    );
    return { total: orders.length, completedCount, pendingCount, totalSpent };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (filter === "completed") return orders.filter((o) => o.orderStatus === "Completed");
    if (filter === "pending") return orders.filter((o) => o.orderStatus === "Pending");
    return orders;
  }, [orders, filter]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: "#f1f5f9",
        pb: 6,
        pt: "60px",
        fontFamily: "'Poppins', 'Noto Sans Tamil', sans-serif",
      }}
    >
      <Navbar />

      {/* Hero Header Banner */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #7c2d12 100%)",
          color: "#ffffff",
          pt: { xs: 4, sm: 5 },
          pb: { xs: 7, sm: 8 },
          px: { xs: 2, sm: 3, md: 4 },
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: -70,
            right: -50,
            width: 240,
            height: 240,
            borderRadius: "50%",
            bgcolor: "rgba(251, 146, 60, 0.16)",
            pointerEvents: "none",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            bottom: -90,
            left: -40,
            width: 220,
            height: 220,
            borderRadius: "50%",
            bgcolor: "rgba(16, 185, 129, 0.12)",
            pointerEvents: "none",
          }}
        />

        <Box
          sx={{
            position: "relative",
            maxWidth: 1080,
            mx: "auto",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 8px 18px rgba(234, 88, 12, 0.35)",
                }}
              >
                <ReceiptLongOutlinedIcon sx={{ color: "#fff", fontSize: 24 }} />
              </Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: "1.45rem", sm: "1.8rem" },
                  color: "#ffffff",
                  letterSpacing: "-0.01em",
                  fontFamily: "'Poppins', 'Noto Sans Tamil', sans-serif",
                }}
              >
                {isTamil ? "எனது ஆர்டர்கள்" : "My Orders"}
              </Typography>
            </Stack>

            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ alignItems: "center", flexWrap: "wrap", mt: 0.5 }}
            >
              <Chip
                label={customer?.customerName || "Customer"}
                size="small"
                sx={{
                  bgcolor: "rgba(255,255,255,0.14)",
                  color: "#ffffff",
                  fontWeight: 700,
                  border: "1px solid rgba(255,255,255,0.22)",
                }}
              />
              <Chip
                icon={<PhoneOutlinedIcon sx={{ color: "#fbbf24 !important", fontSize: 14 }} />}
                label={customer?.customerPhoneNumber || "—"}
                size="small"
                sx={{
                  bgcolor: "rgba(255,255,255,0.1)",
                  color: "#e2e8f0",
                  fontWeight: 600,
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              />
            </Stack>
          </Box>
        </Box>
      </Box>

      {/* Main Content Container */}
      <Box
        sx={{
          maxWidth: 1080,
          mx: "auto",
          px: { xs: 2, sm: 3, md: 4 },
          mt: -5,
          position: "relative",
          zIndex: 2,
        }}
      >
        {/* Summary Stats Row */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
            gap: 2,
            mb: 3,
          }}
        >
          <Card
            sx={{
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
            }}
          >
            <CardContent sx={{ p: 2.2, "&:last-child": { pb: 2.2 }, display: "flex", alignItems: "center", gap: 1.8 }}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: "14px",
                  bgcolor: "#eef2ff",
                  color: "#4f46e5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Inventory2OutlinedIcon />
              </Box>
              <Box>
                <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  {isTamil ? "மொத்த ஆர்டர்கள்" : "Total Orders"}
                </Typography>
                <Typography sx={{ fontSize: "1.45rem", fontWeight: 800, color: "#0f172a", lineHeight: 1.15 }}>
                  {stats.total}
                </Typography>
              </Box>
            </CardContent>
          </Card>

          <Card
            sx={{
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
            }}
          >
            <CardContent sx={{ p: 2.2, "&:last-child": { pb: 2.2 }, display: "flex", alignItems: "center", gap: 1.8 }}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: "14px",
                  bgcolor: "#dcfce7",
                  color: "#15803d",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <CheckCircleOutlinedIcon />
              </Box>
              <Box>
                <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  {isTamil ? "நிறைவடைந்தவை" : "Completed"}
                </Typography>
                <Typography sx={{ fontSize: "1.45rem", fontWeight: 800, color: "#15803d", lineHeight: 1.15 }}>
                  {stats.completedCount}
                </Typography>
              </Box>
            </CardContent>
          </Card>

          <Card
            sx={{
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
            }}
          >
            <CardContent sx={{ p: 2.2, "&:last-child": { pb: 2.2 }, display: "flex", alignItems: "center", gap: 1.8 }}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: "14px",
                  bgcolor: "#fff7ed",
                  color: "#ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <CurrencyRupeeOutlinedIcon />
              </Box>
              <Box>
                <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  {isTamil ? "மொத்த தொகை" : "Total Spent"}
                </Typography>
                <Typography sx={{ fontSize: "1.45rem", fontWeight: 800, color: "#ea580c", lineHeight: 1.15 }}>
                  {formatINR(stats.totalSpent)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Box>

        {/* Filter Tabs */}
        {orders.length > 0 && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2.5, flexWrap: "wrap" }}>
            {(
              [
                { key: "all", label: isTamil ? `அனைத்தும் (${stats.total})` : `All (${stats.total})` },
                { key: "completed", label: isTamil ? `நிறைவடைந்தது (${stats.completedCount})` : `Completed (${stats.completedCount})` },
                { key: "pending", label: isTamil ? `நிலுவை (${stats.pendingCount})` : `Pending (${stats.pendingCount})` },
              ] as { key: FilterTab; label: string }[]
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <Button
                  key={tab.key}
                  onClick={() => setFilter(tab.key)}
                  sx={{
                    borderRadius: "999px",
                    px: 2.2,
                    py: 0.7,
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    border: "1px solid",
                    borderColor: active ? "#ea580c" : "#cbd5e1",
                    bgcolor: active ? "#ea580c" : "#ffffff",
                    color: active ? "#ffffff" : "#475569",
                    boxShadow: active ? "0 6px 14px rgba(234, 88, 12, 0.25)" : "none",
                    "&:hover": {
                      bgcolor: active ? "#c2410c" : "#fff7ed",
                      borderColor: "#ea580c",
                    },
                  }}
                >
                  {tab.label}
                </Button>
              );
            })}
          </Stack>
        )}

        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={loadOrders}>
                Retry
              </Button>
            }
            sx={{ mb: 3, borderRadius: "14px" }}
          >
            {error}
          </Alert>
        )}

        {loading ? (
          <Card sx={{ borderRadius: "20px", py: 10, textAlign: "center", border: "1px solid #e2e8f0" }}>
            <CircularProgress sx={{ color: "#ea580c", mb: 2 }} />
            <Typography sx={{ color: "#64748b", fontSize: "0.92rem", fontWeight: 600 }}>
              {isTamil ? "ஆர்டர்கள் ஏற்றப்படுகின்றன..." : "Loading your orders..."}
            </Typography>
          </Card>
        ) : visibleOrders.length === 0 ? (
          <Card
            sx={{
              borderRadius: "22px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
              py: { xs: 7, sm: 9 },
              px: 3,
              textAlign: "center",
            }}
          >
            <Box
              sx={{
                width: 86,
                height: 86,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
                color: "#ea580c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mx: "auto",
                mb: 2.2,
                boxShadow: "0 0 0 12px #fffaf5",
              }}
            >
              <ShoppingBagOutlinedIcon sx={{ fontSize: 42 }} />
            </Box>
            <Typography
              variant="h6"
              sx={{ fontWeight: 800, color: "#0f172a", mb: 0.8, fontFamily: "'Poppins', 'Noto Sans Tamil', sans-serif" }}
            >
              {isTamil ? "இன்னும் ஆர்டர்கள் இல்லை" : "No Orders Yet"}
            </Typography>
            <Typography
              sx={{
                color: "#64748b",
                fontSize: "0.92rem",
                maxWidth: 420,
                mx: "auto",
                mb: 3,
              }}
            >
              {isTamil
                ? "இந்த தொலைபேசி எண்ணில் இன்னும் ஆர்டர்கள் எதுவும் இல்லை. எங்கள் பட்டாசுகளைப் பார்வையிடுங்கள்!"
                : "You haven't placed any orders with this phone number yet. Explore our festive crackers and combo offers to get started!"}
            </Typography>
            <Button
              variant="contained"
              startIcon={<StorefrontIcon />}
              onClick={() => navigate("/products")}
              sx={{
                borderRadius: "999px",
                px: 3.5,
                py: 1.15,
                textTransform: "none",
                fontWeight: 700,
                background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                boxShadow: "0 8px 18px rgba(234, 88, 12, 0.3)",
              }}
            >
              {isTamil ? "பொருட்களைப் பார்" : "Explore Products"}
            </Button>
          </Card>
        ) : (
          <Stack spacing={2.2}>
            {visibleOrders.map((ord) => {
              const uid = ord.customer_uid;
              const isExpanded = expandedUid === uid;
              const items = productsCache[uid] || [];
              const isCompleted = ord.orderStatus === "Completed";
              const handlingFee = Number(ord.Hand_fee || 0);
              const netAmount = Number(ord.total_net_amount || 0);
              const mrpAmount = Number(ord.total_mrp || 0);
              const savedAmount = mrpAmount > netAmount ? mrpAmount - netAmount : 0;
              const locationText = [ord.area, ord.city, ord.state].filter(Boolean).join(", ");

              return (
                <Card
                  key={uid}
                  sx={{
                    position: "relative",
                    borderRadius: "18px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 6px 20px rgba(15, 23, 42, 0.06)",
                    overflow: "hidden",
                    transition: "transform 0.2s ease, box-shadow 0.2s ease",
                    "&:hover": {
                      transform: "translateY(-2px)",
                      boxShadow: "0 12px 28px rgba(15, 23, 42, 0.1)",
                    },
                    "&::before": {
                      content: '""',
                      position: "absolute",
                      top: 0,
                      left: 0,
                      bottom: 0,
                      width: "5px",
                      background: isCompleted
                        ? "linear-gradient(180deg, #10b981 0%, #059669 100%)"
                        : "linear-gradient(180deg, #f59e0b 0%, #ea580c 100%)",
                    },
                  }}
                >
                  <CardContent
                    onClick={() => handleToggleOrder(ord)}
                    sx={{
                      pl: { xs: 2.5, sm: 3 },
                      pr: { xs: 2, sm: 2.5 },
                      py: { xs: 2, sm: 2.2 },
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: { xs: "column", sm: "row" },
                      alignItems: { xs: "flex-start", sm: "center" },
                      justifyContent: "space-between",
                      gap: 2,
                      "&:hover": { bgcolor: "#fcfdff" },
                    }}
                  >
                    <Stack direction="row" spacing={1.8} sx={{ alignItems: "center", minWidth: 0 }}>
                      <Box
                        sx={{
                          width: 46,
                          height: 46,
                          borderRadius: "13px",
                          bgcolor: isCompleted ? "#ecfdf5" : "#fffbeb",
                          color: isCompleted ? "#059669" : "#d97706",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {isCompleted ? <CheckCircleOutlinedIcon /> : <ScheduleOutlinedIcon />}
                      </Box>

                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                          <Typography
                            sx={{
                              fontWeight: 800,
                              color: "#0f172a",
                              fontSize: { xs: "0.9rem", sm: "1rem" },
                              wordBreak: "break-all",
                            }}
                          >
                            {uid}
                          </Typography>
                          <Chip
                            label={ord.orderStatus}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.7rem",
                              height: 22,
                              bgcolor: isCompleted ? "#dcfce7" : "#fef3c7",
                              color: isCompleted ? "#15803d" : "#b45309",
                            }}
                          />
                        </Stack>

                        <Stack
                          direction="row"
                          spacing={1.5}
                          useFlexGap
                          sx={{ alignItems: "center", flexWrap: "wrap", mt: 0.6 }}
                        >
                          <Typography
                            sx={{
                              fontSize: "0.78rem",
                              color: "#475569",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 0.4,
                            }}
                          >
                            <Inventory2OutlinedIcon sx={{ fontSize: 14, color: "#94a3b8" }} />
                            {ord.total_products || 0} {isTamil ? "பொருட்கள்" : `product${(ord.total_products || 0) === 1 ? "" : "s"}`}
                          </Typography>
                          {locationText && (
                            <Typography
                              sx={{
                                fontSize: "0.78rem",
                                color: "#64748b",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 0.3,
                              }}
                            >
                              <LocationOnOutlinedIcon sx={{ fontSize: 14, color: "#94a3b8" }} />
                              {locationText}
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{
                        alignItems: "center",
                        alignSelf: { xs: "flex-end", sm: "center" },
                      }}
                    >
                      <Box
                        sx={{
                          textAlign: "right",
                          px: 1.5,
                          py: 0.7,
                          borderRadius: "12px",
                          bgcolor: "#fff7ed",
                          border: "1px solid #ffedd5",
                        }}
                      >
                        <Typography sx={{ fontSize: "0.58rem", fontWeight: 700, color: "#ea580c", letterSpacing: "0.6px", textTransform: "uppercase" }}>
                          NET
                        </Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: "#0f172a", lineHeight: 1.1 }}>
                          {formatINR(netAmount)}
                        </Typography>
                        {handlingFee > 0 && (
                          <Typography sx={{ fontSize: "0.68rem", color: "#94a3b8", fontWeight: 600 }}>
                            + {formatINR(handlingFee)} handling
                          </Typography>
                        )}
                      </Box>

                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          bgcolor: "#f1f5f9",
                          color: "#334155",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </Box>
                    </Stack>
                  </CardContent>

                  <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                    <Box
                      sx={{
                        borderTop: "1px solid #e2e8f0",
                        px: { xs: 2, sm: 3 },
                        py: 2.2,
                        bgcolor: "#f8fafc",
                      }}
                    >
                      {/* Compact Order Summary Strip */}
                      <Box
                        sx={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 1.2,
                          mb: 2,
                        }}
                      >
                        {mrpAmount > 0 && (
                          <Chip
                            label={`MRP: ${formatINR(mrpAmount)}`}
                            size="small"
                            sx={{ bgcolor: "#fff", border: "1px solid #e2e8f0", fontWeight: 600, color: "#64748b" }}
                          />
                        )}
                        {savedAmount > 0 && (
                          <Chip
                            label={`Saved: ${formatINR(savedAmount)}`}
                            size="small"
                            sx={{ bgcolor: "#dcfce7", fontWeight: 700, color: "#15803d" }}
                          />
                        )}
                        {handlingFee > 0 && (
                          <Chip
                            label={`Handling: ${formatINR(handlingFee)}`}
                            size="small"
                            sx={{ bgcolor: "#fff7ed", border: "1px solid #fed7aa", fontWeight: 700, color: "#c2410c" }}
                          />
                        )}
                        <Chip
                          label={`Net Total: ${formatINR(netAmount)}`}
                          size="small"
                          sx={{ bgcolor: "#0f172a", fontWeight: 700, color: "#fff" }}
                        />
                      </Box>

                      {loadingProductsUid === uid ? (
                        <Box sx={{ py: 2.5, display: "flex", justifyContent: "center", alignItems: "center", gap: 1.2 }}>
                          <CircularProgress size={20} sx={{ color: "#ea580c" }} />
                          <Typography sx={{ fontSize: "0.84rem", color: "#64748b" }}>
                            Loading order items...
                          </Typography>
                        </Box>
                      ) : items.length === 0 ? (
                        <Box
                          sx={{
                            py: 2.5,
                            px: 2,
                            borderRadius: "12px",
                            bgcolor: "#ffffff",
                            border: "1px dashed #cbd5e1",
                            textAlign: "center",
                          }}
                        >
                          <Typography sx={{ fontSize: "0.86rem", color: "#64748b", fontWeight: 500 }}>
                            {isTamil
                              ? "இந்த ஆர்டருக்கான பொருள் விவரங்கள் கிடைக்கவில்லை."
                              : "No product line items were returned for this order."}
                          </Typography>
                        </Box>
                      ) : (
                        <TableContainer
                          sx={{
                            borderRadius: "14px",
                            border: "1px solid #e2e8f0",
                            bgcolor: "#ffffff",
                            overflowX: "auto",
                          }}
                        >
                          <Table size="small">
                            <TableHead sx={{ bgcolor: "#f1f5f9" }}>
                              <TableRow>
                                <TableCell sx={{ fontWeight: 700, color: "#334155" }}>Product</TableCell>
                                <TableCell sx={{ fontWeight: 700, color: "#334155" }}>Type</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, color: "#334155" }}>Qty</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, color: "#334155" }}>Amount</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {items.map((item, idx) => (
                                <TableRow key={`${item.id ?? idx}`} hover>
                                  <TableCell sx={{ fontWeight: 600, color: "#0f172a" }}>
                                    {item.product_name}
                                  </TableCell>
                                  <TableCell sx={{ color: "#64748b" }}>{item.product_type}</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                                    {item.quantity}
                                  </TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 800, color: "#ea580c" }}>
                                    {formatINR(Number(item.net_amount) * Number(item.quantity))}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      )}
                    </Box>
                  </Collapse>
                </Card>
              );
            })}
          </Stack>
        )}
      </Box>
    </Box>
  );
};

export default CustomerOrders;
