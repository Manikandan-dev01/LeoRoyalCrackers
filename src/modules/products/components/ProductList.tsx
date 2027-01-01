import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import type { ProductPayload } from '../types';
import { fetchOffers, fetchOfferProducts } from '../../offers/services/offersApi';
import CartDrawer from './CartDrawer';
import CategoryNav from './CategoryNav';
import ProductSearch from './ProductSearch';
import { showSuccessToast, showErrorToast } from '../../../utils/toast';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';

interface ProductListProps {
    products: ProductPayload[];
    onEdit?: (product: ProductPayload) => void;
    onCartDrawerChange?: (open: boolean) => void;
    drawerTop?: number;
    customerData?: any;
    orderItems?: any[];
    readOnly?: boolean;
}

const TYPE_ORDER = ["Sparklers", "Rockets", "Chakras", "Flower Pots", "Atom Bombs"];
const TYPE_TINTS: Record<string, { bg: string; accent: string }> = {
    "Sparklers": { bg: "#fdf1f1", accent: "#e11d48" },
    "Rockets": { bg: "#eef4ff", accent: "#2563eb" },
    "Chakras": { bg: "#fff6e8", accent: "#ea580c" },
    "Flower Pots": { bg: "#effaf1", accent: "#16a34a" },
    "Atom Bombs": { bg: "#f4effd", accent: "#7c3aed" },
    "Combo Offer": { bg: "#fff4e5", accent: "#f59e0b" },
};
const FALLBACK_TINT = { bg: "#f1f5f9", accent: "#475569" };
const TYPE_TAMIL: Record<string, string> = {
    "Sparklers": "மத்தாப்பு",
    "Rockets": "ராக்கெட்",
    "Chakras": "சக்கரம்",
    "Flower Pots": "புஷ்வாணம்",
    "Atom Bombs": "அணுகுண்டு",
    "Combo Offer": "காம்போ ஆஃபர்",
    "Others": "மற்றவை",
};
const TYPE_EMOJI: Record<string, string> = {
    "Sparklers": "✨", "Rockets": "🚀", "Chakras": "🌀", "Flower Pots": "🎆", "Atom Bombs": "💥", "Others": "📦", "Combo Offer": "🎁",
};

/* ---------------- Combo Offer (data from OfferBuilder -> allOffers) ---------------- */
const COMBO_TYPE = "Combo Offer";

interface ComboCard {
    key: string;
    offerId: string;
    target: number;
    totalProducts: number;
    totalQty: number;
    net: number;
    mrp: number;
    pct: number;
    images: string[];
    items: { name: string; image: string; qty: number }[];
    product: ProductPayload; // synthetic product so the existing cart / drawer works unchanged
}

const toNumber = (v: any): number => {
    const n = Number(v);
    return isNaN(n) ? 0 : n;
};
const round2n = (n: number) => Math.round(n * 100) / 100;

// the serializer's nested products key can have any name: find the array of offer products
const findOfferRows = (offer: any): any[] => {
    for (const k of Object.keys(offer || {})) {
        const v = offer[k];
        if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && "product_name" in v[0]) return v;
    }
    return [];
};

const toComboCard = (o: any, rows: any[]): ComboCard => {
    const net = round2n(toNumber(o.total_netprice) || rows.reduce((s, r) => s + toNumber(r.net_price), 0));
    const mrp = round2n(toNumber(o.total_mrp) || rows.reduce((s, r) => s + toNumber(r.mrp_price), 0));
    const totalProducts = toNumber(o.total_products) || rows.length;
    const totalQty = toNumber(o.total_quantity) || rows.reduce((s, r) => s + (toNumber(r.quantity) || 1), 0);
    const m = /(\d+)/.exec(String(o.offer_id));
    const target = m ? Number(m[1]) : Math.round(net);
    const pct = mrp > net ? Math.round((1 - net / mrp) * 1000) / 10 : 0;
    const images: string[] = [];
    if (o.banner_image) images.push(String(o.banner_image));
    rows.forEach((r) => { if (r.product_image && !images.includes(r.product_image)) images.push(r.product_image); });
    const items = rows.map((r) => ({
        name: String(r.product_name ?? ""),
        image: String(r.product_image ?? ""),
        qty: Math.max(1, toNumber(r.quantity) || 1),
    }));
    const key = `combo-${o.offer_id}`;
    const product = {
        id: key,
        product_name: `Combo Offer ₹${target}`,
        product_type: COMBO_TYPE,
        product_image: images[0],
        // cart price = the combo offer amount itself (e.g. 9999); no MRP / discount for combos
        net_amount: target,
        mrp_price: target,
        offers: 0,
        isCombo: true,
        flag: true,
        items: items
    } as any as ProductPayload;
    return { key, offerId: String(o.offer_id), target, totalProducts, totalQty, net, mrp, pct, images, items, product };
};

const css = `
/* Main layout with sticky drawer on desktop so it sits below Carousel and sticks on scroll */
.pl-layout.pl-readonly .pl-actions, .pl-layout.pl-readonly .pl-edit { display: none !important; }
.pl-layout { display: flex; align-items: flex-start; position: relative; width: 100%; box-sizing: border-box; min-height: 100vh; }
.pl-wrap { flex: 1 1 0%; min-width: 0; width: 100%; display: flex; flex-direction: column; gap: 20px; padding-bottom: 40px; font-family: 'Poppins', sans-serif; transition: all 0.35s cubic-bezier(.25, .8, .25, 1); }
.dr-sidebar { width: 0; margin-left: 0; flex-shrink: 0; visibility: hidden; align-self: stretch; transition: width 0.35s cubic-bezier(.25, .8, .25, 1), margin-left 0.35s cubic-bezier(.25, .8, .25, 1), visibility 0.35s; }
.pl-layout.drawer-open .dr-sidebar,
.dr-sidebar.open { width: 380px; margin-left: 20px; visibility: visible; }
@media (max-width: 900px) { 
    .pl-layout { display: block; }
    .dr-sidebar { width: 0 !important; margin-left: 0 !important; display: contents; }
}
.pl-section { scroll-margin-top: 50px; border-radius: 20px; padding: 68px 20px 22px; border: 1px solid rgba(15, 23, 42, 0.04); }.pl-section { border-radius: 20px; padding: 18px 20px 22px; border: 1px solid rgba(15, 23, 42, 0.04); }
.pl-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.pl-sec-title { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 1.3rem; font-weight: 800; color: #1e293b; letter-spacing: -.2px; }
.pl-sec-bar { width: 5px; height: 24px; border-radius: 4px; }
.pl-sec-right { display: flex; align-items: center; gap: 12px; }
.pl-sec-pill { font-size: .78rem; font-weight: 700; color: #047857; background: #dcfce7; padding: 5px 14px; border-radius: 999px; white-space: nowrap; }
.pl-sec-count { min-width: 30px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 999px; background: #fff; color: #475569; font-size: .82rem; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(15, 23, 42, .08); }
.pl-gridbox { container-type: inline-size; }
.pl-grid { display: grid; grid-template-columns: repeat(auto-fill, 210px); gap: 14px; justify-content: start; }
@media (max-width: 520px) { .pl-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .pl-section { padding: 14px 12px 16px; } }
.pl-card { position: relative; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; display: flex; flex-direction: column; height: 100%; box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06); transition: transform .25s cubic-bezier(.22, 1, .36, 1), box-shadow .25s ease, border-color .25s ease; animation: plIn .4s ease both; }
.pl-card:hover { transform: translateY(-5px); box-shadow: 0 18px 34px -8px rgba(15, 23, 42, 0.18); border-color: #cbd5e1; }
.pl-card.in-cart { border-color: #10b981; box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2), 0 10px 24px rgba(15, 23, 42, 0.1); }
.pl-media { position: relative; height: 132px; margin: 0; border-radius: 0; flex-shrink: 0; display: flex; justify-content: center; align-items: center; padding: 26px 12px 10px; box-sizing: border-box; overflow: hidden; background: radial-gradient(circle at 50% 45%, #ffffff 0%, #f8fafc 75%, #eef2f6 100%); border-bottom: 1px solid #f1f5f9; }
.pl-media img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px; transition: transform .35s cubic-bezier(.22, 1, .36, 1); }
.pl-card:hover .pl-media img { transform: scale(1.08); }
.pl-noimg { display: flex; flex-direction: column; align-items: center; gap: 6px; color: #94a3b8; font-size: .72rem; font-weight: 500; text-align: center; }
.pl-top { position: absolute; top: 0; left: 0; right: 0; height: auto; display: flex; align-items: flex-start; justify-content: space-between; gap: 4px; z-index: 2; pointer-events: none; min-width: 0; padding: 0 6px 0 0; }
.pl-top > * { pointer-events: auto; }
.pl-offer { display: inline-flex; align-items: center; gap: 3px; height: 22px; max-width: calc(100% - 30px); box-sizing: border-box; font-size: .6rem; font-weight: 800; letter-spacing: .25px; color: #fff; padding: 0 10px 0 8px; border-radius: 0 0 10px 0; border: none; background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%); box-shadow: 0 3px 8px rgba(185, 28, 28, .28); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; }
.pl-edit { width: 26px; height: 26px; margin: 6px 0 0 auto; border-radius: 8px; border: 1.5px solid #fff; background: #0f172a; color: #fff; cursor: pointer; padding: 0; display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 8px rgba(15, 23, 42, .25); transition: all .2s ease; }
.pl-edit:hover { background: #ea580c; transform: scale(1.08); }
.pl-body { padding: 10px 0 0; display: flex; flex-direction: column; flex-grow: 1; text-align: center; }
.pl-name { margin: 0; padding: 0 10px; font-size: .86rem; color: #0f172a; font-weight: 700; line-height: 1.28; height: 2.55em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.pl-price { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin: 6px 10px 10px; padding: 6px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; height: 42px; box-sizing: border-box; }
.pl-pcol { display: flex; flex-direction: column; justify-content: center; line-height: 1.15; min-width: 0; }
.pl-pcol.left { align-items: flex-start; }
.pl-pcol.right { align-items: flex-end; margin-left: auto; }
.pl-plabel { font-size: .58rem; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; color: #94a3b8; }
.pl-plabel.net { color: #ea580c; }
.pl-pdiv { width: 1px; height: 22px; background: #e2e8f0; flex-shrink: 0; }
.pl-net { font-size: .96rem; font-weight: 800; color: #0f172a; letter-spacing: -.2px; white-space: nowrap; }
.pl-mrp { font-size: .78rem; color: #94a3b8; text-decoration: line-through; font-weight: 600; white-space: nowrap; }
.pl-actions { margin-top: auto; height: 38px; display: flex; gap: 0; padding: 0; }
.pl-add { width: 100%; height: 100%; border: none; border-radius: 0; color: #fff; font-weight: 700; font-size: .76rem; padding: 0 8px; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); box-shadow: none; transition: background .22s ease, transform .15s ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: .2px; }
.pl-add:hover { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); transform: none; box-shadow: none; }
.pl-card .pl-stepper { border-radius: 0; border: none; border-top: 1.5px solid #10b981; background: #ecfdf5; padding: 3px 6px; }
.pl-card .pl-step-btn { border-radius: 8px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); }
.pl-card .pl-qty { color: #065f46; }
.pl-add:hover { transform: translateY(-1px); box-shadow: 0 8px 16px rgba(234, 88, 12, .34); }
.pl-add:active { transform: scale(.98); }

/* Custom toggle buttons for Active/Inactive in ProductDetails page */
.pl-toggle-btn { flex: 1; min-width: 0; height: 100%; border: none; border-top: 1.5px solid #e2e8f0; border-radius: 0; font-weight: 700; font-size: .74rem; padding: 0 6px; cursor: pointer; display: flex; justify-content: center; align-items: center; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; transition: all 0.2s ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pl-toggle-btn + .pl-toggle-btn { border-left: 1px solid #e2e8f0; }
.pl-toggle-active { background: #dcfce7; color: #15803d; border-top-color: #16a34a; font-weight: 800; }
.pl-toggle-active:hover { background: #bbf7d0; }
.pl-toggle-inactive { background: #fee2e2; color: #b91c1c; border-top-color: #ef4444; font-weight: 800; }
.pl-toggle-inactive:hover { background: #fecaca; }
.pl-toggle-idle { background: #f8fafc; color: #64748b; border-top-color: #e2e8f0; }
.pl-toggle-idle:hover { background: #e2e8f0; color: #0f172a; }

.pl-stepper { width: 100%; height: 100%; display: flex; align-items: center; justify-content: space-between; box-sizing: border-box; border-radius: 9px; padding: 2px; background: #fff7ef; border: 1.5px solid #ea580c; animation: plPop .18s ease; }
.pl-step-btn { width: 28px; height: 100%; border: none; border-radius: 7px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); transition: all .15s ease; padding: 0; }
.pl-step-btn:hover { filter: brightness(1.08); }
.pl-step-btn:active { transform: scale(.92); }
.pl-qty { flex: 1; text-align: center; font-size: .92rem; font-weight: 800; color: #c2410c; user-select: none; }
.pl-action-edit-btn { width: 31px; height: 100%; border-radius: 9px; border: 1.5px solid #fed7aa; background: #fff7ed; color: #ea580c; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.2s ease; box-shadow: 0 2px 6px rgba(234, 88, 12, 0.15); padding: 0; }
.pl-action-edit-btn:hover { background: #ea580c; color: #ffffff; border-color: #ea580c; transform: translateY(-1px); box-shadow: 0 4px 10px rgba(234, 88, 12, 0.25); }
.pl-empty { display: flex; flex-direction: column; align-items: center; text-align: center; background: #fff; border-radius: 20px; border: 1px solid #eceff5; padding: 56px 20px; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05); font-family: 'Poppins', sans-serif; }
.pl-empty-ico { width: 80px; height: 80px; border-radius: 50%; background: #fff1e6; color: #ea580c; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; box-shadow: 0 0 0 10px #fff8f1; }
@keyframes plIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes plPop { from { opacity: 0; transform: scale(.95); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .pl-card, .pl-media img, .pl-stepper { animation: none; transition: none; } }
.pl-card.highlight { border-color: #ea580c; box-shadow: 0 0 0 4px rgba(234, 88, 12, 0.25); transform: scale(1.02); z-index: 10; transition: all 0.3s ease; }
.pl-sticky-header {
    position: sticky;
    top: 60px; 
    z-index: 50;
    background: #ffffff;
    margin-top: -30px; 
    padding-top: 10px; 
    padding-bottom: 10px;
    margin-bottom: 5px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

/* ================= RESPONSIVE ================= */
.pl-layout, .pl-wrap, .pl-section, .pl-gridbox, .pl-grid, .pl-card { max-width: 100%; }
.pl-grid > * { min-width: 0; }
.pl-name, .pl-sec-title { overflow-wrap: anywhere; }
@media (max-width: 1024px) { .pl-grid { gap: 16px; } }
@media (max-width: 768px) {
    .pl-wrap { gap: 16px; padding-bottom: 28px; }
    .pl-section { border-radius: 16px; }
    .pl-sec-title { font-size: 1.15rem; }
    .pl-grid { gap: 14px; }
    .pl-media { height: 110px; }
    .pl-name { font-size: .92rem; }
    .pl-net { font-size: 1.15rem; }
}
@media (max-width: 520px) {
    .pl-wrap { gap: 12px; padding-bottom: 24px; }
    .pl-section { border-radius: 16px; padding: 12px 10px 14px; }
    .pl-sec-head { margin-bottom: 12px; gap: 8px; }
    .pl-sec-title { font-size: 1rem; gap: 8px; }
    .pl-sec-bar { width: 4px; height: 20px; }
    .pl-sec-right { gap: 6px; }
    .pl-sec-pill { font-size: .64rem; padding: 4px 8px; }
    .pl-sec-count { min-width: 24px; height: 24px; font-size: .74rem; }
    .pl-grid { gap: 10px; }
    .pl-card { border-radius: 14px; }
    .pl-media { height: 106px; padding: 24px 8px 8px; }
    .pl-top { top: 0; left: 0; right: 0; }
    .pl-offer { height: 20px; font-size: .56rem; padding: 0 7px; border-radius: 0 0 8px 0; max-width: calc(100% - 22px); }
    .pl-body { padding: 8px 0 0; }
    .pl-name { padding: 0 8px; font-size: .8rem; height: 2.5em; }
    .pl-price { gap: 4px; margin: 4px 8px 8px; padding: 4px 7px; height: 38px; border-radius: 9px; }
    .pl-plabel { font-size: .52rem; letter-spacing: .4px; }
    .pl-pdiv { height: 20px; }
    .pl-net { font-size: .88rem; }
    .pl-mrp { font-size: .68rem; }
    .pl-actions { height: 36px; padding: 0; }
    .pl-add { font-size: .68rem; gap: 4px; padding: 0 4px; border-radius: 0; }
    .pl-add svg { width: 13px; height: 13px; flex-shrink: 0; }
    .pl-card .pl-stepper { border-radius: 0; padding: 3px 5px; }
    .pl-step-btn { width: 26px; border-radius: 6px; }
    .pl-qty { font-size: .86rem; }
    .pl-toggle-btn { font-size: .68rem; }
}
@media (max-width: 380px) {
    .pl-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px; }
    .pl-media { height: 96px; padding: 22px 6px 6px; }
    .pl-name { font-size: .75rem; height: 2.5em; padding: 0 6px; }
    .pl-price { margin: 4px 6px 6px; padding: 3px 6px; height: 36px; }
    .pl-net { font-size: .82rem; }
    .pl-mrp { font-size: .62rem; }
    .pl-add { font-size: .64rem; padding: 0 3px; gap: 3px; }
    .pl-add svg { width: 12px; height: 12px; }
    .pl-step-btn { width: 24px; }
    .pl-qty { font-size: .82rem; }
    .pl-offer { font-size: .52rem; padding: 0 6px; height: 19px; }
}
@media (hover: none) {
    .pl-card:hover { transform: none; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05); border-color: #eceff5; }
    .pl-card.in-cart:hover { border-color: #ea580c; }
    .pl-card:hover .pl-media img { transform: none; }
    .pl-add:hover { transform: none; box-shadow: 0 6px 14px rgba(234, 88, 12, .26); }
    .pl-edit:hover { transform: none; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); }
}
@media (max-height: 480px) and (orientation: landscape) {
    .pl-media { height: 84px; }
}
.pl-sticky-header.static-mode {
    position: static !important;
    margin-top: 0 !important;
}
@media (max-width: 600px) { .pl-cart-fab { display: none !important; } }
/* ================= COMBO OFFER (LIGHT FESTIVE SHOWCASE SECTION) ================= */
.pl-combo-section { position: relative; overflow: hidden; border-radius: 24px !important; padding: 22px 24px 26px !important; background: linear-gradient(125deg, #fff5eb 0%, #fffbeb 48%, #ecfdf5 100%) !important; border: 1.5px solid #fed7aa !important; box-shadow: 0 12px 30px -12px rgba(234, 88, 12, 0.16), 0 2px 8px rgba(15, 23, 42, 0.04); }
.pl-combo-section::before { content: ""; position: absolute; inset: 0; background-image: radial-gradient(rgba(234, 88, 12, 0.09) 1px, transparent 1px); background-size: 20px 20px; opacity: 0.65; pointer-events: none; }
.pl-combo-section::after { content: ""; position: absolute; top: -70px; right: -50px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, rgba(251, 191, 36, 0.25) 0%, transparent 70%); pointer-events: none; }
.pl-combo-section .pl-sec-head, .pl-combo-section .pl-gridbox { position: relative; z-index: 1; }
.pl-combo-section .pl-sec-title { color: #0f172a !important; }
.pl-combo-section .pl-sec-bar { background: linear-gradient(180deg, #f59e0b 0%, #ea580c 100%) !important; box-shadow: 0 0 8px rgba(234, 88, 12, 0.35); }
.pl-combo-section .pl-sec-pill { background: #dcfce7 !important; color: #15803d !important; border: 1px solid #bbf7d0; }
.pl-combo-section .pl-sec-count { background: #ffffff !important; color: #ea580c !important; border: 1px solid #fed7aa; box-shadow: 0 2px 6px rgba(234, 88, 12, 0.12) !important; }
@media (max-width: 520px) { .pl-combo-section { padding: 16px 14px 18px !important; border-radius: 18px !important; } }
.pl-combo-grid { display: grid; grid-template-columns: repeat(auto-fill, 380px); gap: 16px; justify-content: start; }
@media (max-width: 520px) { .pl-combo-grid { grid-template-columns: 1fr; gap: 12px; } }
.pl-ccard { position: relative; display: flex; align-items: stretch; gap: 12px; padding: 12px 14px; border-radius: 18px; background: linear-gradient(135deg, #ffffff 0%, #fffaf0 60%, #ffedd5 100%); border: 1.5px solid #fed7aa; box-shadow: 0 8px 22px rgba(234, 88, 12, 0.1); overflow: hidden; box-sizing: border-box; transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; animation: plIn .4s ease both; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; }
.pl-ccard::before { content: ""; position: absolute; top: 0; left: 0; bottom: 0; width: 5px; background: linear-gradient(180deg, #f59e0b 0%, #ea580c 55%, #dc2626 100%); }
.pl-ccard:hover { transform: translateY(-3px); box-shadow: 0 14px 30px rgba(234, 88, 12, 0.18); border-color: #fb923c; }
.pl-ccard.in-cart { border-color: #ea580c; box-shadow: 0 0 0 2px rgba(234, 88, 12, 0.2), 0 12px 26px rgba(234, 88, 12, 0.16); }
.pl-ccard-visual { position: relative; flex: 0 0 112px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 10px 6px; border-radius: 14px; background: rgba(255, 255, 255, 0.85); border: 1px solid #ffedd5; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.pl-combo-stack { position: relative; width: 92px; height: 56px; display: flex; align-items: center; justify-content: center; }
.pl-combo-simg { position: absolute; width: 52px; height: 52px; border-radius: 12px; background: #fff; border: 2px solid #fff; box-shadow: 0 6px 14px rgba(15, 23, 42, 0.14); overflow: hidden; display: flex; align-items: center; justify-content: center; transition: transform .25s ease; }
.pl-combo-simg img { width: 100%; height: 100%; object-fit: contain; }
.pl-combo-simg.i-0 { left: 0; transform: rotate(-8deg); z-index: 1; }
.pl-combo-simg.i-1 { left: 20px; transform: translateY(-3px) scale(1.06); z-index: 3; }
.pl-combo-simg.i-2 { left: 40px; transform: rotate(8deg); z-index: 2; }
.pl-ccard:hover .pl-combo-simg.i-0 { transform: rotate(-12deg) translateX(-4px); }
.pl-ccard:hover .pl-combo-simg.i-2 { transform: rotate(12deg) translateX(4px); }
.pl-ccard-body { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }
.pl-ccard-badges { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; overflow: hidden; min-height: 22px; }
.pl-ccard-tag { display: inline-flex; align-items: center; gap: 4px; font-size: .62rem; font-weight: 800; letter-spacing: .2px; text-transform: uppercase; color: #c2410c; background: #ffedd5; padding: 3px 8px; border-radius: 999px; white-space: nowrap; flex-shrink: 0; }
.pl-ccard-off { display: inline-flex; align-items: center; font-size: .62rem; font-weight: 800; color: #fff; background: linear-gradient(135deg, #f43f5e 0%, #dc2626 100%); padding: 3px 8px; border-radius: 999px; box-shadow: 0 3px 8px rgba(220, 38, 38, .25); white-space: nowrap; flex-shrink: 0; }
.pl-ccard-count { display: inline-flex; align-items: center; font-size: .64rem; font-weight: 700; color: #334155; background: #e2e8f0; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }
.pl-ccard-title { margin: 0; font-size: 1.05rem; font-weight: 800; color: #0f172a; line-height: 1.25; }
.pl-ccard-price-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.85); border: 1px solid #fed7aa; height: 42px; box-sizing: border-box; }
.pl-ccard-pcol { display: flex; flex-direction: column; justify-content: center; line-height: 1.15; }
.pl-ccard-pcol.right { align-items: flex-end; margin-left: auto; }
.pl-ccard-plabel { font-size: .58rem; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; color: #94a3b8; }
.pl-ccard-plabel.net { color: #ea580c; }
.pl-ccard-pdiv { width: 1px; height: 22px; background: #fed7aa; flex-shrink: 0; }
.pl-ccard-price { font-size: 1.12rem; font-weight: 800; color: #ea580c; letter-spacing: -.2px; line-height: 1.1; white-space: nowrap; }
.pl-ccard-mrp { font-size: .8rem; color: #94a3b8; text-decoration: line-through; font-weight: 600; white-space: nowrap; }
.pl-ccard-save-row { display: flex; align-items: center; }
.pl-ccard-save { font-size: .66rem; font-weight: 700; color: #15803d; background: #dcfce7; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
.pl-ccard-btns { display: flex; align-items: center; gap: 8px; margin-top: 2px; }
.pl-ccard-view { min-width: 82px; height: 34px; padding: 0 12px; border-radius: 10px; border: 1.5px solid #fdba74; background: #fff; color: #c2410c; font-weight: 700; font-size: .76rem; cursor: pointer; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; white-space: nowrap; transition: all .2s ease; }
.pl-ccard-view:hover { background: #fff7ed; border-color: #ea580c; }
.pl-ccard-add { flex: 1; min-width: 0; height: 34px; border-radius: 10px !important; }
.pl-ccard-btns .pl-stepper { flex: 1; height: 34px; border-radius: 10px; }
@media (max-width: 440px) {
    .pl-ccard { flex-direction: column; gap: 10px; }
    .pl-ccard-visual { flex: none; width: 100%; box-sizing: border-box; padding: 12px; }
    .pl-ccard-price { font-size: 1.25rem; }
}
.pl-combo-thumbs { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 100%; }
.pl-combo-thumb { width: 46px; height: 46px; flex: 0 0 auto; border-radius: 10px; background: #fff; border: 1px solid #eceff5; box-shadow: 0 2px 6px rgba(15, 23, 42, .08); display: flex; align-items: center; justify-content: center; overflow: hidden; }
.pl-combo-thumb img { width: 100%; height: 100%; object-fit: contain; border-radius: 0; }
.pl-combo-items { display: inline-flex; align-items: center; justify-content: center; height: 22px; max-width: 48%; box-sizing: border-box; font-size: .62rem; font-weight: 800; color: #fff; padding: 0 7px; border-radius: 999px; background: #1e293b; margin-left: auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex-shrink: 1; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; }
.pl-combo-view { display: inline-flex; align-items: center; justify-content: center; height: 22px; max-width: 52%; box-sizing: border-box; font-size: .62rem; font-weight: 800; letter-spacing: .1px; color: #fff; padding: 0 8px; border: none; border-radius: 999px; cursor: pointer; font-family: 'Poppins', 'Noto Sans Tamil', sans-serif; background: linear-gradient(135deg, #f43f5e 0%, #dc2626 100%); box-shadow: 0 4px 8px rgba(220, 38, 38, .26); transition: transform .15s ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex-shrink: 1; }
.pl-combo-view:hover { transform: translateY(-1px); }
.pl-combo-view:active { transform: scale(.96); }
.pl-modal-back { position: fixed; inset: 0; z-index: 2000; background: rgba(15, 23, 42, .55); display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; animation: plPop .18s ease; }
.pl-modal { width: 100%; max-width: 760px; max-height: 85vh; display: flex; flex-direction: column; background: #fff4e5; border-radius: 20px; box-shadow: 0 24px 60px rgba(15, 23, 42, .35); overflow: hidden; font-family: 'Poppins', sans-serif; }
.pl-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 20px; border-bottom: 1px solid rgba(15, 23, 42, .06); }
.pl-modal-head h3 { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 1.15rem; font-weight: 800; color: #1e293b; }
.pl-modal-head h3 small { font-size: .75rem; font-weight: 700; color: #475569; background: #fff; padding: 4px 10px; border-radius: 999px; }
.pl-modal-x { width: 34px; height: 34px; border-radius: 50%; border: none; background: #fff; color: #475569; font-size: 1.3rem; line-height: 1; cursor: pointer; box-shadow: 0 2px 6px rgba(15, 23, 42, .1); }
.pl-modal-x:hover { background: #fee2e2; color: #b91c1c; }
.pl-modal-body { padding: 16px 20px 20px; overflow-y: auto; }
.pl-modal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.pl-mcard:hover { transform: none; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05); border-color: #eceff5; }
.pl-mcard .pl-media { height: 110px; padding: 12px; }
.pl-mcard .pl-body { padding: 8px 12px 12px; }
.pl-mcard .pl-name { font-size: .88rem; }
.pl-mqty { margin-top: auto; font-size: .8rem; font-weight: 600; color: #64748b; }
.pl-mqty b { color: #c2410c; font-size: .95rem; }
@media (max-width: 520px) {
    .pl-modal-back { padding: 10px; }
    .pl-modal { border-radius: 16px; max-height: 88vh; }
    .pl-modal-head { padding: 12px 14px; }
    .pl-modal-head h3 { font-size: 1rem; }
    .pl-modal-body { padding: 12px 12px 16px; }
    .pl-modal-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .pl-mcard .pl-media { height: 90px; }
    .pl-combo-view { height: 22px; font-size: .6rem; padding: 0 9px; }
}
@media (max-width: 520px) {
    .pl-combo-thumb { width: 34px; height: 34px; border-radius: 8px; }
    .pl-combo-thumbs { gap: 4px; }
    .pl-combo-items { height: 22px; font-size: .6rem; padding: 0 8px; }
    .pl-combo-sub { font-size: .62rem; }
}
`;


export default function ProductList({ products, onEdit, onCartDrawerChange, drawerTop = 76, customerData, orderItems, readOnly = false }: ProductListProps) {
    const { isAdmin } = useAuth();
    const { isTamil, t, translateCategory } = useLanguage();
    const location = useLocation();
    const [cart, setCart] = useState<Record<string, number>>({});
    // Local state to track active/inactive status for each product (defaults to true)
    const [productStatus, setProductStatus] = useState<Record<string, boolean>>({});

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [activeCat, setActiveCat] = useState<string | null>(null);
    const isProductDetailsPage = location.pathname.toLowerCase().includes('productdetails');

    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const hasSearched = useRef(false);

    const layoutRef = useRef<HTMLDivElement>(null);

    const getKey = (p: ProductPayload) => String(p.id ?? p.product_name);

    // Combo Offers (same data as allOffers in OfferBuilder)
    const [combos, setCombos] = useState<ComboCard[]>([]);
    useEffect(() => {
        let alive = true;
        (async () => {
            try {
                const data: any = await fetchOffers();
                const list: any[] = Array.isArray(data) ? data : data?.data || [];
                const cards = await Promise.all(
                    list.map(async (o) => {
                        let rows = findOfferRows(o);
                        if (!rows.length) {
                            try {
                                const r: any = await fetchOfferProducts(o.offer_id);
                                rows = Array.isArray(r) ? r : r?.data || [];
                            } catch (e) {
                                console.error("Failed to fetch offer products", e);
                            }
                        }
                        return toComboCard(o, rows);
                    })
                );
                if (alive) setCombos(cards.filter((c) => c.net > 0));
            } catch (error) {
                console.error("Failed to fetch combo offers", error);
            }
        })();
        return () => { alive = false; };
    }, []);
    const showCombos = !isProductDetailsPage && combos.length > 0;
    const [viewCombo, setViewCombo] = useState<ComboCard | null>(null);
    useEffect(() => {
        if (!viewCombo) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setViewCombo(null); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [viewCombo]);

    // Initialize all products as active by default
    useEffect(() => {
        if (products && products.length > 0) {
            const initialStatus: Record<string, boolean> = {};
            products.forEach(p => {
                const key = getKey(p);
                // Only set if not already set, to preserve user toggles
                if (productStatus[key] === undefined) {
                    initialStatus[key] = true;
                }
            });
            if (Object.keys(initialStatus).length > 0) {
                setProductStatus(prev => ({ ...prev, ...initialStatus }));
            }
        }
    }, [products]);

    // When navigated from Customer Grid with customer's previously selected products, restore complete cart:
    useEffect(() => {
        if (!isProductDetailsPage) {
            const rawItems: any[] = (orderItems && orderItems.length > 0) ? orderItems : ((location.state as any)?.orderItems || []);
            if (rawItems && Array.isArray(rawItems) && rawItems.length > 0) {
                const newCart: Record<string, number> = {};
                rawItems.forEach((item) => {
                    const pid = item.product_id || item.id;
                    const isCombo = item.product_type === 'Combo Offer' || Boolean(item.isCombo);

                    let key = "";
                    if (isCombo) {
                        const matchedCombo = combos.find(c =>
                            (pid && String(c.product.id).includes(String(pid))) ||
                            (item.product_name && c.product.product_name && c.product.product_name.toLowerCase() === item.product_name.toLowerCase())
                        );
                        key = matchedCombo ? matchedCombo.key : `combo-${pid || item.product_name}`;
                    } else {
                        const matched = (products || []).find(p =>
                            (pid && String(p.id) === String(pid)) ||
                            (item.product_name && p.product_name && p.product_name.trim().toLowerCase() === item.product_name.trim().toLowerCase())
                        );
                        key = matched ? getKey(matched) : String(pid || item.product_name);
                    }

                    const qty = parseInt(String(item.quantity)) || 1;
                    newCart[key] = (newCart[key] || 0) + qty;
                });

                if (Object.keys(newCart).length > 0) {
                    setCart(newCart);
                    setDrawerOpen(true);
                }
            } else if ((location.state as any)?.editProductId) {
                const targetKey = String((location.state as any).editProductId);
                const targetQty = Number((location.state as any).editQuantity) || 1;
                setCart((prev) => ({ ...prev, [targetKey]: targetQty }));
                setDrawerOpen(true);
            }
        }
    }, [orderItems, location.state, isProductDetailsPage, products, combos]);

    const toggleStatus = (key: string, isActive: boolean) => {
        setProductStatus(prev => ({ ...prev, [key]: isActive }));
        // Note: You can add API call here to update backend status if needed
        // e.g., await updateProductStatus(key, isActive);
    };

    // API Call to update Flag (Solid In / Solid Out)
    const handleStatusUpdate = async (product: any, newFlagStatus: boolean) => {
        try {
            const response = await fetch('http://127.0.0.1:8000/products/', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id: product.id,
                    flag: newFlagStatus
                })
            });

            if (response.ok) {
                // UI-ai udane update panna local object-ai mathi refresh pandrom
                product.flag = newFlagStatus;
                setRefreshTrigger(prev => !prev);
                showSuccessToast("Record updated successfully.");
            } else {
                showErrorToast("Failed to update status in database.");
            }
        } catch (error) {
            console.error("Failed to update status", error);
            showErrorToast("Network error. Could not update status.");
        }
    };

    const addToCart = (key: string) => {
        setCart((prev) => ({ ...prev, [key]: 1 }));
        if (!isProductDetailsPage) {
            setDrawerOpen(true);
        }
    };

    const increase = (key: string) =>
        setCart((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));

    const decrease = (key: string) =>
        setCart((prev) => {
            const next = { ...prev };
            const current = next[key] || 0;
            if (current <= 1) {
                delete next[key];
            } else {
                next[key] = current - 1;
            }
            return next;
        });

    const removeFromCart = (key: string) =>
        setCart((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
        });

    useEffect(() => {
        onCartDrawerChange && onCartDrawerChange(false);
    }, [drawerOpen]);

    useEffect(() => {
        return () => { onCartDrawerChange && onCartDrawerChange(false); };
    }, []);

    const cartItems = useMemo(() => {
        const byKey = new Map<string, ProductPayload>();
        (products || []).forEach((p) => byKey.set(getKey(p), p));
        combos.forEach((c) => byKey.set(c.key, c.product));

        // Also register any items from orderItems in case an item key doesn't strictly match:
        const rawItems: any[] = (orderItems && orderItems.length > 0) ? orderItems : ((location.state as any)?.orderItems || []);
        rawItems.forEach((item) => {
            const pid = item.product_id || item.id;
            const key = String(pid ?? item.product_name);
            if (!byKey.has(key)) {
                byKey.set(key, {
                    id: pid,
                    product_name: item.product_name,
                    product_type: item.product_type || "General",
                    mrp_price: Number(item.mrp_price) || 0,
                    net_amount: Number(item.net_amount) || 0,
                    offers: Number(item.offers) || 0,
                    stock_date: new Date().toISOString().split("T")[0],
                    flag: true,
                });
            }
        });

        return Object.keys(cart)
            .map((key) => ({ key, product: byKey.get(key), qty: cart[key] }))
            .filter((i): i is { key: string; product: ProductPayload; qty: number } => !!i.product && i.qty > 0);
    }, [cart, products, combos, orderItems, location.state]);

    useEffect(() => {
        // Don't auto-close the drawer while order items are still being matched
        // (products may still be loading when navigating from CustomerDetails)
        const pendingRestore = (orderItems && orderItems.length > 0) || ((location.state as any)?.orderItems?.length > 0);
        if (cartItems.length === 0 && drawerOpen && !pendingRestore) {
            setDrawerOpen(false);
        }
    }, [cartItems.length, drawerOpen, orderItems, location.state]);


    useEffect(() => {
        const q = searchQuery.toLowerCase().trim();

        if (!q) {
            setHighlightedId(null);
            if (hasSearched.current) {
                const firstSection = document.querySelector('.pl-section');
                if (firstSection) {
                    const headerOffset = 260;
                    const elementPosition = firstSection.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.scrollY - headerOffset;
                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                }
                hasSearched.current = false;
            }
            return;
        }

        hasSearched.current = true;

        const match = products.find(p =>
            p.product_name.toLowerCase().includes(q) ||
            (p.product_type || '').toLowerCase().includes(q)
        );

        if (match) {
            const key = getKey(match);
            setHighlightedId(key);

            const categoryId = match.product_type ? `cat-${match.product_type}` : `cat-Others`;
            const sectionEl = document.getElementById(categoryId);
            const stickyHeader = document.querySelector('.pl-sticky-header');

            if (sectionEl && stickyHeader) {
                const headerRect = stickyHeader.getBoundingClientRect();
                const totalHeaderHeight = headerRect.bottom;

                const sectionPosition = sectionEl.getBoundingClientRect().top;
                const offsetPosition = sectionPosition + window.scrollY - totalHeaderHeight;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        } else {
            setHighlightedId(null);
        }
    }, [searchQuery, products]);



    const [refreshTrigger, setRefreshTrigger] = useState(false);

    // Home page-ku flag true irukka products mattum, admin page-ku ellam varum
    const activeProducts = useMemo(() => {
        if (isProductDetailsPage) return products;
        return (products || []).filter((p: any) => p.flag === true || p.flag === 1 || p.flag === 'true');
    }, [products, isProductDetailsPage, refreshTrigger]);

    const sections = useMemo(() => {
        const map = new Map<string, ProductPayload[]>();
        (activeProducts || []).forEach((p) => {
            const type = p.product_type || "Others";
            if (!map.has(type)) map.set(type, []);
            map.get(type)!.push(p);
        });
        const rank = (t: string) => {
            const i = TYPE_ORDER.indexOf(t);
            return i === -1 ? TYPE_ORDER.length : i;
        };
        return Array.from(map.entries()).sort((a, b) => rank(a[0]) - rank(b[0]));
    }, [activeProducts]);

    if (!products || products.length === 0) {
        return (
            <>
                <style>{css}</style>
                <div className="pl-empty">
                    <div className="pl-empty-ico">
                        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                        </svg>
                    </div>
                    <h2 style={{ margin: "0 0 8px 0", color: "#1e293b", fontSize: "1.25rem" }}>Product List</h2>
                    <p style={{ color: "#64748b", margin: 0 }}>No products found. Click 'Add Product' to create one.</p>
                </div>
            </>
        );
    }

    return (
        <>
            <style>{css}</style>
            <div ref={layoutRef} className={`pl-layout ${drawerOpen && !isProductDetailsPage && !readOnly ? 'drawer-open' : ''} ${readOnly ? 'pl-readonly' : ''}`}>
                <div className="pl-wrap">
                    <div className={`pl-sticky-header ${isProductDetailsPage ? 'static-mode' : ''}`}>
                        {!isProductDetailsPage && (
                            <ProductSearch searchQuery={searchQuery} onSearch={setSearchQuery} />
                        )}
                        <CategoryNav
                            categories={[...(showCombos ? [{ id: COMBO_TYPE, name: COMBO_TYPE, tamil: TYPE_TAMIL[COMBO_TYPE], emoji: TYPE_EMOJI[COMBO_TYPE] }] : []), ...sections.map(([type]) => ({
                                id: type,
                                name: type,
                                tamil: TYPE_TAMIL[type],
                                emoji: TYPE_EMOJI[type],
                            }))]}
                            activeId={activeCat}
                            onSelect={(id) => {
                                setActiveCat(id);
                                const el = document.getElementById(`cat-${id}`);
                                if (el) {
                                    const stickyHeader = document.querySelector('.pl-sticky-header');
                                    const totalHeaderHeight = stickyHeader ? stickyHeader.getBoundingClientRect().bottom : 140;
                                    const elementPosition = el.getBoundingClientRect().top;
                                    const offsetPosition = elementPosition + window.pageYOffset - totalHeaderHeight - 2;
                                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                                }
                            }}
                        />
                    </div>
                    {showCombos && (() => {
                        const tint = TYPE_TINTS[COMBO_TYPE];
                        const maxPct = combos.reduce((m, c) => (c.pct > m ? c.pct : m), 0);
                        return (
                            <section id={`cat-${COMBO_TYPE}`} className="pl-section pl-combo-section">
                                <div className="pl-sec-head">
                                    <h2 className="pl-sec-title">
                                        <span className="pl-sec-bar" style={{ backgroundColor: tint.accent }} />
                                        {translateCategory(COMBO_TYPE)}
                                    </h2>
                                    <div className="pl-sec-right">
                                        {maxPct > 0 && (
                                            <span className="pl-sec-pill">
                                                {isTamil ? `${maxPct}% வரை தள்ளுபடி` : `Up to ${maxPct}% off`}
                                            </span>
                                        )}
                                        <span className="pl-sec-count">{combos.length}</span>
                                    </div>
                                </div>

                                <div className="pl-gridbox">
                                    <div className="pl-combo-grid">
                                        {combos.map((c, index) => {
                                            const qty = cart[c.key] || 0;
                                            return (
                                                <div
                                                    id={`prod-${c.key}`}
                                                    key={c.key}
                                                    className={`pl-ccard ${qty > 0 ? "in-cart" : ""}`}
                                                    style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                                                >
                                                    {/* Left Stacked Visual Showcase */}
                                                    <div className="pl-ccard-visual">
                                                        {c.images.length > 0 ? (
                                                            <div className="pl-combo-stack">
                                                                {c.images.slice(0, 3).map((img, i) => (
                                                                    <div className={`pl-combo-simg i-${i}`} key={i}>
                                                                        <img src={img} alt={`Combo ${c.target} product ${i + 1}`} />
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <span style={{ fontSize: "2.4rem" }}>🎁</span>
                                                        )}
                                                        <span className="pl-ccard-count">
                                                            {c.totalProducts} {t("items")}
                                                        </span>
                                                    </div>

                                                    {/* Right Details & Actions */}
                                                    <div className="pl-ccard-body">
                                                        <div className="pl-ccard-badges">
                                                            <span className="pl-ccard-tag">🎁 {t("comboPrefix")}</span>
                                                            {c.pct > 0 && (
                                                                <span className="pl-ccard-off">{c.pct}% {isTamil ? "சலுகை" : "OFF"}</span>
                                                            )}
                                                        </div>

                                                        <h3 className="pl-ccard-title" title={`Combo Offer ₹${c.target}`}>
                                                            {isTamil ? "காம்போ பேக்" : "Combo Pack"}
                                                        </h3>

                                                        <div className="pl-ccard-price-row">
                                                            <span className="pl-ccard-plabel net">NET</span>
                                                            <span className="pl-ccard-price">₹{c.target.toLocaleString("en-IN")}</span>
                                                        </div>

                                                        <div className="pl-ccard-btns">
                                                            <button
                                                                type="button"
                                                                className="pl-ccard-view"
                                                                onClick={() => setViewCombo(c)}
                                                            >
                                                                {t("viewOffer")}
                                                            </button>

                                                            {!readOnly && (
                                                                qty === 0 ? (
                                                                    <button className="pl-add pl-ccard-add" onClick={() => addToCart(c.key)}>
                                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                            <circle cx="9" cy="21" r="1"></circle>
                                                                            <circle cx="20" cy="21" r="1"></circle>
                                                                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                                                                        </svg>
                                                                        {t("addToCart")}
                                                                    </button>
                                                                ) : (
                                                                    <div className="pl-stepper">
                                                                        <button className="pl-step-btn" onClick={() => decrease(c.key)} aria-label="Decrease quantity">
                                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                                                                                <line x1="5" y1="12" x2="19" y2="12" />
                                                                            </svg>
                                                                        </button>
                                                                        <span className="pl-qty">{qty}</span>
                                                                        <button className="pl-step-btn" onClick={() => increase(c.key)} aria-label="Increase quantity">
                                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                                                                                <line x1="12" y1="5" x2="12" y2="19" />
                                                                                <line x1="5" y1="12" x2="19" y2="12" />
                                                                            </svg>
                                                                        </button>
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </section>
                        );
                    })()}
                    {sections.map(([type, items]) => {
                        const tint = TYPE_TINTS[type] || FALLBACK_TINT;
                        const maxOffer = items.reduce((m, p) => {
                            const o = Number(p.offers);
                            return !isNaN(o) && o > m ? o : m;
                        }, 0);

                        return (
                            <section key={type} id={`cat-${type}`} className="pl-section" style={{ backgroundColor: tint.bg }}>
                                <div className="pl-sec-head">
                                    <h2 className="pl-sec-title">
                                        <span className="pl-sec-bar" style={{ backgroundColor: tint.accent }} />
                                        {translateCategory(type)}
                                    </h2>
                                    <div className="pl-sec-right">
                                        {maxOffer > 0 && (
                                            <span className="pl-sec-pill">
                                                {isTamil ? `${maxOffer}% வரை தள்ளுபடி` : `Up to ${maxOffer}% off`}
                                            </span>
                                        )}
                                        <span className="pl-sec-count">{items.length}</span>
                                    </div>
                                </div>

                                <div className="pl-gridbox">
                                    <div className="pl-grid">
                                        {items.map((product, index) => {
                                            const cartKey = getKey(product);
                                            const qty = cart[cartKey] || 0;
                                            const offerValue = Number(product.offers);
                                            const hasOffer = !isNaN(offerValue) && offerValue > 0;
                                            const pData = product as any;
                                            const isActive = pData.flag === true || pData.flag === 1 || pData.flag === 'true' || pData.flag === undefined; return (
                                                <div
                                                    id={`prod-${cartKey}`}
                                                    key={product.id ?? cartKey}
                                                    className={`pl-card ${qty > 0 ? "in-cart" : ""} ${highlightedId === cartKey ? "highlight" : ""}`}
                                                    style={{
                                                        animationDelay: `${Math.min(index, 8) * 50}ms`,
                                                        opacity: isActive || !isProductDetailsPage ? 1 : 0.65 // Dim inactive cards
                                                    }}
                                                >
                                                    <div className="pl-media">
                                                        <div className="pl-top">
                                                            {hasOffer ? (
                                                                <span className="pl-offer">
                                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                                                                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                                                        <line x1="7" y1="7" x2="7.01" y2="7" />
                                                                    </svg>
                                                                    {offerValue}% {t("off")}
                                                                </span>
                                                            ) : <span />}
                                                            {onEdit && isProductDetailsPage && (
                                                                <button
                                                                    className="pl-edit"
                                                                    onClick={() => onEdit(product)}
                                                                    title="Edit product"
                                                                    aria-label="Edit product"
                                                                >
                                                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                                        <path d="M12 20h9" />
                                                                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                                                    </svg>
                                                                </button>
                                                            )}
                                                        </div>

                                                        {product.product_image ? (
                                                            <img src={product.product_image} alt={product.product_name} style={{ filter: isActive || !isProductDetailsPage ? 'none' : 'grayscale(100%)' }} />
                                                        ) : (
                                                            <div className="pl-noimg">
                                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                                                    <rect x="3" y="3" width="18" height="18" rx="2" />
                                                                    <circle cx="8.5" cy="8.5" r="1.5" />
                                                                    <polyline points="21 15 16 10 5 21" />
                                                                </svg>
                                                                {t("noImage")}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="pl-body">
                                                        <h3 className="pl-name" title={product.product_name}>{product.product_name}</h3>

                                                        <div className="pl-price">
                                                            {hasOffer && (
                                                                <>
                                                                    <div className="pl-pcol left">
                                                                        <span className="pl-plabel">MRP</span>
                                                                        <span className="pl-mrp">₹{Number(product.mrp_price).toLocaleString("en-IN")}</span>
                                                                    </div>
                                                                    <span className="pl-pdiv" />
                                                                </>
                                                            )}
                                                            <div className="pl-pcol right">
                                                                <span className="pl-plabel net">NET</span>
                                                                <span className="pl-net">₹{Number(product.net_amount).toLocaleString("en-IN")}</span>
                                                            </div>
                                                        </div>

                                                        <div className="pl-actions">
                                                            {isProductDetailsPage ? (
                                                                // Toggle Mode for Product Details Page
                                                                <>
                                                                    <button
                                                                        className={`pl-toggle-btn ${isActive ? 'pl-toggle-active' : 'pl-toggle-idle'}`}
                                                                        disabled={isActive}
                                                                        style={{ opacity: isActive ? 0.6 : 1, cursor: isActive ? 'not-allowed' : 'pointer' }}
                                                                        onClick={() => handleStatusUpdate(product, true)}
                                                                    >
                                                                        {t("solidIn")}
                                                                    </button>
                                                                    <button
                                                                        className={`pl-toggle-btn ${!isActive ? 'pl-toggle-inactive' : 'pl-toggle-idle'}`}
                                                                        disabled={!isActive}
                                                                        style={{ opacity: !isActive ? 0.6 : 1, cursor: !isActive ? 'not-allowed' : 'pointer' }}
                                                                        onClick={() => handleStatusUpdate(product, false)}
                                                                    >
                                                                        {t("solidOut")}
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                // Standard Cart Mode for other pages
                                                                <>
                                                                    {qty === 0 ? (
                                                                        <button className="pl-add" onClick={() => addToCart(cartKey)}>
                                                                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                                <circle cx="9" cy="21" r="1"></circle>
                                                                                <circle cx="20" cy="21" r="1"></circle>
                                                                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                                                                            </svg>
                                                                            {t("addToCart")}
                                                                        </button>
                                                                    ) : (
                                                                        <div className="pl-stepper">
                                                                            <button className="pl-step-btn" onClick={() => decrease(cartKey)} aria-label="Decrease quantity">
                                                                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                                                                                    <line x1="5" y1="12" x2="19" y2="12" />
                                                                                </svg>
                                                                            </button>
                                                                            <span className="pl-qty">{qty}</span>
                                                                            <button className="pl-step-btn" onClick={() => increase(cartKey)} aria-label="Increase quantity">
                                                                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                                                                                    <line x1="12" y1="5" x2="12" y2="19" />
                                                                                    <line x1="5" y1="12" x2="19" y2="12" />
                                                                                </svg>
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </section>
                        );
                    })}
                </div>
                {!isProductDetailsPage && (
                    <aside className={`dr-sidebar ${drawerOpen ? 'open' : ''}`}>
                        <CartDrawer
                            cartItems={cartItems}
                            drawerOpen={drawerOpen}
                            setDrawerOpen={setDrawerOpen}
                            drawerTop={drawerTop}
                            increase={increase}
                            decrease={decrease}
                            removeFromCart={removeFromCart}
                            clearCart={() => setCart({})}
                            customerData={customerData}
                        />
                    </aside>
                )}
            </div>

            {viewCombo && (
                <div className="pl-modal-back" onClick={() => setViewCombo(null)}>
                    <div className="pl-modal" role="dialog" aria-modal="true" aria-label={`Combo ₹${viewCombo.target}`} onClick={(e) => e.stopPropagation()}>
                        <div className="pl-modal-head">
                            <h3>Combo ₹{viewCombo.target} <small>{viewCombo.items.length} products</small></h3>
                            <button className="pl-modal-x" onClick={() => setViewCombo(null)} aria-label="Close">×</button>
                        </div>
                        <div className="pl-modal-body">
                            <div className="pl-modal-grid">
                                {viewCombo.items.map((it, i) => (
                                    <div className="pl-card pl-mcard" key={`${it.name}-${i}`}>
                                        <div className="pl-media">
                                            {it.image ? (
                                                <img src={it.image} alt={it.name} />
                                            ) : (
                                                <div className="pl-noimg">
                                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                                        <rect x="3" y="3" width="18" height="18" rx="2" />
                                                        <circle cx="8.5" cy="8.5" r="1.5" />
                                                        <polyline points="21 15 16 10 5 21" />
                                                    </svg>
                                                    No Image
                                                </div>
                                            )}
                                        </div>
                                        <div className="pl-body">
                                            <h3 className="pl-name" title={it.name}>{it.name}</h3>
                                            <div className="pl-mqty">Qty: <b>{it.qty}</b></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {!readOnly && !isProductDetailsPage && !drawerOpen && cartItems.length > 0 && (
                <button
                    className="pl-cart-fab"
                    onClick={() => setDrawerOpen(true)}
                    aria-label="Open cart"
                    style={{
                        position: 'fixed', right: '20px', bottom: '20px', zIndex: 1000,
                        width: '56px', height: '56px', borderRadius: '50%', border: 'none', cursor: 'pointer',
                        color: '#fff', background: 'linear-gradient(135deg, #ffa726 0%, #ea580c 100%)',
                        boxShadow: '0 10px 22px rgba(234, 88, 12, .4)', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', transition: 'transform .2s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>

                    <b style={{
                        position: 'absolute', top: '-4px', right: '-4px', minWidth: '22px', height: '22px',
                        padding: '0 5px', boxSizing: 'border-box', borderRadius: '999px', background: '#1e293b',
                        color: '#fff', fontSize: '.72rem', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', border: '2px solid #fff'
                    }}>
                        {Object.values(cart).reduce((sum, qty) => sum + qty, 0)}
                    </b>
                </button>
            )}
        </>
    );
}