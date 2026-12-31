import { getApiErrorMessage } from "../../auth/services/authApi";
import React, { useState, useMemo, useEffect, useCallback } from "react";
import Navbar from "../../dashboard/components/Navbar";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { fetchCompletedCustomers, type CustomerData } from "../../customers/services/customersApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";

/* ------------------------------------------------------------------ */
/*  Invoice Details - Admin Dashboard (Modern User-Friendly UI)        */
/* ------------------------------------------------------------------ */

type InvoicePayload = CustomerData & {
  created_at?: string;
  net_amount?: number;
  product_Quantity?: string;
  product_type?: string;
};

type InvoiceGroup = InvoicePayload & { product_names: string[] };

const ITEMS_PER_PAGE = 10;

const DATE_KEYS = ["created_at", "createdAt", "created_date", "order_date", "date"];
const getInvoiceDate = (inv: InvoicePayload): string => {
  const rec = inv as unknown as Record<string, unknown>;
  for (const k of DATE_KEYS) {
    const v = rec[k];
    if (typeof v === "string" && v) return v;
  }
  return "";
};

const qtyOf = (inv: InvoicePayload): number => {
  if (inv.products && Array.isArray(inv.products)) {
    return inv.products.reduce((sum: number, p: any) => sum + (Number(p.quantity) || 1), 0);
  }
  return Number(inv.total_products) || 0;
};

const initialsOf = (name?: string) =>
  (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("")
    .toUpperCase() || "?";

const errorText = (err: unknown): string => {
  const m = getApiErrorMessage(err);
  return m.trim().startsWith("<") || m.length > 160
    ? "Unable to load invoices. Please check that the server is running."
    : m;
};

const getPageList = (current: number, total: number): (number | "…")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PIE_COLORS = ["#ea580c", "#f97316", "#fb923c", "#10b981", "#0284c7", "#7c3aed", "#f59e0b", "#ec4899"];

const inr = (n: number) =>
  "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inrShort = (n: number) => {
  if (n >= 100000) return "₹" + (n / 100000).toFixed(1) + "L";
  if (n >= 1000) return "₹" + (n / 1000).toFixed(1) + "K";
  return "₹" + n.toFixed(0);
};

const formatDate = (dateString?: string) => {
  if (!dateString) return "—";
  const d = new Date(dateString);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const formatTime = (dateString?: string) => {
  if (!dateString || dateString.length <= 10) return "";
  const d = new Date(dateString);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "10px 14px",
        boxShadow: "0 10px 24px rgba(15,23,42,0.12)",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {label && (
        <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", marginBottom: 4 }}>
          {label}
        </div>
      )}
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ fontSize: 12, color: p.color || "#334155", marginTop: 2 }}>
          {p.name}:{" "}
          <span style={{ fontWeight: 700 }}>
            {p.name === "Sales" || p.name === "Revenue" ? inr(p.value) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const FILTER_OPTIONS: { key: "all" | "weekly" | "monthly" | "yearly" | "custom"; label: string }[] = [
  { key: "all", label: "All Time" },
  { key: "weekly", label: "7 Days" },
  { key: "monthly", label: "30 Days" },
  { key: "yearly", label: "This Year" },
  { key: "custom", label: "Custom" },
];

export default function InvoiceDetails() {
  const [invoices, setInvoices] = useState<InvoicePayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filterType, setFilterType] = useState<"all" | "weekly" | "monthly" | "yearly" | "custom">("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeChart, setActiveChart] = useState<"bar" | "line" | "pie">("bar");
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceGroup | null>(null);

  const loadInvoices = useCallback(async (isManual = false) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchCompletedCustomers();
      setInvoices(data as InvoicePayload[]);
      if (isManual) showSuccessToast("Invoices refreshed!");
    } catch (err) {
      const msg = errorText(err);
      setError(msg);
      if (isManual) showErrorToast(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices(false);
  }, [loadInvoices]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, startDate, endDate, searchQuery]);

  const groupedInvoices = useMemo<InvoiceGroup[]>(() => {
    return invoices
      .filter((row) => row.sentTocustomer?.toLowerCase() !== "pending")
      .map((row) => {
        const types = new Set<string>();
        const names: string[] = [];
        if (row.products && Array.isArray(row.products)) {
          row.products.forEach((p: any) => {
            if (p.product_type) types.add(p.product_type);
            if (p.product_name) names.push(p.product_name);
          });
        }
        return {
          ...row,
          net_amount: row.total_net_amount || 0,
          product_Quantity: String(qtyOf(row)),
          product_names: names,
          product_type: Array.from(types).join(", ") || "Others",
        };
      });
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    let result = groupedInvoices;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (inv) =>
          inv.cus_name?.toLowerCase().includes(q) ||
          inv.customer_uid?.toLowerCase().includes(q) ||
          inv.cus_mobileNumber?.includes(q) ||
          inv.city?.toLowerCase().includes(q)
      );
    }
    const now = new Date();
    if (filterType === "weekly") {
      const lastWeek = new Date();
      lastWeek.setDate(now.getDate() - 7);
      result = result.filter((inv) => getInvoiceDate(inv) && new Date(getInvoiceDate(inv)) >= lastWeek);
    } else if (filterType === "monthly") {
      const lastMonth = new Date();
      lastMonth.setMonth(now.getMonth() - 1);
      result = result.filter((inv) => getInvoiceDate(inv) && new Date(getInvoiceDate(inv)) >= lastMonth);
    } else if (filterType === "yearly") {
      const lastYear = new Date();
      lastYear.setFullYear(now.getFullYear() - 1);
      result = result.filter((inv) => getInvoiceDate(inv) && new Date(getInvoiceDate(inv)) >= lastYear);
    } else if (filterType === "custom" && startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      result = result.filter((inv) => {
        const ds = getInvoiceDate(inv);
        if (!ds) return false;
        const d = new Date(ds);
        return d >= start && d <= end;
      });
    }
    return [...result].sort((a, b) => {
      const d1 = getInvoiceDate(a) ? new Date(getInvoiceDate(a)).getTime() : 0;
      const d2 = getInvoiceDate(b) ? new Date(getInvoiceDate(b)).getTime() : 0;
      return d2 - d1;
    });
  }, [groupedInvoices, filterType, startDate, endDate, searchQuery]);

  const completedCount = groupedInvoices.length;
  const noDatesFromApi = completedCount > 0 && invoices.every((inv) => !getInvoiceDate(inv));

  const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + Number(inv.net_amount || 0), 0);
  const totalOrders = filteredInvoices.length;
  const totalProductsCount = filteredInvoices.reduce((sum, inv) => sum + qtyOf(inv), 0);
  const avgOrder = totalOrders ? totalRevenue / totalOrders : 0;

  const uniqueProductTypes = useMemo(() => {
    const types = new Set<string>();
    filteredInvoices.forEach((inv) => {
      if (inv.product_type) {
        inv.product_type.split(",").forEach((t: string) => t.trim() && types.add(t.trim()));
      }
    });
    return types.size;
  }, [filteredInvoices]);

  // CSV export helper
  const handleExportCSV = () => {
    if (filteredInvoices.length === 0) {
      showErrorToast("No invoices to export.");
      return;
    }
    const headers = ["Date", "Invoice ID", "Customer Name", "Mobile", "City", "Area", "State", "Items Qty", "Categories", "Status", "Net Amount"];
    const rows = filteredInvoices.map((inv) => [
      formatDate(getInvoiceDate(inv)),
      inv.customer_uid || "N/A",
      `"${(inv.cus_name || "").replace(/"/g, '""')}"`,
      inv.cus_mobileNumber || "",
      `"${(inv.city || "").replace(/"/g, '""')}"`,
      `"${(inv.area || "").replace(/"/g, '""')}"`,
      `"${(inv.state || "").replace(/"/g, '""')}"`,
      qtyOf(inv),
      `"${(inv.product_type || "").replace(/"/g, '""')}"`,
      inv.sentTocustomer || "Completed",
      Number(inv.net_amount || 0).toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leo-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccessToast("Invoices exported to CSV!");
  };

  // Monthly bar chart
  const monthlyBarData = useMemo(() => {
    const map: Record<string, { orders: number; revenue: number }> = {};
    MONTHS.forEach((m) => {
      map[m] = { orders: 0, revenue: 0 };
    });
    filteredInvoices.forEach((inv) => {
      const ds = getInvoiceDate(inv);
      if (!ds) return;
      const d = new Date(ds);
      if (isNaN(d.getTime())) return;
      const m = MONTHS[d.getMonth()];
      map[m].orders += 1;
      map[m].revenue += Number(inv.net_amount || 0);
    });
    const withData = MONTHS.filter((m) => map[m].orders > 0);
    const months = withData.length > 0 ? withData : MONTHS;
    return months.map((m) => ({ month: m, Orders: map[m].orders, Revenue: map[m].revenue }));
  }, [filteredInvoices]);

  // Daily line chart (last 14 days)
  const dailyLineData = useMemo(() => {
    const today = new Date();
    const days: { date: string; label: string; Sales: number; Orders: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      days.push({ date: dateStr, label, Sales: 0, Orders: 0 });
    }
    filteredInvoices.forEach((inv) => {
      const ds = getInvoiceDate(inv);
      if (!ds) return;
      const dateKey = ds.slice(0, 10);
      const day = days.find((d) => d.date === dateKey);
      if (day) {
        day.Sales += Number(inv.net_amount || 0);
        day.Orders += 1;
      }
    });
    return days.map((d) => ({ label: d.label, Sales: d.Sales, Orders: d.Orders }));
  }, [filteredInvoices]);

  // Pie chart – product type distribution
  const pieData = useMemo(() => {
    const map: Record<string, number> = {};
    filteredInvoices.forEach((inv) => {
      if (inv.product_type) {
        inv.product_type.split(",").forEach((t: string) => {
          const key = t.trim();
          if (key) map[key] = (map[key] || 0) + Number(inv.net_amount || 0);
        });
      } else {
        map["Others"] = (map["Others"] || 0) + Number(inv.net_amount || 0);
      }
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [filteredInvoices]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE));
  const paginatedInvoices = filteredInvoices.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const hasFilters = !!searchQuery || filterType !== "all";
  const noChartData = filteredInvoices.length === 0;

  return (
    <div className="inv-page">
      <Navbar />
      <style>{`
        .inv-page { background: #f8fafc; min-height: 100vh; padding-bottom: 60px; font-family: 'Poppins', 'Inter', system-ui, sans-serif; color: #1e293b; }
        .inv-container { padding: 84px 3.5% 24px; max-width: 1380px; margin: 0 auto; }

        /* ── Header ── */
        .inv-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; flex-wrap: wrap; gap: 14px; }
        .inv-title { margin: 0; font-size: 26px; font-weight: 800; color: #0f172a; letter-spacing: -0.02em; }
        .inv-title span { color: #ea580c; }
        .inv-sub { margin: 3px 0 0; font-size: 13.5px; color: #64748b; font-weight: 500; }

        .inv-header-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
        .inv-btn { display: inline-flex; align-items: center; gap: 7px; padding: 9px 16px; border-radius: 11px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; transition: all 0.2s ease; border: 1.5px solid transparent; }
        .inv-btn-refresh { background: #fff; border-color: #fed7aa; color: #c2410c; box-shadow: 0 2px 6px rgba(15,23,42,0.04); }
        .inv-btn-refresh:hover:not(:disabled) { background: #fff7ed; border-color: #ea580c; transform: translateY(-1px); }
        .inv-btn-refresh:disabled { opacity: 0.6; cursor: wait; }
        .inv-btn-export { background: linear-gradient(135deg, #f97316, #ea580c); color: #fff; box-shadow: 0 4px 12px rgba(234,88,12,0.28); }
        .inv-btn-export:hover { background: linear-gradient(135deg, #ea580c, #c2410c); transform: translateY(-1px); box-shadow: 0 6px 16px rgba(234,88,12,0.36); }
        .inv-spin { animation: inv-rot 0.8s linear infinite; }
        @keyframes inv-rot { to { transform: rotate(360deg); } }

        /* ── KPI Summary Cards ── */
        .inv-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
        .inv-card { background: #fff; border-radius: 16px; padding: 16px 18px; border: 1px solid #e2e8f0; box-shadow: 0 2px 10px rgba(15,23,42,0.03); display: flex; align-items: center; gap: 14px; transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .inv-card:hover { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(15,23,42,0.07); }
        .inv-card-icon { width: 46px; height: 46px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 21px; background: var(--icon-bg, #f1f5f9); }
        .inv-card-body { min-width: 0; }
        .inv-card h4 { margin: 0 0 2px; font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
        .inv-card .value { margin: 0; font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.15; font-variant-numeric: tabular-nums; }
        .inv-card .note { margin: 2px 0 0; font-size: 11px; color: #94a3b8; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        /* ── Filter Bar ── */
        .inv-filters { background: #fff; border-radius: 16px; padding: 14px 16px; border: 1px solid #e2e8f0; margin-bottom: 20px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; box-shadow: 0 2px 8px rgba(15,23,42,0.03); }
        .inv-search-wrap { position: relative; flex: 1; min-width: 220px; }
        .inv-search-ico { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
        .inv-search { width: 100%; padding: 9.5px 14px 9.5px 38px; border: 1.5px solid #e2e8f0; border-radius: 11px; outline: none; font-size: 13.5px; font-family: inherit; background: #f8fafc; color: #0f172a; transition: all 0.2s; }
        .inv-search:focus { background: #fff; border-color: #ea580c; box-shadow: 0 0 0 3px rgba(234,88,12,0.12); }

        .inv-filter-pills { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
        .inv-pill { padding: 7px 13px; border-radius: 999px; border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; font-size: 12.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: all 0.18s; }
        .inv-pill:hover:not(.active) { background: #fff7ed; border-color: #fed7aa; color: #ea580c; }
        .inv-pill.active { background: #ea580c; border-color: #ea580c; color: #fff; box-shadow: 0 3px 10px rgba(234,88,12,0.25); }

        .inv-date-group { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
        .inv-date-input { padding: 7px 11px; border: 1.5px solid #cbd5e1; border-radius: 10px; font-family: inherit; font-size: 12.5px; color: #334155; outline: none; background: #fff; }
        .inv-date-input:focus { border-color: #ea580c; }
        .inv-clear-btn { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 7px 13px; border-radius: 999px; font-weight: 600; cursor: pointer; font-size: 12px; transition: all 0.2s; font-family: inherit; }
        .inv-clear-btn:hover { background: #fee2e2; }

        /* ── Alerts ── */
        .inv-alert { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-radius: 12px; margin-bottom: 18px; font-size: 13px; font-weight: 600; }
        .inv-alert.err { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
        .inv-alert.info { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; font-weight: 500; }
        .inv-alert button { background: #fff; border: 1px solid currentColor; color: inherit; border-radius: 8px; padding: 5px 14px; font-weight: 700; cursor: pointer; font-family: inherit; }

        /* ── Table Card ── */
        .inv-table-wrap { background: #fff; border-radius: 18px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(15,23,42,0.04); margin-bottom: 24px; }
        .inv-table-scroll { overflow-x: auto; }
        .inv-table { width: 100%; border-collapse: collapse; min-width: 920px; text-align: left; font-size: 13.5px; }
        .inv-table th { background: #f8fafc; padding: 13px 18px; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
        .inv-table td { padding: 13px 18px; border-bottom: 1px solid #f1f5f9; color: #334155; vertical-align: middle; }
        .inv-table tbody tr { cursor: pointer; transition: background 0.15s ease; }
        .inv-table tbody tr:last-child td { border-bottom: none; }
        .inv-table tbody tr:hover td { background: #fff7ed; }
        .inv-table .r { text-align: right; }
        .inv-table .c { text-align: center; }

        .inv-uid { font-weight: 700; color: #ea580c; font-size: 12px; background: #fff7ed; padding: 4px 10px; border-radius: 8px; border: 1px solid #fed7aa; display: inline-block; white-space: nowrap; font-variant-numeric: tabular-nums; }
        .status-badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 11px; border-radius: 999px; font-size: 11.5px; font-weight: 700; text-transform: capitalize; background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
        .status-badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #16a34a; }
        .inv-subtext { font-size: 11.5px; color: #94a3b8; margin-top: 2px; }
        .inv-cust { display: flex; align-items: center; gap: 11px; }
        .inv-avatar { flex: none; width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, #ffedd5, #fed7aa); color: #c2410c; font-weight: 800; font-size: 12px; display: flex; align-items: center; justify-content: center; }
        .inv-view-btn { padding: 6px 13px; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; color: #0f172a; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; transition: all 0.18s; }
        .inv-view-btn:hover { background: #ea580c; border-color: #ea580c; color: #fff; }
        .inv-amount { font-weight: 800; font-size: 14.5px; color: #0f172a; white-space: nowrap; font-variant-numeric: tabular-nums; }

        /* Skeleton */
        .inv-skel td { padding: 16px 18px; }
        .inv-skel i { display: block; height: 14px; border-radius: 6px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: inv-shimmer 1.2s infinite; }
        @keyframes inv-shimmer { to { background-position: -200% 0; } }

        /* Pagination */
        .inv-pagination { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 13px 18px; background: #fcfcfd; border-top: 1px solid #e2e8f0; }
        .inv-page-info { font-size: 13px; color: #64748b; font-weight: 500; }
        .inv-page-controls { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
        .inv-page-btn { min-width: 34px; padding: 6px 11px; border: 1px solid #e2e8f0; background: #fff; border-radius: 8px; font-size: 12.5px; font-weight: 600; color: #334155; cursor: pointer; transition: all 0.18s; font-family: inherit; }
        .inv-page-btn:hover:not(:disabled) { background: #fff7ed; border-color: #fed7aa; color: #ea580c; }
        .inv-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .inv-page-btn.active { background: #ea580c; border-color: #ea580c; color: #fff; }
        .inv-page-gap { padding: 0 3px; color: #94a3b8; }

        .inv-empty { padding: 54px 20px; text-align: center; color: #64748b; font-size: 14px; }
        .inv-empty b { display: block; font-size: 16px; color: #1e293b; margin-bottom: 6px; }

        /* ── Charts Section ── */
        .inv-charts-section { background: #fff; border-radius: 18px; padding: 20px 22px; border: 1px solid #e2e8f0; box-shadow: 0 4px 16px rgba(15,23,42,0.04); }
        .inv-charts-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
        .inv-section-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; }
        .inv-charts-title { font-size: 16px; font-weight: 700; color: #0f172a; }
        .inv-chart-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
        .inv-chart-tab { padding: 6px 14px; border-radius: 999px; border: 1px solid #e2e8f0; background: #f8fafc; font-size: 12px; font-weight: 600; color: #64748b; cursor: pointer; transition: all 0.2s; font-family: inherit; }
        .inv-chart-tab.active { background: #0f172a; border-color: #0f172a; color: #fff; }
        .inv-chart-tab:hover:not(.active) { background: #fff7ed; border-color: #fed7aa; color: #ea580c; }
        .inv-chart-container { width: 100%; height: 270px; }
        .inv-chart-empty { height: 220px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #94a3b8; font-size: 13.5px; font-weight: 500; gap: 8px; }
        .pie-legend { display: flex; flex-direction: column; gap: 7px; justify-content: center; }
        .pie-legend-item { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #334155; font-weight: 500; }
        .pie-legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .pie-legend-val { margin-left: auto; font-weight: 700; color: #0f172a; font-variant-numeric: tabular-nums; }

        /* ── Printable Invoice Receipt Modal ── */
        .inv-modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(4px); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 16px; }
        .inv-modal { background: #fff; width: min(680px, 100%); max-height: 90vh; overflow-y: auto; border-radius: 20px; box-shadow: 0 28px 70px rgba(15,23,42,0.32); display: flex; flex-direction: column; }
        .inv-modal-head { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #fff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
        .inv-modal-brand { font-size: 19px; font-weight: 800; letter-spacing: 0.3px; color: #fff; }
        .inv-modal-brand span { color: #fb923c; }
        .inv-modal-meta { font-size: 12px; color: #cbd5e1; margin-top: 3px; }
        .inv-modal-close { background: rgba(255,255,255,0.12); border: none; color: #fff; width: 32px; height: 32px; border-radius: 50%; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s; }
        .inv-modal-close:hover { background: rgba(255,255,255,0.24); }
        .inv-modal-body { padding: 22px 24px; }
        .inv-modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px; }
        .inv-modal-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin-bottom: 3px; }
        .inv-modal-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 18px; }
        .inv-modal-table th { text-align: left; padding: 10px 12px; background: #fff7ed; color: #c2410c; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1.5px solid #fed7aa; }
        .inv-modal-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
        .inv-modal-total { display: flex; justify-content: space-between; align-items: center; background: #fff7ed; border: 1.5px solid #fed7aa; border-radius: 14px; padding: 14px 18px; }
        .inv-modal-total-label { font-size: 13px; font-weight: 700; color: #9a3412; text-transform: uppercase; letter-spacing: 0.05em; }
        .inv-modal-total-val { font-size: 22px; font-weight: 800; color: #ea580c; font-variant-numeric: tabular-nums; }
        .inv-modal-foot { padding: 14px 24px 20px; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #f1f5f9; }

        @media (max-width: 1024px) {
          .inv-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 640px) {
          .inv-container { padding: 76px 12px 20px; }
          .inv-title { font-size: 21px; }
          .inv-stats { grid-template-columns: 1fr 1fr; gap: 10px; }
          .inv-card { padding: 12px 13px; gap: 10px; }
          .inv-card-icon { display: none; }
          .inv-card .value { font-size: 18px; }
          .inv-modal-grid { grid-template-columns: 1fr; }
        }
        @media print {
          .inv-header, .inv-stats, .inv-filters, .inv-table-wrap, .inv-charts-section, .inv-modal-foot, .inv-modal-close { display: none !important; }
          .inv-modal-backdrop { position: static; background: none; backdrop-filter: none; padding: 0; }
          .inv-modal { box-shadow: none; max-height: none; width: 100%; border: 1px solid #e2e8f0; }
        }
      `}</style>

      <div className="inv-container">
        {/* ── Header ── */}
        <div className="inv-header">
          <div>
            <h1 className="inv-title">
              Invoice <span>&amp; Orders</span>
            </h1>
            <p className="inv-sub">Click any invoice row to preview or print the full receipt</p>
          </div>
          <div className="inv-header-actions">
            <button
              className="inv-btn inv-btn-refresh"
              onClick={() => loadInvoices(true)}
              disabled={loading}
              aria-label="Refresh invoices"
            >
              <svg
                className={loading ? "inv-spin" : ""}
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <polyline points="21 3 21 9 15 9" />
              </svg>
              {loading ? "Loading..." : "Refresh"}
            </button>

            <button className="inv-btn inv-btn-export" onClick={handleExportCSV}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export CSV
            </button>
          </div>
        </div>

        {/* ── Summary KPI Cards ── */}
        <div className="inv-stats">
          <div className="inv-card" style={{ ["--icon-bg" as string]: "#fff7ed" }}>
            <div className="inv-card-icon">📋</div>
            <div className="inv-card-body">
              <h4>Total Orders</h4>
              <p className="value">{totalOrders}</p>
              <p className="note">{completedCount} completed overall</p>
            </div>
          </div>

          <div className="inv-card" style={{ ["--icon-bg" as string]: "#f0fdf4" }}>
            <div className="inv-card-icon">💰</div>
            <div className="inv-card-body">
              <h4>Total Revenue</h4>
              <p className="value" style={{ color: "#15803d" }}>{inrShort(totalRevenue)}</p>
              <p className="note">Avg {inr(avgOrder)} / order</p>
            </div>
          </div>

          <div className="inv-card" style={{ ["--icon-bg" as string]: "#eff6ff" }}>
            <div className="inv-card-icon">📦</div>
            <div className="inv-card-body">
              <h4>Products Sold</h4>
              <p className="value" style={{ color: "#0369a1" }}>{totalProductsCount}</p>
              <p className="note">Items across orders</p>
            </div>
          </div>

          <div className="inv-card" style={{ ["--icon-bg" as string]: "#faf5ff" }}>
            <div className="inv-card-icon">🏷️</div>
            <div className="inv-card-body">
              <h4>Categories</h4>
              <p className="value" style={{ color: "#6d28d9" }}>{uniqueProductTypes}</p>
              <p className="note">Product types sold</p>
            </div>
          </div>
        </div>

        {/* ── Search & Quick Filter Pills ── */}
        <div className="inv-filters">
          <div className="inv-search-wrap">
            <svg className="inv-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="inv-search"
              placeholder="Search customer, mobile, city or invoice ID..."
              aria-label="Search invoices"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="inv-filter-pills">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`inv-pill${filterType === opt.key ? " active" : ""}`}
                onClick={() => {
                  setFilterType(opt.key);
                  if (opt.key !== "custom") {
                    setStartDate("");
                    setEndDate("");
                  }
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filterType === "custom" && (
            <div className="inv-date-group">
              <input type="date" className="inv-date-input" aria-label="From date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <span style={{ color: "#64748b", fontSize: 13, fontWeight: 700 }}>→</span>
              <input type="date" className="inv-date-input" aria-label="To date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          )}

          {hasFilters && (
            <button
              className="inv-clear-btn"
              onClick={() => {
                setSearchQuery("");
                setFilterType("all");
                setStartDate("");
                setEndDate("");
              }}
            >
              ✕ Clear
            </button>
          )}
        </div>

        {error && (
          <div className="inv-alert err" role="alert">
            <span>{error}</span>
            <button onClick={() => loadInvoices(true)}>Retry</button>
          </div>
        )}

        {noDatesFromApi && !error && (
          <div className="inv-alert info" role="status">
            <span>
              The customers API is not sending an order date, so the Date column is empty and date filters cannot filter yet.
            </span>
          </div>
        )}

        {/* ── Invoice Table ── */}
        <div className="inv-table-wrap">
          {loading && invoices.length === 0 ? (
            <div className="inv-table-scroll">
              <table className="inv-table" aria-busy="true">
                <tbody>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <tr className="inv-skel" key={i}>
                      {Array.from({ length: 8 }).map((__, j) => (
                        <td key={j}>
                          <i />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : paginatedInvoices.length === 0 ? (
            <div className="inv-empty">
              {completedCount === 0 && !hasFilters ? (
                <>
                  <b>No completed invoices yet</b>
                  Orders appear here once they are marked as completed.
                </>
              ) : (
                <>
                  <b>No matching invoices</b>
                  Try clearing your search or choosing a different date filter.
                </>
              )}
            </div>
          ) : (
            <>
              <div className="inv-table-scroll">
                <table className="inv-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Invoice ID</th>
                      <th>Customer</th>
                      <th>Location</th>
                      <th>Products</th>
                      <th>Status</th>
                      <th className="r">Net Amount</th>
                      <th className="c">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedInvoices.map((inv, idx) => {
                      const dateStr = getInvoiceDate(inv);
                      const qty = qtyOf(inv);
                      const productLine = inv.product_type || "";
                      return (
                        <tr
                          key={inv.id ?? `${inv.customer_uid}-${idx}`}
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <td style={{ whiteSpace: "nowrap", fontWeight: 600 }}>
                            {formatDate(dateStr)}
                            {formatTime(dateStr) && (
                              <div className="inv-subtext">{formatTime(dateStr)}</div>
                            )}
                          </td>
                          <td>
                            <span className="inv-uid">{inv.customer_uid || "N/A"}</span>
                          </td>
                          <td>
                            <div className="inv-cust">
                              <span className="inv-avatar" aria-hidden="true">
                                {initialsOf(inv.cus_name)}
                              </span>
                              <div>
                                <div style={{ fontWeight: 700, color: "#0f172a" }}>
                                  {inv.cus_name}
                                </div>
                                <div className="inv-subtext">{inv.cus_mobileNumber}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: "#334155" }}>
                              {inv.city || "—"}
                            </div>
                            <div className="inv-subtext">
                              {[inv.area, inv.state].filter(Boolean).join(", ")}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{qty} Items</div>
                            <div
                              className="inv-subtext"
                              style={{
                                maxWidth: "180px",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {productLine || "N/A"}
                            </div>
                          </td>
                          <td>
                            <span className="status-badge">
                              {inv.sentTocustomer || "Completed"}
                            </span>
                          </td>
                          <td className="r">
                            <span className="inv-amount">
                              {inr(Number(inv.net_amount || 0))}
                            </span>
                          </td>
                          <td className="c">
                            <button
                              type="button"
                              className="inv-view-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedInvoice(inv);
                              }}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="inv-pagination">
                <div className="inv-page-info">
                  Showing <b>{(currentPage - 1) * ITEMS_PER_PAGE + 1}</b>–
                  <b>{Math.min(currentPage * ITEMS_PER_PAGE, filteredInvoices.length)}</b> of{" "}
                  <b>{filteredInvoices.length}</b> invoices
                </div>
                <div className="inv-page-controls">
                  <button
                    className="inv-page-btn"
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    ← Prev
                  </button>
                  {getPageList(currentPage, totalPages).map((p, i) =>
                    p === "…" ? (
                      <span className="inv-page-gap" key={`gap-${i}`}>
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        className={`inv-page-btn${p === currentPage ? " active" : ""}`}
                        onClick={() => setCurrentPage(p)}
                        aria-current={p === currentPage ? "page" : undefined}
                      >
                        {p}
                      </button>
                    )
                  )}
                  <button
                    className="inv-page-btn"
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages || totalPages === 0}
                  >
                    Next →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* ── Sales Analytics Charts ── */}
        <div className="inv-charts-section">
          <div className="inv-charts-header">
            <div>
              <div className="inv-section-label">Analytics</div>
              <div className="inv-charts-title">Sales Performance</div>
            </div>
            <div className="inv-chart-tabs">
              {(["bar", "line", "pie"] as const).map((tab) => (
                <button
                  key={tab}
                  className={`inv-chart-tab${activeChart === tab ? " active" : ""}`}
                  onClick={() => setActiveChart(tab)}
                >
                  {tab === "bar" ? "Monthly" : tab === "line" ? "Daily Trend" : "By Category"}
                </button>
              ))}
            </div>
          </div>

          {noChartData ? (
            <div className="inv-chart-empty">No invoice data available to display charts</div>
          ) : activeChart === "bar" ? (
            <div className="inv-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyBarData} margin={{ top: 10, right: 16, left: 6, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b", fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" orientation="left" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#ea580c" }} axisLine={false} tickLine={false} tickFormatter={inrShort} />
                  <RechartsTooltip content={<ChartTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontWeight: 600 }} />
                  <Bar yAxisId="left" dataKey="Orders" fill="#94a3b8" radius={[6, 6, 0, 0]} name="Orders" />
                  <Bar yAxisId="right" dataKey="Revenue" fill="#ea580c" radius={[6, 6, 0, 0]} name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : activeChart === "line" ? (
            <div className="inv-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyLineData} margin={{ top: 10, right: 16, left: 6, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" orientation="left" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#ea580c" }} axisLine={false} tickLine={false} tickFormatter={inrShort} />
                  <RechartsTooltip content={<ChartTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontWeight: 600 }} />
                  <Line yAxisId="left" type="monotone" dataKey="Orders" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 4, fill: "#0284c7" }} activeDot={{ r: 6 }} name="Orders" />
                  <Line yAxisId="right" type="monotone" dataKey="Sales" stroke="#ea580c" strokeWidth={2.5} dot={{ r: 4, fill: "#ea580c" }} activeDot={{ r: 6 }} name="Sales" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap", minHeight: 270 }}>
              <div style={{ flex: "0 0 auto", width: 250, height: 250 }}>
                {pieData.length === 0 ? (
                  <div className="inv-chart-empty">No category data</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={106}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip formatter={(value: any, name: any) => [inr(Number(value) || 0), String(name ?? "")]} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="pie-legend" style={{ flex: 1, minWidth: 160 }}>
                {pieData.map((entry, i) => (
                  <div className="pie-legend-item" key={entry.name}>
                    <div className="pie-legend-dot" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span style={{ flex: 1, fontWeight: 600 }}>{entry.name}</span>
                    <span className="pie-legend-val">{inrShort(entry.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Printable Invoice Receipt Modal ── */}
      {selectedInvoice && (
        <div
          className="inv-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedInvoice(null)}
        >
          <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
            <div className="inv-modal-head">
              <div>
                <div className="inv-modal-brand">
                  LEO <span>ROYAL</span> CRACKERS
                </div>
                <div className="inv-modal-meta">
                  1C/586, Mela Gandhi Nagar, Sattur - 626203, Tamil Nadu
                </div>
              </div>
              <button
                className="inv-modal-close"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close invoice"
              >
                ×
              </button>
            </div>

            <div className="inv-modal-body">
              <div className="inv-modal-grid">
                <div>
                  <div className="inv-modal-label">Invoice ID</div>
                  <div style={{ fontWeight: 800, color: "#ea580c" }}>
                    {selectedInvoice.customer_uid || "N/A"}
                  </div>
                </div>
                <div>
                  <div className="inv-modal-label">Date</div>
                  <div style={{ fontWeight: 700, color: "#0f172a" }}>
                    {formatDate(getInvoiceDate(selectedInvoice))}{" "}
                    {formatTime(getInvoiceDate(selectedInvoice))}
                  </div>
                </div>
                <div>
                  <div className="inv-modal-label">Billed To</div>
                  <div style={{ fontWeight: 700, color: "#0f172a" }}>
                    {selectedInvoice.cus_name}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    {selectedInvoice.cus_mobileNumber}
                  </div>
                </div>
                <div>
                  <div className="inv-modal-label">Delivery Location</div>
                  <div style={{ fontWeight: 600, color: "#334155" }}>
                    {[selectedInvoice.area, selectedInvoice.city, selectedInvoice.state]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </div>
                </div>
              </div>

              <table className="inv-modal-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th style={{ textAlign: "right" }}>Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedInvoice.products && Array.isArray(selectedInvoice.products) && selectedInvoice.products.length > 0 ? (
                    selectedInvoice.products.map((p: any, i: number) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td style={{ fontWeight: 600 }}>{p.product_name || "Item"}</td>
                        <td style={{ color: "#64748b" }}>{p.product_type || "—"}</td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{Number(p.quantity) || 1}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ textAlign: "center", color: "#94a3b8" }}>
                        {qtyOf(selectedInvoice)} items ({selectedInvoice.product_type || "Various"})
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="inv-modal-total">
                <span className="inv-modal-total-label">Grand Total (Net Amount)</span>
                <span className="inv-modal-total-val">
                  {inr(Number(selectedInvoice.net_amount || 0))}
                </span>
              </div>
            </div>

            <div className="inv-modal-foot">
              <button
                className="inv-btn inv-btn-refresh"
                onClick={() => setSelectedInvoice(null)}
              >
                Close
              </button>
              <button
                className="inv-btn inv-btn-export"
                onClick={() => window.print()}
              >
                Print Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
