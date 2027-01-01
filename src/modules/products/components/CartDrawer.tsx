import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import type { CustomerProductsPayload, CustomerSinglePayload } from '../../customers/services/customersApi';
import type { ProductPayload } from '../types';
import { saveCustomerInTwoSteps } from '../../customers/services/customersApi';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useCustomer } from '../../../context/CustomerContext';
import { showSuccessToast, showErrorToast } from '../../../utils/toast';

export interface CartLine {
    key: string;
    product: ProductPayload;
    qty: number;
}

interface CartDrawerProps {
    cartItems: CartLine[];
    drawerOpen: boolean;
    setDrawerOpen: (open: boolean) => void;
    dynamicTop?: number;
    drawerTop: number;
    increase: (key: string) => void;
    decrease: (key: string) => void;
    removeFromCart: (key: string) => void;
    // Puthithaaga clearCart prop-ai add seikirom. Ithu parent-il irunthu varum.
    // Parent (ProductList.tsx)-il: `clearCart={() => setCart({})}` endru anuppavum.
    clearCart?: () => void;
    customerData?: any;
}

const WHATSAPP_NUMBER = "919361463782";

const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
    "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
    "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
    "Ladakh", "Lakshadweep", "Puducherry",
];

const formatPrice = (n: number) =>
    `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

// Handling fee: depends on the state. Free when the net total is above FREE_HANDLING_ABOVE.
const FREE_HANDLING_ABOVE = 5000;
const DEFAULT_HANDLING_FEE = 400;
const HANDLING_FEE_BY_STATE: Record<string, number> = {
    "Tamil Nadu": 150, "Puducherry": 150,
    "Kerala": 250, "Karnataka": 250, "Andhra Pradesh": 250, "Telangana": 250,
    "Arunachal Pradesh": 600, "Assam": 600, "Manipur": 600, "Meghalaya": 600, "Mizoram": 600,
    "Nagaland": 600, "Sikkim": 600, "Tripura": 600, "Jammu and Kashmir": 600, "Ladakh": 600,
    "Andaman and Nicobar Islands": 600, "Lakshadweep": 600,
};
const getHandlingFee = (state: string, netTotal: number) =>
    netTotal > FREE_HANDLING_ABOVE ? 0 : (HANDLING_FEE_BY_STATE[state] ?? DEFAULT_HANDLING_FEE);

const css = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@500;600;700&display=swap');
/* Sticky Drawer on desktop so it sits below Carousel and sticks on scroll; Fixed on mobile */
.dr { position: sticky; top: 76px; width: 380px; z-index: 900; display: flex; flex-direction: column; background: #fff; border-radius: 24px; border: 1px solid #eceff5; box-shadow: 0 18px 50px rgba(15, 23, 42, 0.18); font-family: 'Poppins', sans-serif; transform: translateX(calc(100% + 40px)); opacity: 0; visibility: hidden; pointer-events: none; transition: transform .35s cubic-bezier(.25, .8, .25, 1), opacity .25s ease, visibility .35s; will-change: transform; }
.dr:not(.open):not(.dr-standalone) { width: 0; min-width: 0; border-width: 0; overflow: hidden; transform: none; }
.dr.dr-standalone { position: fixed; right: 20px; top: 76px; z-index: 1050; }
.dr.open { transform: translateX(0); opacity: 1; visibility: visible; pointer-events: auto; }
.dr-backdrop.dr-backdrop-standalone { display: block; position: fixed; inset: 0; z-index: 1040; background: rgba(15, 23, 42, 0.35); opacity: 0; pointer-events: none; transition: opacity .25s ease; }
.dr-backdrop.dr-backdrop-standalone.show { opacity: 1; pointer-events: auto; }
@media (max-width: 900px) { 
    .dr-backdrop { display: block; position: fixed; inset: 0; z-index: 1040; background: rgba(15, 23, 42, 0.45); opacity: 0; pointer-events: none; transition: opacity .25s ease; }
    .dr-backdrop.show { opacity: 1; pointer-events: auto; }
    .dr { position: fixed; right: 16px; top: 76px !important; bottom: 16px !important; height: auto !important; max-width: calc(100vw - 32px); z-index: 1050; }
}
.dr-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #eef0f6; }
.dr-title { margin: 0; font-size: 1.1rem; font-weight: 700; color: #1e293b; }
.dr-title span { font-size: .8rem; font-weight: 600; color: #94a3b8; margin-left: 8px; }
.dr-close { width: 34px; height: 34px; border-radius: 50%; border: none; background: #f1f5f9; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; transition: all .2s ease; }
.dr-close:hover { background: #fee2e2; color: #dc2626; }
.dr-actions { display: flex; align-items: center; gap: 8px; }
.dr-clear { width: 34px; height: 34px; border-radius: 50%; border: none; background: #f1f5f9; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; transition: all .2s ease; }
.dr-clear:hover { background: #fee2e2; color: #dc2626; }
.dr-body { flex: 1; overflow-y: auto; overscroll-behavior: contain; }
.dr-item { display: flex; align-items: center; gap: 8px; padding: 8px 18px; border-bottom: 1px solid #eef0f6; }
.dr-info { flex: 1; min-width: 0; }
.dr-name { font-size: .86rem; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dr-sub { font-size: .72rem; color: #94a3b8; margin-top: 0; line-height: 1.3; }
.dr-step { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.dr-circle { width: 24px; height: 24px; border-radius: 50%; border: 1px solid #e2e8f0; background: #fff; color: #334155; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; transition: all .15s ease; }
.dr-circle:hover { background: #ea580c; border-color: #ea580c; color: #fff; }
.dr-q { min-width: 16px; text-align: center; font-weight: 700; font-size: .84rem; color: #0f172a; }
.dr-del { width: 26px; height: 26px; margin-right: -4px; border: none; background: transparent; color: #a8aec0; cursor: pointer; border-radius: 8px; flex-shrink: 0; padding: 0; display: flex; align-items: center; justify-content: center; transition: all .15s ease; }
.dr-del:hover { background: #fee2e2; color: #dc2626; }
.dr-line { min-width: 56px; text-align: right; font-weight: 700; font-size: .88rem; color: #0f172a; flex-shrink: 0; }
.dr-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 10px; padding: 50px 20px; color: #94a3b8; font-size: .9rem; }
.dr-foot { padding: 14px 20px 18px; border-top: 1px solid #eef0f6; }
.dr-total { display: flex; align-items: center; justify-content: space-between; font-weight: 800; color: #0f172a; }
.dr-total .l { font-size: 1.05rem; }
.dr-total .r { font-size: 1.35rem; color: #ea580c; }
.dr-toggle { margin-top: 8px; background: none; border: none; padding: 0; cursor: pointer; font-family: 'Poppins', sans-serif; font-size: .82rem; color: #64748b; text-decoration: underline; }
.dr-details { margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: #f8fafc; display: flex; flex-direction: column; gap: 6px; font-size: .84rem; color: #475569; }
.dr-details div { display: flex; justify-content: space-between; }
.dr-details .save { color: #16a34a; font-weight: 600; }
.dr-wa { margin-top: 12px; width: 100%; height: 46px; border: none; border-radius: 14px; cursor: pointer; color: #fff; font-family: 'Poppins', sans-serif; font-weight: 700; font-size: .92rem; display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); box-shadow: 0 8px 16px rgba(234, 88, 12, .3); transition: all .2s ease; }
.dr-wa:hover { transform: translateY(-1px); box-shadow: 0 12px 20px rgba(234, 88, 12, .4); }
.dr-wa:active { transform: scale(.98); }
.od-overlay { position: fixed; inset: 0; z-index: 1300; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); animation: plFade .2s ease; font-family: 'Poppins', sans-serif; }
.od-modal { width: 100%; max-width: 520px; max-height: 92vh; display: flex; flex-direction: column; background: #fffaf5; border-radius: 24px; overflow: hidden; box-shadow: 0 24px 60px rgba(0, 0, 0, .3); animation: plPop2 .25s cubic-bezier(.2, .8, .2, 1); }
.od-head { display: flex; align-items: center; justify-content: space-between; padding: 18px 22px; background: #fff; border-bottom: 1px solid #f1e6da; }
.od-head h3 { margin: 0; font-size: 1.2rem; font-weight: 800; color: #1e293b; }
.od-form { display: flex; flex-direction: column; min-height: 0; flex: 1; }
.od-scroll { flex: 1; overflow-y: auto; padding: 18px 22px 8px; display: flex; flex-direction: column; gap: 14px; }
.od-card { background: #fff; border: 1px solid #f1e6da; border-radius: 18px; padding: 14px 16px; }
.od-line { display: flex; flex-direction: column; gap: 5px; padding: 10px 0; }
.od-line:first-child { padding-top: 2px; }
.od-line + .od-line { border-top: 1px solid #f4ece3; }
.od-line .top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.od-line .nm { font-size: .92rem; color: #1e293b; font-weight: 600; }
.od-line .p { font-size: .95rem; font-weight: 800; color: #0f172a; white-space: nowrap; }
.od-line .meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.od-line .meta .mrp { font-size: .7rem; font-weight: 600; color: #64748b; background: #f1f5f9; padding: 2px 9px; border-radius: 999px; }
.od-line .meta small { font-size: .7rem; font-weight: 700; color: #15803d; background: #dcfce7; padding: 2px 9px; border-radius: 999px; }
.od-sum { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: linear-gradient(135deg, #fff4e8 0%, #ffe6d0 100%); border: 1px solid #f8d3b0; }
.od-sum .l { font-weight: 800; color: #1e293b; }
.od-sum .r { font-weight: 800; font-size: 1.25rem; color: #ea580c; }
.od-ta { margin-left: 6px; font-size: .78em; font-weight: 600; opacity: .75; font-family: 'Noto Sans Tamil', 'Poppins', sans-serif; }
.od-hfeerow { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; font-size: .86rem; font-weight: 600; color: #c2410c; }
.od-hfee { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; padding: 9px 12px; border-radius: 10px; background: #fff7ef; border: 1px dashed #f3c9a0; font-size: .82rem; font-weight: 600; color: #c2410c; }
.od-hfee b { font-weight: 800; white-space: nowrap; }
.od-mrprow { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; padding-top: 10px; border-top: 1px dashed #e7d9c9; font-size: .92rem; font-weight: 700; color: #475569; }
.od-save { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; font-size: .86rem; font-weight: 600; color: #16a34a; }
.od-state-label { font-size: .74rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: .6px; margin-bottom: 6px; }
.od-state-row { display: flex; align-items: center; gap: 10px; }
.od-pin { width: 38px; height: 38px; border-radius: 12px; background: #fff1e6; color: #ea580c; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.od-field label { display: block; margin-bottom: 6px; font-size: .88rem; font-weight: 700; color: #1e293b; }
.od-field label span { font-weight: 500; color: #94a3b8; }
.od-input, .od-select { width: 100%; box-sizing: border-box; height: 46px; padding: 0 14px; border: 1.5px solid #eadfd2; border-radius: 14px; background: #fff; color: #0f172a; font-size: .95rem; font-family: 'Poppins', sans-serif; outline: none; transition: border-color .2s ease, box-shadow .2s ease; }
textarea.od-input { height: auto; padding: 12px 14px; resize: vertical; }
.od-input::placeholder { color: #b8b1a8; }
.od-input:focus, .od-select:focus { border-color: #ea580c; box-shadow: 0 0 0 3px rgba(234, 88, 12, .15); }
.od-select { appearance: none; -webkit-appearance: none; cursor: pointer; font-weight: 600; padding-right: 40px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23ea580c' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; }
.od-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
@media (max-width: 440px) { .od-row2 { grid-template-columns: 1fr; } }
.od-foot { padding: 14px 22px 20px; background: #fffaf5; }
.od-submit { width: 100%; height: 52px; border: none; border-radius: 16px; cursor: pointer; color: #fff; font-family: 'Poppins', sans-serif; font-weight: 700; font-size: 1rem; display: flex; align-items: center; justify-content: center; gap: 10px; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); box-shadow: 0 10px 20px rgba(234, 88, 12, .32); transition: all .2s ease; }
.od-submit:hover { transform: translateY(-1px); box-shadow: 0 14px 24px rgba(234, 88, 12, .42); }
.od-submit:disabled { opacity: 0.7; cursor: not-allowed; }
@keyframes plFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes plPop2 { from { opacity: 0; transform: translateY(16px) scale(.97); } to { opacity: 1; transform: none; } }
.dr-fab { position: fixed; right: 20px; bottom: 20px; z-index: 1000; width: 56px; height: 56px; border-radius: 50%; border: none; cursor: pointer; color: #fff; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); box-shadow: 0 10px 22px rgba(234, 88, 12, .4); display: flex; align-items: center; justify-content: center; transition: transform .2s ease; animation: plPop .2s ease; }
.dr-fab:hover { transform: scale(1.08); }
.dr-fab b { position: absolute; top: -4px; right: -4px; min-width: 22px; height: 22px; padding: 0 5px; box-sizing: border-box; border-radius: 999px; background: #1e293b; color: #fff; font-size: .72rem; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; }
@keyframes plPop { from { opacity: 0; transform: scale(.95); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .dr, .dr-fab, .od-overlay, .od-modal { animation: none; transition: none; } }
/* Mobile only: cart opens as a bottom sheet (same content as the desktop drawer) */
.dr-backdrop { display: none; }
.dr-viewbar { position: fixed; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); z-index: 1000; height: 54px; padding: 0 20px; border: none; border-radius: 16px; cursor: pointer; color: #fff; font-family: 'Poppins', sans-serif; font-weight: 700; font-size: .98rem; display: flex; align-items: center; justify-content: space-between; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); box-shadow: 0 10px 24px rgba(15, 23, 42, .4); animation: plPop .2s ease; }
.dr-viewbar:active { transform: scale(.98); }
.dr-viewbar .l { display: flex; align-items: center; gap: 12px; }
.dr-viewbar .up { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); flex-shrink: 0; }
.dr-viewbar .up svg { animation: drBob 1.6s ease-in-out infinite; }
.dr-viewbar .a { font-size: 1.1rem; font-weight: 800; color: #ffa726; }
@keyframes drBob { 0%, 100% { transform: translateY(1px); } 50% { transform: translateY(-2px); } }
@media (prefers-reduced-motion: reduce) { .dr-viewbar .up svg { animation: none; } }
@media (max-width: 600px) {
    .dr-fab { display: none; }
    .dr-backdrop { display: block; position: fixed; inset: 0; z-index: 999; background: rgba(15, 23, 42, 0.45); opacity: 0; pointer-events: none; transition: opacity .25s ease; }
    .dr-backdrop.show { opacity: 1; pointer-events: auto; }
    .dr { left: 0; right: 0; top: auto !important; bottom: 0 !important; width: 100%; max-width: 100vw; height: 75vh !important; max-height: 75vh; border-radius: 24px 24px 0 0; border-left: none; border-right: none; border-bottom: none; box-shadow: 0 -12px 40px rgba(15, 23, 42, 0.25); transform: translateY(100%); z-index: 1000; }
    .dr.open { transform: translateY(0); }
    .dr-head { position: relative; padding-top: 24px; }
    .dr-head::before { content: ""; position: absolute; top: 9px; left: 50%; width: 40px; height: 4px; border-radius: 999px; background: #cbd5e1; transform: translateX(-50%); }
    .dr-body { min-height: 0; -webkit-overflow-scrolling: touch; }
    .dr-foot { padding-bottom: calc(18px + env(safe-area-inset-bottom, 0px)); }
}
`;

export default function CartDrawer({ cartItems, drawerOpen, setDrawerOpen, dynamicTop, drawerTop, increase, decrease, removeFromCart, clearCart, customerData }: CartDrawerProps) {
    const [showDetails, setShowDetails] = useState(false);
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const { customer: storedCustomer } = useCustomer();
    const location = useLocation();
    const isAdminRoute = location.pathname.toLowerCase().startsWith("/admin");
    const isAdminView = Boolean(isAdmin && isAdminRoute);

    // States for Order Form, Dialog
    const [orderOpen, setOrderOpen] = useState(false);
    const [order, setOrder] = useState({ name: "", mobile: "", area: "", town: "", note: "", state: "Tamil Nadu" });
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Auto-fill customer details from props, navigation state, or localStorage (customerDetails)
    useEffect(() => {
        const cust = customerData || (location.state as any)?.customerData;
        if (cust) {
            setOrder({
                name: cust.name || cust.customerName || cust.cus_name || (!isAdminView ? storedCustomer?.customerName || "" : ""),
                mobile: cust.mobile || cust.cus_mobileNumber || (!isAdminView ? storedCustomer?.customerPhoneNumber || "" : ""),
                area: cust.area || "",
                town: cust.town || cust.city || "",
                state: cust.state || "Tamil Nadu",
                note: cust.note || "",
            });
        } else if (!isAdminView && storedCustomer) {
            setOrder((prev) => ({
                ...prev,
                name: storedCustomer.customerName || prev.name,
                mobile: storedCustomer.customerPhoneNumber || prev.mobile,
            }));
        }
    }, [customerData, location.state, isAdminView, storedCustomer]);

    // Mobile: cart opens only when the customer taps "View Your bill" (not automatically when a product is added)
    const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 600px)").matches);
    const [sheetOpen, setSheetOpen] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia("(max-width: 600px)");
        const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);
    useEffect(() => { if (!drawerOpen) setSheetOpen(false); }, [drawerOpen]);
    const isOpen = isMobile ? sheetOpen : drawerOpen;
    const openSheet = () => { setSheetOpen(true); setDrawerOpen(true); };
    const closeSheet = () => { setSheetOpen(false); setDrawerOpen(false); };

    // Clear every item from the bill and hide the drawer
    const handleClearAll = () => {
        if (clearCart) {
            clearCart();
        } else {
            cartItems.forEach((item) => removeFromCart(item.key));
        }
        setShowDetails(false);
        closeSheet();
    };

    const setOrderField = (field: keyof typeof order, value: string) =>
        setOrder((prev) => ({ ...prev, [field]: value }));

    const totalQty = cartItems.reduce((s, i) => s + i.qty, 0);
    const totalNet = cartItems.reduce((s, i) => s + Number(i.product.net_amount) * i.qty, 0);
    const totalMrp = cartItems.reduce((s, i) => s + Number(i.product.mrp_price) * i.qty, 0);
    const totalSaved = Math.max(totalMrp - totalNet, 0);
    const handlingFee = getHandlingFee(order.state, totalNet);

    // Initial submit button click just opens confirmation dialog
    const handlePlaceOrderClick = (e: FormEvent) => {
        e.preventDefault();
        setConfirmOpen(true);
    };

    const handleConfirmOrder = async () => {
        setConfirmOpen(false);
        setIsSubmitting(true);

        try {
            const existingUid = customerData?.customer_uid || (location.state as any)?.customerData?.customer_uid || (location.state as any)?.orderCustomerUid;
            const customerUid = existingUid || `CUS-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

            const calculatedTotalProducts = cartItems.length;
            const calculatedTotalMrp = cartItems.reduce((sum, item) => sum + (Number(item.product.mrp_price) * item.qty), 0);
            const calculatedTotalNet = cartItems.reduce((sum, item) => sum + (Number(item.product.net_amount) * item.qty), 0);

            const singlePayload: CustomerSinglePayload = {
                customer_uid: customerUid,
                cus_name: order.name.trim(),
                cus_mobileNumber: order.mobile,
                state: order.state,
                city: order.town.trim(),
                area: order.area.trim(),
                note: order.note.trim(),
                Hand_fee: handlingFee,
                total_products: calculatedTotalProducts,
                total_mrp: calculatedTotalMrp,
                total_net_amount: calculatedTotalNet,
                Payment: isAdminView ? 'Yes' : 'No',
                sentTocustomer: isAdminView ? 'Completed' : 'Pending',
                flag: true
            };

            const productsPayload: CustomerProductsPayload = {
                customer_uid: customerUid,
                products: cartItems.map(({ product, qty }) => {
                    let pid: any = product.id;
                    const isCombo = product.product_type === 'Combo Offer';

                    if (isCombo && typeof pid === 'string') {
                        // Combo offer-in ID-yil irunthu kadaisi 4 digit-ai mattum edukkirom
                        const parts = pid.split('-');
                        const lastPart = parts[parts.length - 1]; // e.g. "1793515082685"
                        const last4Digits = lastPart.slice(-4);   // e.g. "2685"
                        pid = parseInt(last4Digits) || undefined;
                    } else {
                        // Normal product ID
                        pid = typeof product.id === 'string' ? parseInt(product.id) : product.id;
                    }

                    return {
                        product_id: pid,
                        product_type: product.product_type || "Others",
                        product_name: product.product_name,
                        quantity: qty,
                        mrp_price: Number(product.mrp_price),
                        offers: Number(product.offers) || 0,
                        net_amount: Number(product.net_amount),
                        has_offer: isCombo ? true : (Number(product.offers) > 0)
                    };
                })
            };

            // API call
            await saveCustomerInTwoSteps(singlePayload, productsPayload);

            if (isAdminView) {
                // Admin Flow:
                // - Do NOT redirect to WhatsApp
                // - Do NOT open WhatsApp or trigger any WhatsApp API/action
                // - Display a success toast message: "Bill generated successfully!"
                // - Navigate directly to the existing Customer Page
                showSuccessToast("Bill generated successfully!");

                if (clearCart) clearCart();
                setConfirmOpen(false);
                setOrderOpen(false);
                closeSheet();

                setTimeout(() => {
                    navigate('/Customer');
                }, 800);
            } else {
                // Customer Flow:
                // - Maintain existing WhatsApp-based product selection and billing flow
                // WhatsApp Message Formatting
                const DIVIDER = "--------------------------------";

                const itemsText = cartItems.map(({ product, qty }, i) => {
                    const unitPrice = Number(product.net_amount);
                    const lineTotal = unitPrice * qty;
                    const isCombo = product.product_type === 'Combo Offer';

                    if (isCombo) {
                        const comboItems = (product as any).items;
                        const comboItemsList =
                            comboItems && Array.isArray(comboItems)
                                ? comboItems.map((it: any) => `   - ${it.name} x ${it.qty}`).join('\n')
                                : "   - (Combo offer items)";

                        return [
                            `*${i + 1}. Combo Offer*`,
                            comboItemsList,
                            `   Price: *${formatPrice(lineTotal)}*`
                        ].join('\n');
                    }

                    const lineMrpTotal = Number(product.mrp_price) * qty;
                    return [
                        `*${i + 1}. ${product.product_name}*`,
                        `   Type: ${product.product_type || 'Cracker'}`,
                        `   MRP: ~${formatPrice(lineMrpTotal)}~`,
                        `   ${formatPrice(unitPrice)} x ${qty} Qty = *${formatPrice(lineTotal)}*`
                    ].join('\n');
                }).join("\n\n");

                const message = [
                    "*Hi Leo Royal Crackers*",
                    "*NEW ORDER ( புதிய ஆர்டர் )*",
                    DIVIDER,
                    "",
                    "*CUSTOMER DETAILS*",
                    `Name: ${order.name.trim()}`,
                    `Mobile: ${order.mobile}`,
                    `Area: ${order.area.trim()}`,
                    `City: ${order.town.trim()}`,
                    `State: ${order.state}`,
                    ...(order.note.trim() ? [`Note: ${order.note.trim()}`] : []),
                    "",
                    DIVIDER,
                    "*ORDER ITEMS*",
                    "",
                    itemsText,
                    "",
                    DIVIDER,
                    "*BILL SUMMARY*",
                    `Total MRP: ${formatPrice(totalMrp)}`,
                    ...(totalSaved > 0 ? [`Discount: -${formatPrice(totalSaved)}`] : []),
                    `Handling Fee: +${formatPrice(handlingFee)}`,
                    "",
                    `*NET TOTAL: ${formatPrice(totalNet)}*`,
                    ...(totalSaved > 0 ? ["", `You saved ${formatPrice(totalSaved)}`] : []),
                    "",
                    DIVIDER,
                    "நன்றி! Thank you for your order"
                ].join("\n");

                const base = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : "https://wa.me/";
                window.open(`${base}?text=${encodeURIComponent(message)}`, "_blank");

                showSuccessToast("Order placed successfully!");

                if (clearCart) clearCart();
                setConfirmOpen(false);
                setOrderOpen(false);
                closeSheet();

                setTimeout(() => {
                    navigate('/home');
                }, 1500);
            }
        } catch (err: any) {
            console.error("Failed to save customer order", err);
            const errMsg = err?.response?.data?.message || (isAdminView ? "Failed to generate bill." : "Order failed. Please try again.");
            showErrorToast(errMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <style>{css}</style>

            <div className={`dr-backdrop ${isOpen ? "show" : ""}`} onClick={closeSheet} aria-hidden="true" />

            <aside
                className={`dr ${isOpen ? "open" : ""}`}
                aria-hidden={!isOpen}
                style={{
                    top: `${drawerTop || 76}px`,
                    height: `calc(100vh - ${(drawerTop || 76) + 20}px)`,
                }}
            >
                <div className="dr-head">
                    <h3 className="dr-title">Your bill{totalQty > 0 && <span>{totalQty} item{totalQty > 1 ? "s" : ""}</span>}</h3>
                    <div className="dr-actions">
                        {cartItems.length > 0 && (
                            <button className="dr-clear" onClick={handleClearAll} aria-label="Clear all items" title="Clear all">
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="3 6 5 6 21 6" />
                                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                    <path d="M10 11v6M14 11v6" />
                                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                                </svg>
                            </button>
                        )}
                        <button className="dr-close" onClick={closeSheet} aria-label="Close cart">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="dr-body">
                    {cartItems.length === 0 ? (
                        <div className="dr-empty">
                            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="9" cy="21" r="1"></circle>
                                <circle cx="20" cy="21" r="1"></circle>
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                            </svg>
                            Your cart is empty
                        </div>
                    ) : (
                        cartItems.map(({ key, product, qty }) => (
                            <div className="dr-item" key={key}>
                                <div className="dr-info">
                                    <div className="dr-name" title={product.product_name}>{product.product_name}</div>
                                    <div className="dr-sub">{formatPrice(Number(product.net_amount))} × {qty}</div>
                                    <div className="dr-sub">MRP {formatPrice(Number(product.mrp_price))}</div>
                                </div>
                                <div className="dr-step">
                                    <button className="dr-circle" onClick={() => decrease(key)} aria-label="Decrease quantity">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                                            <line x1="5" y1="12" x2="19" y2="12" />
                                        </svg>
                                    </button>
                                    <span className="dr-q">{qty}</span>
                                    <button className="dr-circle" onClick={() => increase(key)} aria-label="Increase quantity">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                                            <line x1="12" y1="5" x2="12" y2="19" />
                                            <line x1="5" y1="12" x2="19" y2="12" />
                                        </svg>
                                    </button>
                                </div>
                                <div className="dr-line">{formatPrice(Number(product.net_amount) * qty)}</div>
                                <button className="dr-del" onClick={() => removeFromCart(key)} aria-label={`Remove ${product.product_name}`} title="Remove">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                        <path d="M10 11v6M14 11v6" />
                                        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                                    </svg>
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {cartItems.length > 0 && (
                    <div className="dr-foot">
                        <div className="dr-total">
                            <span className="l">Total</span>
                            <span className="r">{formatPrice(totalNet)}</span>
                        </div>
                        <button className="dr-toggle" onClick={() => setShowDetails((v) => !v)}>
                            Price details {showDetails ? "▴" : "▾"}
                        </button>
                        {showDetails && (
                            <div className="dr-details">
                                <div><span>Items total (MRP)</span><span>{formatPrice(totalMrp)}</span></div>
                                {totalSaved > 0 && <div className="save"><span>You save</span><span>− {formatPrice(totalSaved)}</span></div>}
                                <div><span>Net total</span><span>{formatPrice(totalNet)}</span></div>
                            </div>
                        )}
                        {!isAdminView && totalNet < 3000 && (
                            <div style={{ color: '#dc2626', fontSize: '0.85rem', textAlign: 'center', marginTop: '12px', fontWeight: 600 }}>
                                Minimum order amount is ₹3,000. Please add more items.
                            </div>
                        )}

                        <button
                            className="dr-wa"
                            onClick={() => setOrderOpen(true)}
                            disabled={!isAdminView && totalNet < 3000}
                            style={{
                                opacity: (!isAdminView && totalNet < 3000) ? 0.5 : 1,
                                cursor: (!isAdminView && totalNet < 3000) ? 'not-allowed' : 'pointer'
                            }}
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.04 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z" />
                            </svg>
                            Enter your details
                        </button>
                    </div>
                )}
            </aside>

            {isMobile && !isOpen && totalQty > 0 && (
                <button className="dr-viewbar" onClick={openSheet} aria-label="View your bill">
                    <span className="l">
                        <span className="up">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <line x1="12" y1="19" x2="12" y2="5" />
                                <polyline points="5 12 12 5 19 12" />
                            </svg>
                        </span>
                        View Your bill
                    </span>
                    <span className="a">{formatPrice(totalNet)}</span>
                </button>
            )}

            {!isMobile && !drawerOpen && totalQty > 0 && (
                <button className="dr-fab" onClick={() => setDrawerOpen(true)} aria-label="Open cart">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                    <b>{totalQty}</b>
                </button>
            )}

            {orderOpen && (
                <div className="od-overlay">
                    <div className="od-modal" role="dialog" aria-modal="true" aria-label="Your details">
                        <div className="od-head">
                            <h3>Your details</h3>
                            <button type="button" className="dr-close" onClick={() => setOrderOpen(false)} aria-label="Close">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>

                        {/* Form submit changes to trigger confirmation dialog first */}
                        <form className="od-form" onSubmit={handlePlaceOrderClick}>
                            <div className="od-scroll">
                                <div className="od-card">
                                    {cartItems.map(({ key, product, qty }) => {
                                        const o = Number(product.offers);
                                        return (
                                            <div className="od-line" key={key}>
                                                <div className="top">
                                                    <span className="nm">{product.product_name} × {qty}</span>
                                                    <span className="p">{formatPrice(Number(product.net_amount) * qty)}</span>
                                                </div>
                                                <div className="meta">
                                                    <span className="mrp">MRP {formatPrice(Number(product.mrp_price))}</span>
                                                    {!isNaN(o) && o > 0 && <small>{o}% off</small>}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div className="od-mrprow">
                                        <span>Total MRP<span className="od-ta">மொத்த தொகை</span></span>
                                        <span>{formatPrice(totalMrp)}</span>
                                    </div>
                                    {totalSaved > 0 && (
                                        <div className="od-save">
                                            <span>You save<span className="od-ta">நீங்கள் சேமிப்பது</span></span>
                                            <span>− {formatPrice(totalSaved)}</span>
                                        </div>
                                    )}
                                    <div className="od-hfeerow">
                                        <span>Handling fee<span className="od-ta">கையாளுதல் கட்டணம்</span></span>
                                        <span>{formatPrice(handlingFee)}</span>
                                    </div>
                                    <div className="od-sum">
                                        <span className="l">Net amount<span className="od-ta">நிகர தொகை</span></span>
                                        <span className="r">{formatPrice(totalNet)}</span>
                                    </div>
                                </div>

                                <div className="od-card">
                                    <div className="od-state-label">State</div>
                                    <div className="od-state-row">
                                        <div className="od-pin">
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                                <circle cx="12" cy="10" r="3" />
                                            </svg>
                                        </div>
                                        <select
                                            className="od-select"
                                            value={order.state}
                                            onChange={(e) => setOrderField("state", e.target.value)}
                                            required
                                            aria-label="State"
                                        >
                                            {INDIAN_STATES.map((st) => (
                                                <option key={st} value={st}>{st}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="od-hfee">
                                        <span>Handling fee<span className="od-ta">கையாளுதல் கட்டணம்</span>{handlingFee === 0 ? ` (free above ${formatPrice(FREE_HANDLING_ABOVE)})` : ""}</span>
                                        <b>{formatPrice(handlingFee)}</b>
                                    </div>
                                </div>

                                <div className="od-field">
                                    <label>Your name</label>
                                    <input className="od-input" type="text" required placeholder="Enter your name"
                                        value={order.name} onChange={(e) => setOrderField("name", e.target.value)} />
                                </div>

                                <div className="od-field">
                                    <label>Mobile number <span>(10 digits)</span></label>
                                    <input className="od-input" type="tel" inputMode="numeric" required placeholder="Enter your Mobile Number"
                                        pattern="[0-9]{10}" maxLength={10} title="Enter a 10 digit mobile number"
                                        value={order.mobile}
                                        onChange={(e) => setOrderField("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))} />
                                </div>

                                <div className="od-row2">
                                    <div className="od-field">
                                        <label>Area</label>
                                        <input className="od-input" type="text" required placeholder="Area"
                                            value={order.area} onChange={(e) => setOrderField("area", e.target.value)} />
                                    </div>
                                    <div className="od-field">
                                        <label>Town / City</label>
                                        <input className="od-input" type="text" required placeholder="Town / City"
                                            value={order.town} onChange={(e) => setOrderField("town", e.target.value)} />
                                    </div>
                                </div>

                                <div className="od-field">
                                    <label>Note <span>(optional)</span></label>
                                    <textarea className="od-input" rows={2} placeholder="Anything we should know?"
                                        value={order.note} onChange={(e) => setOrderField("note", e.target.value)} />
                                </div>
                            </div>

                            <div className="od-foot">
                                <button type="submit" className="od-submit" disabled={isSubmitting}>
                                    {!isAdminView && (
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                            <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.04 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z" />
                                        </svg>
                                    )}
                                    {isSubmitting ? "Processing..." : (isAdminView ? "Generate Bill" : "Place order on WhatsApp")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirmation Dialog */}
            <Dialog
                open={confirmOpen}
                onClose={() => !isSubmitting && setConfirmOpen(false)}
                sx={{ "& .MuiDialog-paper": { borderRadius: "16px", p: 1, m: 2 } }}
            >
                <DialogTitle sx={{ fontWeight: 'bold' }}>
                    {isAdminView ? "Confirm Bill Generation" : "Confirm Order"}
                </DialogTitle>
                <DialogContent>
                    {isAdminView
                        ? "Are you sure you want to generate this bill and save the customer details?"
                        : "Are you sure you want to confirm and send this order?"}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setConfirmOpen(false)} color="inherit" disabled={isSubmitting} sx={{ fontWeight: 'bold' }}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirmOrder} variant="contained" color="success" disabled={isSubmitting} sx={{ fontWeight: 'bold', borderRadius: '8px' }}>
                        {isSubmitting ? "Processing..." : "OK"}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}