import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Box,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    IconButton,
    Switch,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    CircularProgress,
    TextField,
    InputAdornment,
    Avatar,
    Checkbox,
    Badge,
    TablePagination,
    Chip,
    Tooltip,
    Popper,
    Grow,
    ClickAwayListener,
    MenuList,
    MenuItem,
    ListItemIcon,
    ListItemText,
    useMediaQuery,
    useTheme
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import PrintIcon from "@mui/icons-material/Print";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import logo from "../../../assets/finallogo.png";
import {
    fetchPendingCustomers,
    fetchCompletedCustomers,
    updateCustomer,
    deleteCustomerOrderByUid,
    fetchCustomerProducts,
    fetchOffers,
    fetchOfferProducts,
    type CustomerData,
    type CustomerProductPayload
} from "../services/customersApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";
import Navbar from "../../dashboard/components/Navbar";

interface GroupedOrder {
    customer_uid: string;
    customerName: string;
    mobile: string;
    area: string;
    city: string;
    state: string;
    note: string;
    handlingFee: number;
    items: CustomerProductPayload[];
    totalMrp: number;
    totalNet: number;
    paymentStatus: boolean;
    sentStatus: string;
}

const SHOP_PHONE = "";

const formatPrice = (n: number) => `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Generates custom PDF filename: CustomerName_Last4Digits.pdf
 * Example: Selvam_9203.pdf
 */
const getPdfFileName = (customerName: string, customerUid: string): string => {
    const cleanName = (customerName || "Customer")
        .trim()
        .replace(/[^a-zA-Z0-9]/g, "") || "Customer";

    const endMatch = (customerUid || "").match(/(\d{4})$/);
    let last4 = endMatch ? endMatch[1] : "";

    if (!last4) {
        const allDigits = (customerUid || "").replace(/\D/g, "");
        last4 = allDigits.slice(-4);
    }

    if (!last4) {
        last4 = (customerUid || "").slice(-4);
    }

    return `${cleanName}_${last4 || "0000"}.pdf`;
};

const loadLogo = () =>
    new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = logo;
    });

const headCellSx = {
    fontWeight: 700,
    color: "#ffffff",
    py: { xs: 1.5, sm: 2 },
    px: { xs: 1.2, sm: 2 },
    fontSize: { xs: "0.7rem", sm: "0.8rem" },
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
    borderBottom: "none",
    whiteSpace: "nowrap",
};

const cellSx = {
    fontSize: { xs: "0.72rem", sm: "0.85rem" },
    p: { xs: 1.2, sm: 1.8 }
};

const CustomerDetails: React.FC = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [loading, setLoading] = useState<boolean>(true);

    const [pendingOrdersList, setPendingOrdersList] = useState<GroupedOrder[]>([]);
    const [completedOrdersList, setCompletedOrdersList] = useState<GroupedOrder[]>([]);

    const [statusUpdating, setStatusUpdating] = useState<Record<string, boolean>>({});

    const [pendingPage, setPendingPage] = useState(0);
    const [pendingRowsPerPage, setPendingRowsPerPage] = useState(5);
    const [completedPage, setCompletedPage] = useState(0);
    const [completedRowsPerPage, setCompletedRowsPerPage] = useState(5);

    const [pendingSearchText, setPendingSearchText] = useState<string>("");
    const [completedSearchText, setCompletedSearchText] = useState<string>("");

    const [previewOrder, setPreviewOrder] = useState<GroupedOrder | null>(null);
    const [comboDialog, setComboDialog] = useState<{
        open: boolean;
        loading: boolean;
        items: any[];
        offerCode: string;
        title: string;
    }>({ open: false, loading: false, items: [], offerCode: "", title: "" });

    const [pdfLoading, setPdfLoading] = useState<string | null>(null);
    const [offersCache, setOffersCache] = useState<any[]>([]);
    const navigate = useNavigate();
    const [orderPicker, setOrderPicker] = useState<GroupedOrder | null>(null);

    // "More actions" dropdown (3-dots menu) state
    const [actionMenu, setActionMenu] = useState<{
        anchorEl: HTMLElement | null;
        order: GroupedOrder | null;
        isCompleted: boolean;
    }>({ anchorEl: null, order: null, isCompleted: false });

    const menuCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const cancelMenuClose = () => {
        if (menuCloseTimer.current) {
            clearTimeout(menuCloseTimer.current);
            menuCloseTimer.current = null;
        }
    };
    // Opens on mouse hover (desktop) or tap (mobile)
    const openActionMenu = (e: React.MouseEvent<HTMLElement>, order: GroupedOrder, isCompleted: boolean) => {
        cancelMenuClose();
        setActionMenu({ anchorEl: e.currentTarget, order, isCompleted });
    };
    const closeActionMenu = () => {
        cancelMenuClose();
        setActionMenu({ anchorEl: null, order: null, isCompleted: false });
    };
    // Small delay so the menu doesn't vanish while the mouse moves from the button to the menu
    const scheduleMenuClose = () => {
        cancelMenuClose();
        menuCloseTimer.current = setTimeout(closeActionMenu, 180);
    };

    const [confirmDialog, setConfirmDialog] = useState<{
        open: boolean;
        type: 'payment' | 'sent' | null;
        order: GroupedOrder | null;
        newStatus?: string;
    }>({ open: false, type: null, order: null });

    const [confirmLoading, setConfirmLoading] = useState<boolean>(false);

    const triggerToast = (message: string, severity: "success" | "error" | "info" | "warning" = "success") => {
        if (severity === "success") {
            showSuccessToast(message);
        } else if (severity === "error") {
            showErrorToast(message);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Load saved offers once, so combo lines can be detected accurately
    useEffect(() => {
        (async () => {
            try {
                const raw = await fetchOffers();
                setOffersCache(Array.isArray(raw) ? raw : (raw as any)?.data || []);
            } catch (e) {
                console.error("Failed to load offers for combo detection:", e);
            }
        })();
    }, []);

    // TEMP DEBUG: shows which line items are detected as combo (remove after checking)
    useEffect(() => {
        if (previewOrder) {
            console.table(previewOrder.items.map((it: any) => ({
                product_type: it.product_type,
                product_name: it.product_name,
                product_id: it.product_id,
                has_offer: it.has_offer,
                detectedAsCombo: isComboItem(it),
            })));
        }
    }, [previewOrder, offersCache]);

    const loadData = async () => {
        try {
            setLoading(true);
            const [pendingData, completedData] = await Promise.all([
                fetchPendingCustomers(),
                fetchCompletedCustomers()
            ]);

            setPendingOrdersList(mapCustomers(pendingData));
            setCompletedOrdersList(mapCustomers(completedData));
        } catch (error) {
            console.error("Error fetching customers:", error);
            triggerToast("Failed to load customer orders.", "error");
        } finally {
            setLoading(false);
        }
    };

    const mapCustomers = (data: CustomerData[]): GroupedOrder[] => {
        return data.map(curr => ({
            customer_uid: curr.customer_uid,
            customerName: curr.cus_name || "Customer",
            mobile: curr.cus_mobileNumber || "",
            area: curr.area || "",
            city: curr.city || "",
            state: curr.state || "",
            note: curr.note || "",
            handlingFee: parseFloat(String(curr.Hand_fee)) || 0,
            items: curr.products || [],
            totalMrp: parseFloat(String(curr.total_mrp)) || 0,
            totalNet: parseFloat(String(curr.total_net_amount)) || 0,
            paymentStatus: curr.Payment === true || curr.Payment === 'Yes',
            sentStatus: curr.sentTocustomer || 'Pending',
        }));
    };

    const handlePaymentClick = (order: GroupedOrder) => {
        if (order.paymentStatus || order.sentStatus === 'Completed') return;
        setConfirmDialog({ open: true, type: 'payment', order });
    };

    const handleSentClick = (order: GroupedOrder, isChecked: boolean) => {
        if (!order.paymentStatus || order.sentStatus === 'Completed') return;
        const newStatus = isChecked ? 'Completed' : 'Pending';
        setConfirmDialog({ open: true, type: 'sent', order, newStatus });
    };

    const confirmAction = async () => {
        const { type, order, newStatus } = confirmDialog;
        if (!order || confirmLoading) return;

        try {
            setConfirmLoading(true);
            setStatusUpdating(prev => ({ ...prev, [order.customer_uid]: true }));

            if (type === 'payment') {
                await updateCustomer({ customer_uid: order.customer_uid, Payment: 'Yes' });
                triggerToast(`Payment recorded for ${order.customerName}`, "success");
            } else if (type === 'sent') {
                await updateCustomer({ customer_uid: order.customer_uid, sentTocustomer: newStatus });

                // Requirement 5: Trigger exact customer notification message
                if (newStatus === 'Completed') {
                    const message = `Hi ${order.customerName},\n\nYour order has been packed and will be dispatched via courier shortly.\nPlease let us know once you receive it.\n\nHave a safe and Happy Diwali with your friends and family!\n\nThanks,\nLeo Royal Crackers`;

                    let mobileNumber = order.mobile.replace(/\D/g, '');
                    if (mobileNumber.length === 10) {
                        mobileNumber = '91' + mobileNumber;
                    }

                    if (mobileNumber) {
                        const waUrl = `https://wa.me/${mobileNumber}?text=${encodeURIComponent(message)}`;
                        window.open(waUrl, "_blank");
                    }

                    triggerToast(`Order completed & notification prepared for ${order.customerName}.`, "success");
                }
            }

            setConfirmDialog({ open: false, type: null, order: null });
            await loadData();
        } catch (error) {
            console.error("Update Failed:", error);
            triggerToast("Action update failed. Please try again.", "error");
        } finally {
            setConfirmLoading(false);
            if (order) {
                setStatusUpdating(prev => ({ ...prev, [order.customer_uid]: false }));
            }
        }
    };

    // has_offer is TRUE for every discounted product, so it cannot tell a combo from a normal product.
    // A line is a real combo only if it matches an actual saved offer (offer id + offer net price).
    const isOfferLine = (item: CustomerProductPayload): boolean => {
        if (!offersCache.length) return false;
        const rawId = String((item as any).product_id ?? "").trim();
        const cleanId = rawId.replace(/\D/g, "");
        if (!cleanId || cleanId === "0") return false;
        const net = parseFloat(String(item.net_amount)) || 0;

        return offersCache.some((o: any) => {
            const key = String(o.offer_id ?? o.offer ?? o.id ?? "");
            const idOk =
                key === rawId ||
                key === cleanId ||
                (cleanId.length >= 4 && key.endsWith(cleanId)) ||
                key.slice(-4) === cleanId.padStart(4, "0");
            if (!idOk) return false;

            const offerNet = Number(o.total_netprice);
            if (Number.isFinite(offerNet) && offerNet > 0 && net > 0) {
                return Math.abs(offerNet - net) <= net * 0.05; // offers are built within about +/-4% of the amount
            }
            return true;
        });
    };

    // Helper: checks if a line item is a Combo Offer
    const isComboItem = (item: CustomerProductPayload): boolean => {
        const type = String(item.product_type ?? "").trim().toLowerCase();
        const name = String(item.product_name ?? "").trim().toLowerCase();
        return (
            type === "combo offer" ||
            type.includes("combo") ||
            name.includes("combo offer") ||
            name.startsWith("combo") ||
            isOfferLine(item)
        );
    };

    const [deleteConfirmDialog, setDeleteConfirmDialog] = useState<{ open: boolean; order: GroupedOrder | null }>({
        open: false,
        order: null,
    });
    const [deleteLoading, setDeleteLoading] = useState(false);

    const handleConfirmDeleteOrder = async () => {
        if (!deleteConfirmDialog.order) return;
        setDeleteLoading(true);
        try {
            await deleteCustomerOrderByUid(deleteConfirmDialog.order.customer_uid);
            showSuccessToast("Order deleted successfully.");
            setDeleteConfirmDialog({ open: false, order: null });
            await loadData();
        } catch (error) {
            console.error("Failed to delete order:", error);
            showErrorToast("Failed to delete order. Please try again.");
        } finally {
            setDeleteLoading(false);
        }
    };

    const [customerEditDialog, setCustomerEditDialog] = useState<{ open: boolean; order: GroupedOrder | null }>({
        open: false,
        order: null,
    });
    const [customerEditForm, setCustomerEditForm] = useState({
        customerName: "",
        area: "",
        city: "",
        phoneNumber: "",
    });
    const [customerEditLoading, setCustomerEditLoading] = useState(false);

    const handleOpenCustomerEdit = (order: GroupedOrder) => {
        setCustomerEditForm({
            customerName: order.customerName || "",
            area: order.area || "",
            city: order.city || "",
            phoneNumber: order.mobile || "",
        });
        setCustomerEditDialog({ open: true, order });
    };

    const handleSaveCustomerDetails = async () => {
        if (!customerEditDialog.order) return;
        if (!customerEditForm.customerName.trim()) {
            showErrorToast("Customer name is required.");
            return;
        }
        if (!customerEditForm.phoneNumber.trim()) {
            showErrorToast("Phone number is required.");
            return;
        }
        setCustomerEditLoading(true);
        try {
            await updateCustomer({
                customer_uid: customerEditDialog.order.customer_uid,
                cus_name: customerEditForm.customerName.trim(),
                cus_mobileNumber: customerEditForm.phoneNumber.trim(),
                area: customerEditForm.area.trim(),
                city: customerEditForm.city.trim(),
            });
            showSuccessToast("Customer details updated successfully!");
            setCustomerEditDialog({ open: false, order: null });
            await loadData();
        } catch (error) {
            console.error("Failed to update customer details:", error);
            showErrorToast("Failed to update customer details. Please try again.");
        } finally {
            setCustomerEditLoading(false);
        }
    };

    const handleEditProductFromOrder = async (order: GroupedOrder) => {
        let items = order.items || [];
        if (!items || items.length === 0) {
            try {
                items = await fetchCustomerProducts(order.customer_uid);
            } catch (e) {
                console.error("Failed to fetch customer products", e);
            }
        }

        navigate("/admin/home", {
            state: {
                isEditingOrder: true,
                orderCustomerUid: order.customer_uid,
                customerData: {
                    customer_uid: order.customer_uid,
                    name: order.customerName,
                    mobile: order.mobile,
                    city: order.city,
                    town: order.city,
                    area: order.area,
                    state: order.state || "Tamil Nadu",
                    note: order.note || "",
                    handlingFee: order.handlingFee || 0,
                },
                orderItems: items,
            },
        });
    };

    /**
     * Requirement 1: Restore combo offer products resolution
     * Resolves products using multiple robust matching criteria:
     * - Flat OfferProducts list (has product_name & offer foreign key)
     * - Hierarchical OfferSingleData (offer_id with nested products)
     * - On-demand fetchOfferProducts(offer_id)
     * - Fallback to fetchOfferProducts() table dump
     */
    const getOfferItems = async (comboItem: CustomerProductPayload): Promise<any[]> => {
        try {
            const rawId = String((comboItem as any).product_id ?? "").trim();
            const cleanId = rawId.replace(/\D/g, "");
            const nameMatch = String(comboItem.product_name ?? "").match(/\d[\d,.]*/);
            const targetPrice = nameMatch
                ? Math.round(Number(nameMatch[0].replace(/,/g, "")))
                : Math.round(Number(comboItem.net_amount) || 0);

            // Strict offer-id match (no loose "endsWith('20')" / substring matches)
            const matchesOfferId = (key: string): boolean => {
                if (!cleanId || cleanId === "0") return false;
                if (key === rawId || key === cleanId) return true;
                if (cleanId.length >= 4 && key.endsWith(cleanId)) return true;
                return key.slice(-4) === cleanId.padStart(4, "0");
            };
            const filterOfferRows = (rows: any[]): any[] => {
                const byId = rows.filter((row: any) => matchesOfferId(String(row.offer ?? row.offer_id ?? "")));
                if (byId.length > 0) return byId;
                if (targetPrice > 0) {
                    return rows.filter((row: any) => String(row.offer ?? row.offer_id ?? "").includes(String(targetPrice)));
                }
                return [];
            };

            const offersRaw = await fetchOffers();
            const offers: any[] = Array.isArray(offersRaw) ? offersRaw : (offersRaw as any)?.data || [];

            // Case A: offers is already a flat list of OfferProduct rows (contains product_name)
            if (offers.length > 0 && offers[0] && ("product_name" in offers[0])) {
                const matched = filterOfferRows(offers);
                if (matched.length > 0) return matched;
            }

            // Case B: offers is a list of OfferSingleData summaries
            let matchedOffer = offers.find((o: any) => {
                const oid = String(o.offer_id ?? o.id ?? "");
                return matchesOfferId(oid);
            });

            // Match by target price / netprice
            if (!matchedOffer && targetPrice > 0) {
                matchedOffer = offers.find((o: any) => {
                    const oid = String(o.offer_id ?? "");
                    const m = oid.match(/\d+/);
                    const offerTarget = m ? Number(m[0]) : 0;
                    const offerNet = Math.round(Number(o.total_netprice) || 0);
                    return offerTarget === targetPrice || offerNet === targetPrice;
                });
            }

            // Fallback if only 1 offer exists
            if (!matchedOffer && offers.length === 1 && !("product_name" in offers[0])) {
                matchedOffer = offers[0];
            }

            if (matchedOffer) {
                // If nested products exist in the object
                for (const key of ["products", "items", "offer_products"]) {
                    const val = (matchedOffer as any)[key];
                    if (Array.isArray(val) && val.length > 0) {
                        return val;
                    }
                }

                // If not nested, fetch offer products via API using the offer_id
                if (matchedOffer.offer_id) {
                    const rows = await fetchOfferProducts(String(matchedOffer.offer_id));
                    const rowsList = Array.isArray(rows) ? rows : (rows as any)?.data || [];
                    if (rowsList.length > 0) return rowsList;
                }
            }

            // Case C: Fallback – fetch all offer products directly
            const allProductsRaw = await fetchOfferProducts();
            const allProducts: any[] = Array.isArray(allProductsRaw) ? allProductsRaw : (allProductsRaw as any)?.data || [];

            if (Array.isArray(allProducts) && allProducts.length > 0) {
                const matched = filterOfferRows(allProducts);
                if (matched.length > 0) return matched;
                // No match -> show nothing (never dump the whole offer-products table)
            }

            return [];
        } catch (e) {
            console.error("Failed to resolve combo offer products:", e);
            return [];
        }
    };

    /**
     * Requirement 1: Combo Icon click handler
     */
    const handleViewOffer = async (comboItem: CustomerProductPayload) => {
        const rawId = String((comboItem as any).product_id ?? "").trim();
        const priceDigits = comboItem.product_name.replace(/\D/g, "");
        const offerCode = rawId || priceDigits || "Combo";

        setComboDialog({
            open: true,
            loading: true,
            items: [],
            offerCode,
            title: comboItem.product_name
        });

        try {
            const matched = await getOfferItems(comboItem);
            setComboDialog(prev => ({ ...prev, loading: false, items: matched }));
        } catch (e) {
            console.error("Failed to load combo offer products dialog:", e);
            setComboDialog(prev => ({ ...prev, loading: false, items: [] }));
        }
    };

    const printOrderDetails = async (order: GroupedOrder) => {
        generatePDF(order, "print");
    };

    /**
     * Requirement 1 & 4:
     * - Restores combo products in print / PDF output
     * - Generates dynamic filename: CustomerName_Last4Digits.pdf
     */
    const generatePDF = async (order: GroupedOrder, mode: "download" | "print" = "download") => {
        setPdfLoading(order.customer_uid);
        const printWindow = mode === "print" ? window.open("", "_blank") : null;

        try {
            const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 15;
            const contentWidth = pageWidth - margin * 2;

            // Load Combo Offer Items before generating PDF so they appear in table
            const comboMap: Record<number, any[]> = {};
            for (let i = 0; i < order.items.length; i++) {
                if (isComboItem(order.items[i])) {
                    comboMap[i] = await getOfferItems(order.items[i]);
                }
            }

            const img = await loadLogo();

            const getTrimmedLogo = (): { data: string; ratio: number } | null => {
                if (!img) return null;
                try {
                    const c = document.createElement("canvas");
                    c.width = img.naturalWidth;
                    c.height = img.naturalHeight;
                    const ctx = c.getContext("2d");
                    if (!ctx || !c.width || !c.height) return null;
                    ctx.drawImage(img, 0, 0);
                    const { data } = ctx.getImageData(0, 0, c.width, c.height);
                    let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
                    for (let y = 0; y < c.height; y++) {
                        for (let x = 0; x < c.width; x++) {
                            const i = (y * c.width + x) * 4;
                            const isBg = data[i + 3] < 10 || (data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245);
                            if (!isBg) {
                                if (x < minX) minX = x;
                                if (x > maxX) maxX = x;
                                if (y < minY) minY = y;
                                if (y > maxY) maxY = y;
                            }
                        }
                    }
                    if (maxX < 0) return null;
                    const w = maxX - minX + 1;
                    const h = maxY - minY + 1;
                    const t = document.createElement("canvas");
                    t.width = w;
                    t.height = h;
                    const tctx = t.getContext("2d");
                    if (!tctx) return null;
                    tctx.drawImage(c, minX, minY, w, h, 0, 0, w, h);
                    return { data: t.toDataURL("image/png"), ratio: w / h };
                } catch {
                    return null;
                }
            };

            const trimmedLogo = getTrimmedLogo();
            const logoH = 24;
            const logoW = trimmedLogo ? logoH * trimmedLogo.ratio : logoH;
            const headerTop = 10;

            // Draw Header
            if (trimmedLogo) {
                doc.addImage(trimmedLogo.data, "PNG", margin, headerTop, logoW, logoH);
            } else if (img) {
                doc.addImage(img, "PNG", margin, headerTop, logoW, logoH);
            }

            const textX = margin + logoW + 8;
            doc.setTextColor(15, 23, 42);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(22);
            doc.text("Leo Royal Crackers", textX, headerTop + 9);

            doc.setFont("helvetica", "italic");
            doc.setFontSize(9.5);
            doc.setTextColor(234, 88, 12);
            doc.text("Sparkle more, spend less", textX, headerTop + 15);

            if (SHOP_PHONE) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(9);
                doc.setTextColor(71, 85, 105);
                doc.text(`Phone: ${SHOP_PHONE}`, textX, headerTop + 21);
            }

            doc.setTextColor(15, 23, 42);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(16);
            doc.text("TAX INVOICE", pageWidth - margin, headerTop + 9, { align: "right" });

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text(`Order ID: ${order.customer_uid}`, pageWidth - margin, headerTop + 15, { align: "right" });
            doc.setTextColor(100, 116, 139);
            doc.text(
                `Date: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`,
                pageWidth - margin, headerTop + 21, { align: "right" }
            );

            // Divider Line
            doc.setDrawColor(234, 88, 12);
            doc.setLineWidth(0.8);
            doc.line(margin, headerTop + logoH + 4, pageWidth - margin, headerTop + logoH + 4);

            // Billing Info Box
            const boxY = headerTop + logoH + 10;
            const padX = 6;
            const padY = 5;
            const lineH = 5.8;
            const valueX = margin + padX + 28;
            const valueW = contentWidth - padX * 2 - 28;

            const addressText = [order.area, order.city].filter(Boolean).join(", ") + (order.state ? ` - ${order.state}` : "");
            const addressLines: string[] = doc.splitTextToSize(addressText || "-", valueW);

            const boxH = padY * 2 + 4 + lineH * (3 + addressLines.length);

            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.4);
            doc.roundedRect(margin, boxY, contentWidth, boxH, 3, 3, "FD");

            let y = boxY + padY + 3.5;
            doc.setTextColor(15, 23, 42);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(9.5);
            doc.text("BILLED TO", margin + padX, y);

            doc.setFont("helvetica", "normal");
            y += lineH + 1.5;
            doc.text("Name:", margin + padX, y);
            doc.setFont("helvetica", "bold");
            doc.text(order.customerName, valueX, y);

            doc.setFont("helvetica", "normal");
            y += lineH;
            doc.text("Phone:", margin + padX, y);
            doc.text(order.mobile || "-", valueX, y);

            y += lineH;
            doc.text("Address:", margin + padX, y);
            doc.text(addressLines, valueX, y);

            y += lineH * addressLines.length;
            doc.text("Payment Status:", margin + padX, y);
            doc.setFont("helvetica", "bold");
            if (order.paymentStatus) { doc.setTextColor(22, 163, 74); } else { doc.setTextColor(220, 38, 38); }
            doc.text(order.paymentStatus ? "Paid" : "Unpaid", valueX, y);

            // Table Data Generation
            const tableRows: any[] = [];
            const subRows = new Set<number>();
            let rowIndex = 0;

            order.items.forEach((item, index) => {
                const qty = parseInt(String(item.quantity)) || 1;
                const mrp = parseFloat(String(item.mrp_price)) || 0;
                const net = parseFloat(String(item.net_amount)) || 0;

                tableRows.push([
                    index + 1,
                    `${item.product_type} - ${item.product_name}`,
                    qty,
                    mrp.toFixed(2),
                    net.toFixed(2),
                    (net * qty).toFixed(2)
                ]);
                rowIndex++;

                // Requirement 1: Nested Combo Offer Products rendered into print / PDF
                if (isComboItem(item) && comboMap[index] && comboMap[index].length > 0) {
                    comboMap[index].forEach((comboP) => {
                        subRows.add(rowIndex);
                        tableRows.push([
                            "",
                            `   ↳ ${comboP.product_type ? comboP.product_type + " - " : ""}${comboP.product_name}`,
                            comboP.quantity ?? comboP.qty ?? 1,
                            "-",
                            "-",
                            "-"
                        ]);
                        rowIndex++;
                    });
                }
            });

            autoTable(doc, {
                startY: boxY + boxH + 7,
                margin: { top: 14, left: margin, right: margin, bottom: 22 },
                head: [["#", "Product Description", "Qty", "MRP (Rs)", "Rate (Rs)", "Total (Rs)"]],
                body: tableRows,
                theme: "grid",
                showHead: "everyPage",
                headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold", halign: "center", valign: "middle" },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                styles: { fontSize: 9, cellPadding: 2.8, lineColor: [226, 232, 240], lineWidth: 0.2, textColor: [15, 23, 42], valign: "middle" },
                columnStyles: {
                    0: { cellWidth: 10, halign: 'center' },
                    1: { cellWidth: 'auto' },
                    2: { cellWidth: 14, halign: 'center' },
                    3: { cellWidth: 26, halign: 'right' },
                    4: { cellWidth: 26, halign: 'right' },
                    5: { cellWidth: 30, halign: 'right', fontStyle: 'bold' }
                },
                didParseCell: (data) => {
                    if (data.section === "body" && subRows.has(data.row.index)) {
                        data.cell.styles.fontStyle = "italic";
                        data.cell.styles.textColor = [100, 116, 139];
                        data.cell.styles.fillColor = [248, 250, 252];
                        if (data.column.index === 1) {
                            data.cell.styles.fontSize = 8.2;
                        }
                    }
                }
            });

            // Summary Box
            const discount = order.totalMrp - order.totalNet;
            const finalAmount = order.totalNet + order.handlingFee;

            const summaryRows = [
                { label: "Total MRP", value: order.totalMrp.toFixed(2), color: [15, 23, 42] }
            ];
            if (discount > 0) summaryRows.push({ label: "Discount", value: `- ${discount.toFixed(2)}`, color: [22, 163, 74] });
            summaryRows.push({ label: "Handling Fee", value: `+ ${order.handlingFee.toFixed(2)}`, color: [15, 23, 42] });

            const rowH = 6.5;
            const sumW = 82;
            const sumH = 5 + summaryRows.length * rowH + 11;
            const sumX = pageWidth - margin - sumW;
            let sumY = (doc as any).lastAutoTable.finalY + 7;

            if (sumY + sumH > pageHeight - 20) {
                doc.addPage();
                sumY = margin;
            }

            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.4);
            doc.roundedRect(sumX, sumY, sumW, sumH, 3, 3, "FD");

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9.5);
            summaryRows.forEach((r, i) => {
                const curY = sumY + 5 + rowH * i + 3.2;
                doc.setTextColor(r.color[0], r.color[1], r.color[2]);
                doc.text(r.label, sumX + 5, curY);
                doc.text(r.value, sumX + sumW - 5, curY, { align: "right" });
            });

            const lineY = sumY + 5 + summaryRows.length * rowH;
            doc.setDrawColor(203, 213, 225);
            doc.line(sumX + 5, lineY, sumX + sumW - 5, lineY);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text("NET PAYABLE", sumX + 5, lineY + 7.5);
            doc.setTextColor(234, 88, 12);
            doc.text(`Rs. ${finalAmount.toFixed(2)}`, sumX + sumW - 5, lineY + 7.5, { align: "right" });

            // Footer
            const totalPages = doc.getNumberOfPages();
            for (let p = 1; p <= totalPages; p++) {
                doc.setPage(p);
                doc.setDrawColor(226, 232, 240);
                doc.setLineWidth(0.3);
                doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(8);
                doc.setTextColor(100, 116, 139);
                doc.text("Thank you for shopping with Leo Royal Crackers. Have a safe and Happy Diwali!", margin, pageHeight - 7);
                doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: "right" });
            }

            // Requirement 4: Filename format CustomerName_Last4Digits.pdf
            const fileName = getPdfFileName(order.customerName, order.customer_uid);

            if (mode === "print") {
                doc.autoPrint();
                const url = doc.output("bloburl").toString();
                if (printWindow) {
                    printWindow.location.href = url;
                } else if (!window.open(url, "_blank")) {
                    doc.save(fileName);
                }
            } else {
                doc.save(fileName);
                triggerToast(`Downloaded: ${fileName}`, "success");
            }
        } catch (error) {
            console.error("PDF Generation failed:", error);
            if (printWindow) printWindow.close();
            triggerToast("PDF generation failed. Please try again.", "error");
        } finally {
            setPdfLoading(null);
        }
    };

    const filteredPendingOrders = pendingOrdersList.filter((o) => {
        const q = pendingSearchText.trim().toLowerCase();
        if (!q) return true;
        return (
            String(o.customerName ?? "").toLowerCase().includes(q) ||
            String(o.mobile ?? "").toLowerCase().includes(q) ||
            String(o.customer_uid ?? "").toLowerCase().includes(q)
        );
    });

    const filteredCompletedOrders = completedOrdersList.filter((o) => {
        const q = completedSearchText.trim().toLowerCase();
        if (!q) return true;
        return (
            String(o.customerName ?? "").toLowerCase().includes(q) ||
            String(o.mobile ?? "").toLowerCase().includes(q) ||
            String(o.customer_uid ?? "").toLowerCase().includes(q)
        );
    });

    return (
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "#f8fafc" }}>
            <Navbar pendingCount={pendingOrdersList.length} />

            <Box sx={{ p: { xs: 1.5, sm: 2.5, md: 4 }, fontFamily: "'Poppins', sans-serif", flexGrow: 1, maxWidth: 1440, mx: "auto", width: "100%", boxSizing: "border-box" }}>

                {/* Dashboard Header Bar */}
                <Box
                    sx={{
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        alignItems: { xs: "flex-start", sm: "center" },
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 2,
                        mb: 4,
                        mt: { xs: 8, md: 7 },
                        p: { xs: 2, sm: 2.8 },
                        bgcolor: "#ffffff",
                        borderRadius: "18px",
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 4px 20px rgba(15, 23, 42, 0.05)",
                    }}
                >
                    <Box>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: "#0f172a", fontSize: { xs: "1.25rem", sm: "1.6rem" }, letterSpacing: "-0.01em" }}>
                            Customer Orders
                        </Typography>
                        <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
                            Manage customer bookings, verify payments, and trigger dispatch notifications
                        </Typography>
                    </Box>

                    {/* Stats pills */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: "wrap" }}>
                        <Chip
                            label={`Pending: ${pendingOrdersList.length}`}
                            size="medium"
                            sx={{
                                bgcolor: "#fff7ed",
                                color: "#ea580c",
                                fontWeight: 700,
                                border: "1px solid #fed7aa",
                                borderRadius: "10px",
                                px: 0.5
                            }}
                        />
                        <Chip
                            label={`Completed: ${completedOrdersList.length}`}
                            size="medium"
                            sx={{
                                bgcolor: "#f0fdf4",
                                color: "#16a34a",
                                fontWeight: 700,
                                border: "1px solid #bbf7d0",
                                borderRadius: "10px",
                                px: 0.5
                            }}
                        />
                        <Badge badgeContent={pendingOrdersList.length} color="error" sx={{ '& .MuiBadge-badge': { fontWeight: 'bold' } }}>
                            <Box sx={{ p: 1, bgcolor: "#fffbeb", borderRadius: "10px", display: "flex", alignItems: "center" }}>
                                <NotificationsActiveIcon sx={{ color: "#f59e0b", fontSize: 24 }} />
                            </Box>
                        </Badge>
                    </Box>
                </Box>

                {loading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "40vh" }}>
                        <CircularProgress color="warning" />
                    </Box>
                ) : (
                    <>
                        {/* Pending Orders Section */}
                        <Box sx={{ mb: 5 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 1.5, fontSize: { xs: "1.05rem", sm: "1.25rem" } }}>
                                    <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#f59e0b' }}></span>
                                    Pending Orders
                                    <Chip label={filteredPendingOrders.length} size="small" sx={{ height: 22, fontWeight: 700, bgcolor: "#ffedd5", color: "#c2410c" }} />
                                </Typography>

                                <TextField
                                    size="small"
                                    placeholder="Search by name, mobile, order ID..."
                                    value={pendingSearchText}
                                    onChange={(e) => setPendingSearchText(e.target.value)}
                                    sx={{
                                        width: { xs: "100%", sm: 320 },
                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: "12px",
                                            bgcolor: "#ffffff",
                                            "&:hover fieldset": { borderColor: "#ea580c" },
                                            "&.Mui-focused fieldset": { borderColor: "#ea580c" },
                                        }
                                    }}
                                    slotProps={{
                                        input: {
                                            startAdornment: (<InputAdornment position="start"><SearchIcon sx={{ color: "#94a3b8", fontSize: 20 }} /></InputAdornment>),
                                            endAdornment: pendingSearchText ? (<InputAdornment position="end"><IconButton size="small" onClick={() => setPendingSearchText("")}><ClearIcon fontSize="small" /></IconButton></InputAdornment>) : null,
                                        },
                                    }}
                                />
                            </Box>

                            <TableContainer component={Paper} sx={{ borderRadius: "16px", boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)", border: "1px solid #e2e8f0", overflowX: "auto" }}>
                                <Table sx={{ minWidth: { xs: 650, sm: 840 } }}>
                                    <TableHead sx={{ bgcolor: "#0f172a" }}>
                                        <TableRow>
                                            <TableCell sx={headCellSx}>Order ID</TableCell>
                                            <TableCell sx={headCellSx}>Customer Name</TableCell>
                                            <TableCell sx={headCellSx}>Mobile</TableCell>
                                            <TableCell sx={headCellSx}>City</TableCell>
                                            <TableCell sx={headCellSx}>Net Total</TableCell>
                                            <TableCell sx={headCellSx}>Paid</TableCell>
                                            <TableCell sx={headCellSx}>Dispatch Action</TableCell>
                                            <TableCell align="center" sx={headCellSx}>Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredPendingOrders.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={8} align="center" sx={{ py: 6, color: "#64748b", fontSize: "0.95rem" }}>
                                                    No pending orders found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredPendingOrders.slice(pendingPage * pendingRowsPerPage, pendingPage * pendingRowsPerPage + pendingRowsPerPage).map((order) => (
                                                <TableRow key={order.customer_uid} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#f8fafc' }, '&:hover': { bgcolor: '#fff7ed', boxShadow: 'inset 4px 0 0 #ea580c' }, transition: "all 0.15s ease" }}>
                                                    <TableCell sx={cellSx}>
                                                        <Box component="span" sx={{ bgcolor: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: "8px", px: 1, py: 0.4, fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 600, color: "#334155" }}>
                                                            {order.customer_uid}
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell sx={{ ...cellSx, fontWeight: 700, color: "#0f172a" }}>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                            <Avatar sx={{ width: 30, height: 30, bgcolor: "#ffedd5", color: "#ea580c", fontSize: "0.8rem", fontWeight: 700 }}>
                                                                {String(order.customerName ?? "?").charAt(0).toUpperCase()}
                                                            </Avatar>
                                                            <span>{order.customerName}</span>
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell sx={{ ...cellSx, color: "#475569" }}>{order.mobile}</TableCell>
                                                    <TableCell sx={{ ...cellSx, color: "#475569" }}>{order.city || "-"}</TableCell>
                                                    <TableCell sx={{ ...cellSx, fontWeight: 800, color: "#ea580c" }}>{formatPrice(order.totalNet + order.handlingFee)}</TableCell>
                                                    <TableCell sx={cellSx}>
                                                        {statusUpdating[order.customer_uid] ? <CircularProgress size={18} /> : (
                                                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                                                <Checkbox
                                                                    size="small"
                                                                    checked={order.paymentStatus}
                                                                    disabled={order.paymentStatus || order.sentStatus === 'Completed'}
                                                                    onChange={() => handlePaymentClick(order)}
                                                                    sx={{ color: order.paymentStatus ? '#16a34a' : '#94a3b8', '&.Mui-checked': { color: '#16a34a' } }}
                                                                />
                                                                <Typography sx={{ fontSize: { xs: "0.72rem", sm: "0.82rem" }, fontWeight: 600, color: order.paymentStatus ? '#16a34a' : '#64748b' }}>
                                                                    {order.paymentStatus ? 'Paid' : 'Unpaid'}
                                                                </Typography>
                                                            </Box>
                                                        )}
                                                    </TableCell>
                                                    <TableCell sx={cellSx}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <Switch
                                                                size="small"
                                                                checked={order.sentStatus === 'Completed'}
                                                                onChange={(e) => handleSentClick(order, e.target.checked)}
                                                                color="primary"
                                                                disabled={statusUpdating[order.customer_uid] || !order.paymentStatus || order.sentStatus === 'Completed'}
                                                            />
                                                            <Chip
                                                                label={order.sentStatus}
                                                                size="small"
                                                                color={order.sentStatus === 'Completed' ? "primary" : "warning"}
                                                                variant={order.sentStatus === 'Completed' ? "filled" : "outlined"}
                                                                sx={{ fontWeight: 600, fontSize: "0.7rem", height: 22 }}
                                                            />
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell align="center" sx={{ ...cellSx, whiteSpace: "nowrap" }}>
                                                        <Tooltip title="View Order Details">
                                                            <IconButton
                                                                onClick={() => setPreviewOrder(order)}
                                                                sx={{ color: "#2563eb", bgcolor: "rgba(37, 99, 235, 0.08)", mr: 1, "&:hover": { bgcolor: "rgba(37, 99, 235, 0.16)", transform: "translateY(-1px)" }, transition: "all 0.15s" }}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                <VisibilityIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="Edit Product in Admin Home">
                                                            <IconButton
                                                                onClick={() => handleEditProductFromOrder(order)}
                                                                sx={{ color: "#ea580c", bgcolor: "rgba(234, 88, 12, 0.08)", mr: 1, "&:hover": { bgcolor: "rgba(234, 88, 12, 0.16)", transform: "translateY(-1px)" }, transition: "all 0.15s" }}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                <EditIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="More actions">
                                                            <IconButton
                                                                onClick={(e) => openActionMenu(e, order, false)}
                                                                onMouseEnter={(e) => openActionMenu(e, order, false)}
                                                                onMouseLeave={scheduleMenuClose}
                                                                sx={{ color: "#475569", bgcolor: "rgba(71, 85, 105, 0.08)", "&:hover": { bgcolor: "rgba(71, 85, 105, 0.16)", transform: "translateY(-1px)" }, transition: "all 0.15s" }}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                <MoreVertIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                                <TablePagination
                                    rowsPerPageOptions={[5, 10, 25]}
                                    component="div"
                                    count={filteredPendingOrders.length}
                                    rowsPerPage={pendingRowsPerPage}
                                    page={pendingPage}
                                    onPageChange={(_, newPage) => setPendingPage(newPage)}
                                    onRowsPerPageChange={(e) => { setPendingRowsPerPage(parseInt(e.target.value, 10)); setPendingPage(0); }}
                                    labelRowsPerPage={isMobile ? "Rows:" : "Rows per page:"}
                                    sx={{ "& .MuiTablePagination-toolbar": { flexWrap: "wrap", justifyContent: { xs: "center", sm: "flex-end" }, px: { xs: 1, sm: 2 } } }}
                                />
                            </TableContainer>
                        </Box>

                        {/* Completed Orders Section */}
                        <Box sx={{ mb: 4 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 1.5, fontSize: { xs: "1.05rem", sm: "1.25rem" } }}>
                                    <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#22c55e' }}></span>
                                    Completed Orders
                                    <Chip label={filteredCompletedOrders.length} size="small" sx={{ height: 22, fontWeight: 700, bgcolor: "#dcfce7", color: "#15803d" }} />
                                </Typography>

                                <TextField
                                    size="small"
                                    placeholder="Search completed..."
                                    value={completedSearchText}
                                    onChange={(e) => setCompletedSearchText(e.target.value)}
                                    sx={{
                                        width: { xs: "100%", sm: 320 },
                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: "12px",
                                            bgcolor: "#ffffff",
                                            "&:hover fieldset": { borderColor: "#16a34a" },
                                            "&.Mui-focused fieldset": { borderColor: "#16a34a" },
                                        }
                                    }}
                                    slotProps={{
                                        input: {
                                            startAdornment: (<InputAdornment position="start"><SearchIcon sx={{ color: "#94a3b8", fontSize: 20 }} /></InputAdornment>),
                                            endAdornment: completedSearchText ? (<InputAdornment position="end"><IconButton size="small" onClick={() => setCompletedSearchText("")}><ClearIcon fontSize="small" /></IconButton></InputAdornment>) : null,
                                        },
                                    }}
                                />
                            </Box>

                            <TableContainer component={Paper} sx={{ borderRadius: "16px", boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)", border: "1px solid #e2e8f0", overflowX: "auto" }}>
                                <Table sx={{ minWidth: { xs: 650, sm: 840 } }}>
                                    <TableHead sx={{ bgcolor: "#0f172a" }}>
                                        <TableRow>
                                            <TableCell sx={headCellSx}>Order ID</TableCell>
                                            <TableCell sx={headCellSx}>Customer Name</TableCell>
                                            <TableCell sx={headCellSx}>Mobile</TableCell>
                                            <TableCell sx={headCellSx}>City</TableCell>
                                            <TableCell sx={headCellSx}>Net Total</TableCell>
                                            <TableCell sx={headCellSx}>Paid</TableCell>
                                            <TableCell sx={headCellSx}>Sent Status</TableCell>
                                            <TableCell align="center" sx={headCellSx}>Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredCompletedOrders.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={8} align="center" sx={{ py: 6, color: "#64748b", fontSize: "0.95rem" }}>
                                                    No completed orders found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredCompletedOrders.slice(completedPage * completedRowsPerPage, completedPage * completedRowsPerPage + completedRowsPerPage).map((order) => (
                                                <TableRow key={order.customer_uid} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#f8fafc' }, '&:hover': { bgcolor: '#f0fdf4', boxShadow: 'inset 4px 0 0 #16a34a' }, transition: "all 0.15s ease" }}>
                                                    <TableCell sx={cellSx}>
                                                        <Box component="span" sx={{ bgcolor: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: "8px", px: 1, py: 0.4, fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 600, color: "#334155" }}>
                                                            {order.customer_uid}
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell sx={{ ...cellSx, fontWeight: 700, color: "#0f172a" }}>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                            <Avatar sx={{ width: 30, height: 30, bgcolor: "#dcfce7", color: "#16a34a", fontSize: "0.8rem", fontWeight: 700 }}>
                                                                {String(order.customerName ?? "?").charAt(0).toUpperCase()}
                                                            </Avatar>
                                                            <span>{order.customerName}</span>
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell sx={{ ...cellSx, color: "#475569" }}>{order.mobile}</TableCell>
                                                    <TableCell sx={{ ...cellSx, color: "#475569" }}>{order.city || "-"}</TableCell>
                                                    <TableCell sx={{ ...cellSx, fontWeight: 800, color: "#ea580c" }}>{formatPrice(order.totalNet + order.handlingFee)}</TableCell>
                                                    <TableCell sx={cellSx}>
                                                        <Chip label="Paid" size="small" color="success" variant="filled" sx={{ fontWeight: 700, fontSize: "0.72rem", height: 24 }} />
                                                    </TableCell>
                                                    <TableCell sx={cellSx}>
                                                        <Chip label="Completed" size="small" color="primary" variant="filled" sx={{ fontWeight: 700, fontSize: "0.72rem", height: 24 }} />
                                                    </TableCell>
                                                    <TableCell align="center" sx={{ ...cellSx, whiteSpace: "nowrap" }}>
                                                        <Tooltip title="View Order Details">
                                                            <IconButton
                                                                onClick={() => setPreviewOrder(order)}
                                                                sx={{ color: "#2563eb", bgcolor: "rgba(37, 99, 235, 0.08)", mr: 1, "&:hover": { bgcolor: "rgba(37, 99, 235, 0.16)", transform: "translateY(-1px)" }, transition: "all 0.15s" }}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                <VisibilityIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="Download Invoice PDF">
                                                            <IconButton
                                                                onClick={() => generatePDF(order, "download")}
                                                                disabled={pdfLoading === order.customer_uid}
                                                                sx={{ color: "#ea580c", bgcolor: "rgba(234, 88, 12, 0.08)", mr: 1, "&:hover": { bgcolor: "rgba(234, 88, 12, 0.16)", transform: "translateY(-1px)" }, transition: "all 0.15s" }}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                {pdfLoading === order.customer_uid ? <CircularProgress size={18} color="warning" /> : <PictureAsPdfIcon fontSize="small" />}
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="More actions">
                                                            <IconButton
                                                                onClick={(e) => openActionMenu(e, order, true)}
                                                                onMouseEnter={(e) => openActionMenu(e, order, true)}
                                                                onMouseLeave={scheduleMenuClose}
                                                                sx={{ color: "#475569", bgcolor: "rgba(71, 85, 105, 0.08)", "&:hover": { bgcolor: "rgba(71, 85, 105, 0.16)", transform: "translateY(-1px)" }, transition: "all 0.15s" }}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                <MoreVertIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                                <TablePagination
                                    rowsPerPageOptions={[5, 10, 25]}
                                    component="div"
                                    count={filteredCompletedOrders.length}
                                    rowsPerPage={completedRowsPerPage}
                                    page={completedPage}
                                    onPageChange={(_, newPage) => setCompletedPage(newPage)}
                                    onRowsPerPageChange={(e) => { setCompletedRowsPerPage(parseInt(e.target.value, 10)); setCompletedPage(0); }}
                                    labelRowsPerPage={isMobile ? "Rows:" : "Rows per page:"}
                                    sx={{ "& .MuiTablePagination-toolbar": { flexWrap: "wrap", justifyContent: { xs: "center", sm: "flex-end" }, px: { xs: 1, sm: 2 } } }}
                                />
                            </TableContainer>
                        </Box>
                    </>
                )}

                {/* More Actions Dropdown (opens on hover / tap) */}
                <Popper
                    open={Boolean(actionMenu.anchorEl)}
                    anchorEl={actionMenu.anchorEl}
                    placement="bottom-end"
                    transition
                    sx={{ zIndex: 1300 }}
                    modifiers={[{ name: "offset", options: { offset: [0, 4] } }]}
                >
                    {({ TransitionProps }) => (
                        <Grow {...TransitionProps} style={{ transformOrigin: "right top" }}>
                            <Paper
                                onMouseEnter={cancelMenuClose}
                                onMouseLeave={scheduleMenuClose}
                                sx={{ minWidth: 200, py: 0.8, borderRadius: "14px", border: "1px solid #e2e8f0", boxShadow: "0 14px 40px rgba(15, 23, 42, 0.16)", overflow: "hidden" }}
                            >
                                <ClickAwayListener
                                    onClickAway={(ev) => {
                                        if (actionMenu.anchorEl && actionMenu.anchorEl.contains(ev.target as Node)) return;
                                        closeActionMenu();
                                    }}
                                >
                                    <MenuList autoFocusItem={false} sx={{ p: 0 }}>
                                        {!actionMenu.isCompleted && (
                                            <MenuItem
                                                disabled={!!actionMenu.order && pdfLoading === actionMenu.order.customer_uid}
                                                onClick={() => { const o = actionMenu.order; closeActionMenu(); if (o) generatePDF(o, "download"); }}
                                                sx={{ borderRadius: "10px", mx: 0.8, my: 0.3, px: 1.2, py: 0.9, gap: 1.2, transition: "all 0.15s ease", "&:hover": { bgcolor: "#fff7ed", transform: "translateX(3px)" } }}
                                            >
                                                <ListItemIcon sx={{ minWidth: "0 !important" }}><Box sx={{ width: 30, height: 30, borderRadius: "9px", bgcolor: "rgba(234, 88, 12, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><PictureAsPdfIcon sx={{ fontSize: 18, color: "#ea580c" }} /></Box></ListItemIcon>
                                                <ListItemText slotProps={{ primary: { sx: { fontSize: "0.86rem", fontWeight: 600, color: "#0f172a" } } }}>Download PDF</ListItemText>
                                            </MenuItem>
                                        )}
                                        <MenuItem
                                            disabled={!!actionMenu.order && pdfLoading === actionMenu.order.customer_uid}
                                            onClick={() => { const o = actionMenu.order; closeActionMenu(); if (o) generatePDF(o, "print"); }}
                                            sx={{ borderRadius: "10px", mx: 0.8, my: 0.3, px: 1.2, py: 0.9, gap: 1.2, transition: "all 0.15s ease", "&:hover": { bgcolor: "#f0fdf4", transform: "translateX(3px)" } }}
                                        >
                                            <ListItemIcon sx={{ minWidth: "0 !important" }}><Box sx={{ width: 30, height: 30, borderRadius: "9px", bgcolor: "rgba(22, 163, 74, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><PrintIcon sx={{ fontSize: 18, color: "#16a34a" }} /></Box></ListItemIcon>
                                            <ListItemText slotProps={{ primary: { sx: { fontSize: "0.86rem", fontWeight: 600, color: "#0f172a" } } }}>Print Invoice</ListItemText>
                                        </MenuItem>
                                        <Box sx={{ height: "1px", bgcolor: "#f1f5f9", mx: 1.5, my: 0.5 }} />
                                        <MenuItem
                                            onClick={() => { const o = actionMenu.order; closeActionMenu(); if (o) setDeleteConfirmDialog({ open: true, order: o }); }}
                                            sx={{ borderRadius: "10px", mx: 0.8, my: 0.3, px: 1.2, py: 0.9, gap: 1.2, transition: "all 0.15s ease", "&:hover": { bgcolor: "#fef2f2", transform: "translateX(3px)" } }}
                                        >
                                            <ListItemIcon sx={{ minWidth: "0 !important" }}><Box sx={{ width: 30, height: 30, borderRadius: "9px", bgcolor: "rgba(220, 38, 38, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><DeleteIcon sx={{ fontSize: 18, color: "#dc2626" }} /></Box></ListItemIcon>
                                            <ListItemText slotProps={{ primary: { sx: { fontSize: "0.86rem", fontWeight: 600, color: "#dc2626" } } }}>Delete Order</ListItemText>
                                        </MenuItem>
                                        <Box sx={{ height: "1px", bgcolor: "#f1f5f9", mx: 1.5, my: 0.5 }} />
                                        <MenuItem
                                            onClick={() => {
                                                const o = actionMenu.order;
                                                closeActionMenu();
                                                if (o) handleOpenCustomerEdit(o);
                                            }}
                                            sx={{ borderRadius: "10px", mx: 0.8, my: 0.3, px: 1.2, py: 0.9, gap: 1.2, transition: "all 0.15s ease", "&:hover": { bgcolor: "#eff6ff", transform: "translateX(3px)" } }}
                                        >
                                            <ListItemIcon sx={{ minWidth: "0 !important" }}>
                                                <Box sx={{ width: 30, height: 30, borderRadius: "9px", bgcolor: "rgba(37, 99, 235, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                    <ManageAccountsIcon sx={{ fontSize: 18, color: "#2563eb" }} />
                                                </Box>
                                            </ListItemIcon>
                                            <ListItemText slotProps={{ primary: { sx: { fontSize: "0.86rem", fontWeight: 600, color: "#2563eb" } } }}>
                                                Customer Details Update
                                            </ListItemText>
                                        </MenuItem>
                                    </MenuList>
                                </ClickAwayListener>
                            </Paper>
                        </Grow>
                    )}
                </Popper>

                {/* Order Details Preview Dialog */}
                <Dialog
                    open={!!previewOrder}
                    onClose={() => setPreviewOrder(null)}
                    maxWidth="md"
                    fullWidth
                    sx={{ "& .MuiDialog-paper": { borderRadius: "18px", m: { xs: 1, sm: 2 }, overflow: "hidden" } }}
                >
                    {previewOrder && (
                        <>
                            <DialogTitle sx={{ fontWeight: 800, color: "#fff", bgcolor: "#0f172a", fontSize: { xs: "1.05rem", sm: "1.3rem" }, wordBreak: "break-word", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, py: 2 }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                                    <Avatar sx={{ bgcolor: "#ea580c", color: "#fff", width: 32, height: 32, fontSize: "0.85rem", fontWeight: 700 }}>
                                        {previewOrder.customerName.charAt(0).toUpperCase()}
                                    </Avatar>
                                    <span>Order Details - {previewOrder.customerName}</span>
                                </Box>
                                <IconButton onClick={() => setPreviewOrder(null)} size="small" aria-label="Close" sx={{ color: "#fff", "&:hover": { bgcolor: "rgba(255,255,255,0.15)" } }}>
                                    <CloseIcon />
                                </IconButton>
                            </DialogTitle>
                            <DialogContent sx={{ p: { xs: 2, sm: 3 }, bgcolor: "#f8fafc" }}>
                                <Box sx={{ mb: 3,mt:2, display: "flex", gap: { xs: 1.5, sm: 3 }, color: "#475569", fontSize: "0.92rem", flexWrap: "wrap", bgcolor: "#fff", p: 2.2, borderRadius: "12px", border: "1px solid #e2e8f0", position: "relative" }}>
                                    <Box sx={{ minWidth: 160 }}><b>Order ID:</b> <span style={{ color: "#0f172a", fontFamily: "monospace", fontWeight: 600 }}>{previewOrder.customer_uid}</span></Box>
                                    <Box><b>Mobile:</b> <span style={{ color: "#0f172a" }}>{previewOrder.mobile}</span></Box>
                                    <Box><b>City:</b> <span style={{ color: "#0f172a" }}>{previewOrder.city || "-"}</span></Box>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                        <b>Paid Status:</b>
                                        <Chip label={previewOrder.paymentStatus ? "Paid" : "Unpaid"} size="small" color={previewOrder.paymentStatus ? "success" : "default"} variant={previewOrder.paymentStatus ? "filled" : "outlined"} sx={{ fontWeight: 700, fontSize: "0.72rem", height: 22 }} />
                                    </Box>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                        <b>Sent Status:</b>
                                        <Chip label={previewOrder.sentStatus} size="small" color={previewOrder.sentStatus === 'Completed' ? "primary" : "warning"} variant={previewOrder.sentStatus === 'Completed' ? "filled" : "outlined"} sx={{ fontWeight: 700, fontSize: "0.72rem", height: 22 }} />
                                    </Box>

                                    <Tooltip title="Print order invoice">
                                        <IconButton
                                            onClick={() => printOrderDetails(previewOrder)}
                                            disabled={pdfLoading === previewOrder.customer_uid}
                                            size="small"
                                            aria-label="Print order details"
                                            sx={{ position: { sm: "absolute" }, right: 12, top: 12, color: "#16a34a", bgcolor: "rgba(22, 163, 74, 0.1)", "&:hover": { bgcolor: "rgba(22, 163, 74, 0.2)" } }}
                                        >
                                            {pdfLoading === previewOrder.customer_uid ? <CircularProgress size={18} color="success" /> : <PrintIcon fontSize="small" />}
                                        </IconButton>
                                    </Tooltip>
                                </Box>

                                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: "12px", overflowX: "auto", bgcolor: "#fff" }}>
                                    <Table size="small">
                                        <TableHead sx={{ background: "#f1f5f9" }}>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>S.No</TableCell>
                                                <TableCell sx={{ fontWeight: 700, whiteSpace: "nowrap", py: 1.2 }}>Product</TableCell>
                                                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Qty</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700, py: 1.2 }}>MRP</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700, py: 1.2 }}>Price</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700, py: 1.2 }}>Total</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {previewOrder.items.map((item, idx) => {
                                                const qty = parseInt(String(item.quantity)) || 1;
                                                const mrp = parseFloat(String(item.mrp_price)) || 0;
                                                const net = parseFloat(String(item.net_amount)) || 0;
                                                const isCombo = isComboItem(item);

                                                return (
                                                    <TableRow key={item.id ?? idx} sx={{ '&:last-child td, &:last-child th': { border: 0 }, bgcolor: isCombo ? "#fffbeb" : "#ffffff" }}>
                                                        <TableCell>{idx + 1}</TableCell>
                                                        <TableCell sx={{ fontWeight: 600, color: "#1e293b", minWidth: 160 }}>
                                                            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
                                                                <span>{item.product_type} - {item.product_name}</span>
                                                                {isCombo && (
                                                                    <Tooltip title="Click to view Combo Offer Products">
                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={() => handleViewOffer(item)}
                                                                            sx={{
                                                                                color: "#ea580c",
                                                                                bgcolor: "#ffedd5",
                                                                                p: 0.6,
                                                                                "&:hover": { bgcolor: "#fed7aa", transform: "scale(1.1)" },
                                                                                transition: "all 0.15s ease"
                                                                            }}
                                                                            aria-label="View Combo Offer Products"
                                                                        >
                                                                            <CardGiftcardIcon sx={{ fontSize: 18 }} />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                )}
                                                            </Box>
                                                        </TableCell>
                                                        <TableCell align="center" sx={{ fontWeight: 600 }}>{qty}</TableCell>
                                                        <TableCell align="right" sx={{ color: "#64748b" }}>{formatPrice(mrp)}</TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 600 }}>{formatPrice(net)}</TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 800, color: "#0f172a" }}>{formatPrice(net * qty)}</TableCell>
                                                       
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </TableContainer>

                                <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end", textAlign: "right" }}>
                                    <Box sx={{ width: { xs: "100%", sm: "320px" }, bgcolor: "#fff", p: 2.2, borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 2px 12px rgba(0,0,0,0.03)" }}>
                                        <Typography variant="body2" sx={{ display: "flex", justifyContent: "space-between", mb: 1, color: "#475569", fontSize: "0.92rem" }}>
                                            <span>Total MRP:</span> <b>{formatPrice(previewOrder.totalMrp)}</b>
                                        </Typography>
                                        <Typography variant="body2" sx={{ display: "flex", justifyContent: "space-between", mb: 1, color: "#16a34a", fontSize: "0.92rem" }}>
                                            <span>Discount:</span> <b>- {formatPrice(previewOrder.totalMrp - previewOrder.totalNet)}</b>
                                        </Typography>
                                        <Typography variant="body2" sx={{ display: "flex", justifyContent: "space-between", mb: 1, color: "#475569", fontSize: "0.92rem" }}>
                                            <span>Handling Fee:</span> <b>+ {formatPrice(previewOrder.handlingFee)}</b>
                                        </Typography>
                                        <Typography variant="h6" sx={{ display: "flex", justifyContent: "space-between", mt: 1.5, pt: 1.5, borderTop: "2px dashed #cbd5e1", color: "#ea580c", fontWeight: 800, fontSize: "1.15rem" }}>
                                            <span>Net Total:</span> <span>{formatPrice(previewOrder.totalNet + previewOrder.handlingFee)}</span>
                                        </Typography>
                                    </Box>
                                </Box>
                            </DialogContent>
                            <DialogActions sx={{ p: 2, bgcolor: "#fff", borderTop: "1px solid #e2e8f0", gap: 1 }}>
                                <Button
                                    onClick={() => generatePDF(previewOrder, "download")}
                                    disabled={pdfLoading === previewOrder.customer_uid}
                                    variant="contained"
                                    startIcon={pdfLoading === previewOrder.customer_uid ? <CircularProgress size={16} color="inherit" /> : <PictureAsPdfIcon />}
                                    sx={{
                                        bgcolor: "#ea580c",
                                        "&:hover": { bgcolor: "#c2410c" },
                                        fontWeight: 700,
                                        borderRadius: "10px",
                                        textTransform: "none",
                                        px: 2.5
                                    }}
                                >
                                    Download PDF
                                </Button>
                                <Button
                                    onClick={() => setPreviewOrder(null)}
                                    sx={{ color: "#64748b", fontWeight: 600, textTransform: "none" }}
                                >
                                    Close
                                </Button>
                            </DialogActions>
                        </>
                    )}
                </Dialog>

                {/* Requirement 1: Combo Offer Products Modal */}
                <Dialog
                    open={comboDialog.open}
                    onClose={() => setComboDialog(prev => ({ ...prev, open: false }))}
                    maxWidth="sm"
                    fullWidth
                    sx={{ "& .MuiDialog-paper": { borderRadius: "18px", m: { xs: 1.5, sm: 2 }, overflow: "hidden" } }}
                >
                    <DialogTitle sx={{ color: "#fff", bgcolor: "#0f172a", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, py: 2 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                            <Box sx={{ width: 38, height: 38, borderRadius: "10px", bgcolor: "rgba(234, 88, 12, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <CardGiftcardIcon sx={{ color: "#fb923c", fontSize: 24 }} />
                            </Box>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontWeight: 800, fontSize: "1.1rem", lineHeight: 1.2, wordBreak: "break-word" }}>
                                    {comboDialog.title || "Combo Offer Details"}
                                </Typography>
                                <Typography sx={{ fontSize: "0.75rem", color: "#94a3b8", mt: 0.2 }}>
                                    Combo Code #{comboDialog.offerCode}
                                </Typography>
                            </Box>
                        </Box>
                        <IconButton size="small" aria-label="Close" onClick={() => setComboDialog(prev => ({ ...prev, open: false }))} sx={{ color: "#fff" }}>
                            <CloseIcon />
                        </IconButton>
                    </DialogTitle>
                    <DialogContent sx={{ p: { xs: 2, sm: 3 }, bgcolor: "#f8fafc" }}>
                        {comboDialog.loading ? (
                            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 5, gap: 1.5 }}>
                                <CircularProgress color="warning" />
                                <Typography sx={{ fontSize: "0.85rem", color: "#64748b" }}>Loading combo offer contents...</Typography>
                            </Box>
                        ) : comboDialog.items.length === 0 ? (
                            <Box sx={{ py: 5, textAlign: "center" }}>
                                <Typography sx={{ color: "#64748b", fontWeight: 600 }}>No products found for this offer.</Typography>
                                <Typography sx={{ fontSize: "0.8rem", color: "#94a3b8", mt: 0.5 }}>The offer items could not be loaded from active records.</Typography>
                            </Box>
                        ) : (
                            <>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1, mb: 2 }}>
                                    <Typography sx={{ fontSize: "0.78rem", fontWeight: 800, color: "#ea580c", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                        Included Products ({comboDialog.items.length})
                                    </Typography>
                                    <Chip
                                        label="Special Pack"
                                        size="small"
                                        sx={{ bgcolor: "#ffedd5", color: "#c2410c", fontWeight: 700, fontSize: "0.7rem", height: 22 }}
                                    />
                                </Box>
                                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2, maxHeight: "55vh", overflowY: "auto", pr: 0.5 }}>
                                    {comboDialog.items.map((it, i) => (
                                        <Box
                                            key={it.id ?? i}
                                            sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 1.5,
                                                bgcolor: "#fff",
                                                border: "1px solid #e2e8f0",
                                                borderRadius: "12px",
                                                p: 1.5,
                                                boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                                                "&:hover": { borderColor: "#fdba74" },
                                                transition: "all 0.15s ease"
                                            }}
                                        >
                                            <Avatar sx={{ width: 28, height: 28, bgcolor: "#ffedd5", color: "#ea580c", fontSize: "0.78rem", fontWeight: 800 }}>
                                                {i + 1}
                                            </Avatar>
                                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                                <Typography sx={{ fontWeight: 700, color: "#1e293b", fontSize: "0.92rem", wordBreak: "break-word" }}>
                                                    {it.product_name}
                                                </Typography>
                                                {it.product_type && (
                                                    <Typography sx={{ fontSize: "0.75rem", color: "#64748b" }}>
                                                        {it.product_type}
                                                    </Typography>
                                                )}
                                            </Box>
                                            <Chip
                                                label={`Qty: ${it.quantity ?? it.qty ?? 1}`}
                                                size="small"
                                                sx={{ fontWeight: 700, fontSize: "0.75rem", bgcolor: "#f1f5f9", color: "#0f172a" }}
                                            />
                                        </Box>
                                    ))}
                                </Box>
                            </>
                        )}
                    </DialogContent>
                    <DialogActions sx={{ p: 2, bgcolor: "#fff", borderTop: "1px solid #e2e8f0" }}>
                        <Button
                            onClick={() => setComboDialog(prev => ({ ...prev, open: false }))}
                            variant="contained"
                            sx={{ bgcolor: "#0f172a", "&:hover": { bgcolor: "#1e293b" }, fontWeight: 600, textTransform: "none", borderRadius: "8px", px: 3 }}
                        >
                            Close
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Requirement 5: Confirm Action Dialog with debounce guard */}
                <Dialog
                    open={confirmDialog.open}
                    onClose={() => !confirmLoading && setConfirmDialog({ open: false, type: null, order: null })}
                    sx={{ "& .MuiDialog-paper": { borderRadius: "16px", p: 1, m: 2, minWidth: { sm: 360 } } }}
                >
                    <DialogTitle sx={{ fontWeight: 800, color: "#0f172a", pb: 1 }}>
                        Confirm {confirmDialog.type === 'payment' ? 'Payment' : 'Order Completion'}
                    </DialogTitle>
                    <DialogContent>
                        <Typography sx={{ color: "#475569", fontSize: "0.92rem", lineHeight: 1.6 }}>
                            Are you sure you want to mark this order for <b>{confirmDialog.order?.customerName}</b> as
                            <span style={{ color: confirmDialog.type === 'payment' ? '#16a34a' : '#2563eb', fontWeight: 700 }}>
                                {" "}{confirmDialog.type === 'payment' ? 'Paid' : 'Completed'}
                            </span>?
                            {confirmDialog.type === 'sent' && (
                                <Box component="span" sx={{ display: "block", mt: 1, color: "#ea580c", fontSize: "0.82rem", fontWeight: 600 }}>
                                    ✨ This will open WhatsApp with the packing & dispatch notification message.
                                </Box>
                            )}
                        </Typography>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
                        <Button
                            onClick={() => setConfirmDialog({ open: false, type: null, order: null })}
                            disabled={confirmLoading}
                            sx={{ color: "#64748b", textTransform: "none", fontWeight: 600 }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={confirmAction}
                            disabled={confirmLoading}
                            variant="contained"
                            color="success"
                            startIcon={confirmLoading ? <CircularProgress size={16} color="inherit" /> : null}
                            sx={{ textTransform: "none", fontWeight: 700, borderRadius: "10px", px: 2.5 }}
                        >
                            {confirmLoading ? "Processing..." : "Confirm"}
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Multi-item Product Picker for Edit */}
                {orderPicker && (
                    <Dialog
                        open={Boolean(orderPicker)}
                        onClose={() => setOrderPicker(null)}
                        maxWidth="xs"
                        fullWidth
                        sx={{ "& .MuiDialog-paper": { borderRadius: "16px", p: 1 } }}
                    >
                        <DialogTitle sx={{ fontWeight: 800, display: "flex", justifyContent: "space-between", alignItems: "center", color: "#0f172a", pb: 1 }}>
                            <span>Select Product to Edit</span>
                            <IconButton size="small" onClick={() => setOrderPicker(null)}>
                                <CloseIcon fontSize="small" />
                            </IconButton>
                        </DialogTitle>
                        <DialogContent sx={{ pt: 1 }}>
                            <Typography sx={{ fontSize: "0.85rem", color: "#64748b", mb: 2 }}>
                                Order <b>{orderPicker.customer_uid}</b> contains multiple products. Choose which product to edit in Admin Home:
                            </Typography>
                            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                {(orderPicker.items || []).filter((it) => !isComboItem(it)).map((it, idx) => (
                                    <Box
                                        key={it.id ?? idx}
                                        sx={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            p: 1.5,
                                            borderRadius: "10px",
                                            border: "1px solid #e2e8f0",
                                            bgcolor: "#f8fafc",
                                            "&:hover": { bgcolor: "#fff7ed", borderColor: "#fed7aa" },
                                            transition: "all 0.15s"
                                        }}
                                    >
                                        <Box>
                                            <Typography sx={{ fontWeight: 700, fontSize: "0.9rem", color: "#1e293b" }}>
                                                {it.product_name}
                                            </Typography>
                                            <Typography sx={{ fontSize: "0.75rem", color: "#ea580c", fontWeight: 600 }}>
                                                {it.product_type} • ₹{it.net_amount}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            startIcon={<EditIcon />}
                                            onClick={() => {
                                                const orderRef = orderPicker;
                                                setOrderPicker(null);
                                                if (orderRef) handleEditProductFromOrder(orderRef);
                                            }}
                                            sx={{
                                                bgcolor: "#ea580c",
                                                textTransform: "none",
                                                fontWeight: 700,
                                                borderRadius: "8px",
                                                "&:hover": { bgcolor: "#c2410c" }
                                            }}
                                        >
                                            Edit
                                        </Button>
                                    </Box>
                                ))}
                            </Box>
                        </DialogContent>
                        <DialogActions sx={{ p: 2, pt: 1 }}>
                            <Button onClick={() => setOrderPicker(null)} sx={{ color: "#64748b", textTransform: "none", fontWeight: 600 }}>
                                Cancel
                            </Button>
                        </DialogActions>
                    </Dialog>
                )}

                {/* Delete Order Confirmation Dialog */}
                <Dialog
                    open={deleteConfirmDialog.open}
                    onClose={() => !deleteLoading && setDeleteConfirmDialog({ open: false, order: null })}
                    sx={{ "& .MuiDialog-paper": { borderRadius: "16px", p: 1, maxWidth: 440 } }}
                >
                    <DialogTitle sx={{ fontWeight: 800, color: "#dc2626" }}>
                        Confirm Order Deletion
                    </DialogTitle>
                    <DialogContent>
                        <Typography variant="body1" sx={{ color: "#334155" }}>
                            Are you sure you want to delete order <b>{deleteConfirmDialog.order?.customer_uid}</b> for <b>{deleteConfirmDialog.order?.customerName}</b>?
                        </Typography>
                        <Typography variant="body2" sx={{ color: "#64748b", mt: 1 }}>
                            This action will remove the order from the table while preserving historical database records.
                        </Typography>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
                        <Button
                            onClick={() => setDeleteConfirmDialog({ open: false, order: null })}
                            disabled={deleteLoading}
                            sx={{ color: "#64748b", fontWeight: 600, textTransform: "none" }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleConfirmDeleteOrder}
                            variant="contained"
                            color="error"
                            disabled={deleteLoading}
                            sx={{ fontWeight: 700, borderRadius: "8px", textTransform: "none" }}
                        >
                            {deleteLoading ? "Deleting..." : "Delete Order"}
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Customer Details Update Dialog */}
                <Dialog
                    open={customerEditDialog.open}
                    onClose={() => !customerEditLoading && setCustomerEditDialog({ open: false, order: null })}
                    maxWidth="sm"
                    fullWidth
                    sx={{ "& .MuiDialog-paper": { borderRadius: "18px", p: { xs: 1, sm: 2 } } }}
                >
                    <DialogTitle sx={{ fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 1.2, pb: 1 }}>
                        <Box sx={{ width: 38, height: 38, borderRadius: "10px", bgcolor: "rgba(37, 99, 235, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <ManageAccountsIcon sx={{ color: "#2563eb", fontSize: 22 }} />
                        </Box>
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: "#0f172a", fontSize: "1.1rem" }}>
                                Customer Details Update
                            </Typography>
                            <Typography variant="caption" sx={{ color: "#64748b" }}>
                                Order ID: <span style={{ fontFamily: "monospace", fontWeight: 600 }}>{customerEditDialog.order?.customer_uid}</span>
                            </Typography>
                        </Box>
                    </DialogTitle>

                    <DialogContent sx={{ pt: 2 }}>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.2, mt: 1 }}>
                            <TextField
                                label="Customer Name"
                                fullWidth
                                size="small"
                                required
                                value={customerEditForm.customerName}
                                onChange={(e) => setCustomerEditForm({ ...customerEditForm, customerName: e.target.value })}
                                placeholder="Enter customer name"
                            />
                            <TextField
                                label="Phone Number"
                                fullWidth
                                size="small"
                                required
                                value={customerEditForm.phoneNumber}
                                onChange={(e) => setCustomerEditForm({ ...customerEditForm, phoneNumber: e.target.value })}
                                placeholder="Enter mobile number"
                            />
                            <TextField
                                label="Area"
                                fullWidth
                                size="small"
                                value={customerEditForm.area}
                                onChange={(e) => setCustomerEditForm({ ...customerEditForm, area: e.target.value })}
                                placeholder="Enter area / street / landmark"
                            />
                            <TextField
                                label="City"
                                fullWidth
                                size="small"
                                value={customerEditForm.city}
                                onChange={(e) => setCustomerEditForm({ ...customerEditForm, city: e.target.value })}
                                placeholder="Enter city name"
                            />
                        </Box>
                    </DialogContent>

                    <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
                        <Button
                            onClick={() => setCustomerEditDialog({ open: false, order: null })}
                            disabled={customerEditLoading}
                            sx={{ color: "#64748b", fontWeight: 600, textTransform: "none" }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveCustomerDetails}
                            variant="contained"
                            disabled={customerEditLoading}
                            sx={{
                                bgcolor: "#2563eb",
                                "&:hover": { bgcolor: "#1d4ed8" },
                                fontWeight: 700,
                                borderRadius: "8px",
                                textTransform: "none",
                                px: 2.5
                            }}
                        >
                            {customerEditLoading ? "Updating..." : "Update Details"}
                        </Button>
                    </DialogActions>
                </Dialog>

            </Box>
        </Box>
    );
};

export default CustomerDetails;
