import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
    type ProductPayload,
    type OfferProductPayload,
    type OfferProductsPayload,
    type OfferSinglePayload,
    fetchOffers,
    fetchOfferProducts,
    saveOfferInTwoSteps,
    deleteOffer,
    getOfferErrorMessage,
} from "../services/offersApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";

/* ------------------------------------------------------------------ */
/*  Offer Builder (admin only) – config                                */
/* ------------------------------------------------------------------ */
// Admin saves 5000  ->  system accepts a net total from 4800 to 5200 (±4%)
const TOLERANCE = 0.04;
const MAX_QTY = 10;
const QUICK_AMOUNTS = [2999, 3999, 4999, 7999, 9999];

/* ---- Field readers (auto-detect). If something is still wrong, the red
        note on screen lists your product keys - send them to me. ---- */
const asAny = (p: ProductPayload) => p as any;

const toNum = (v: any): number => {
    if (typeof v === "number") return isFinite(v) ? v : 0;
    if (typeof v === "string") {
        const n = parseFloat(v.replace(/[^0-9.]/g, ""));
        return isNaN(n) ? 0 : n;
    }
    return 0;
};
const textOf = (v: any): string | undefined => {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (v && typeof v === "object" && !Array.isArray(v)) return textOf(v.name ?? v.title ?? v.label);
    return undefined;
};

// NET price = the price the customer really pays (after discount)
const NET_KEYS = [
    "net_amount", "netAmount", "netPrice", "netRate", "finalPrice", "sellingPrice",
    "salePrice", "offerPrice", "discountPrice",
];
const netFrom = (o: any): number => {
    if (!o || typeof o !== "object") return 0;
    for (const k of NET_KEYS) {
        const n = toNum(o[k]);
        if (n > 0) return n;
    }
    // Only base prices present: use the lowest one; if just one, apply the discount %
    const cands: number[] = [];
    for (const k of Object.keys(o)) {
        if (/discount|percent|offer/i.test(k)) continue;
        if (/price|mrp|^amount$|^rate$/i.test(k)) {
            const n = toNum(o[k]);
            if (n > 0) cands.push(n);
        }
    }
    if (!cands.length) return 0;
    if (cands.length > 1) return Math.min(...cands);
    let d = 0;
    for (const k of Object.keys(o)) {
        if (/discount|offer/i.test(k) && !/price|amount/i.test(k)) {
            const n = toNum(o[k]);
            if (n > 0 && n < 100) {
                d = n;
                break;
            }
        }
    }
    return d > 0 ? Math.round(cands[0] * (1 - d / 100) * 100) / 100 : cands[0];
};
const getPrice = (p: ProductPayload): number => {
    const o = asAny(p);
    const direct = netFrom(o);
    if (direct > 0) return direct;
    for (const k of Object.keys(o)) {
        if (Array.isArray(o[k]) && o[k][0] && typeof o[k][0] === "object") {
            const n = netFrom(o[k][0]);
            if (n > 0) return n;
        }
    }
    return 0;
};

const getId = (p: ProductPayload): string =>
    String(asAny(p).id ?? asAny(p)._id ?? asAny(p).productId ?? asAny(p).name);

const getName = (p: ProductPayload): string => {
    const o = asAny(p);
    const direct = textOf(o.name) ?? textOf(o.productName) ?? textOf(o.title);
    if (direct) return direct;
    for (const k of Object.keys(o)) {
        if (/name|title/i.test(k) && textOf(o[k])) return textOf(o[k])!;
    }
    return "Unnamed";
};

const getCategory = (p: ProductPayload): string => {
    const o = asAny(p);
    for (const k of ["category", "categoryName", "productType", "productCategory", "type", "typeName"]) {
        const t = textOf(o[k]);
        if (t) return t;
    }
    for (const k of Object.keys(o)) {
        if (/categ|type/i.test(k)) {
            const t = textOf(o[k]);
            if (t) return t;
        }
    }
    return "Other";
};

const getImage = (p: ProductPayload): string | undefined => {
    const o = asAny(p);
    const pick = (v: any): string | undefined => {
        if (typeof v === "string" && v) return v;
        if (Array.isArray(v) && v.length) return pick(v[0]);
        if (v && typeof v === "object") return pick(v.url ?? v.src ?? v.path);
        return undefined;
    };
    const direct = pick(o.image) ?? pick(o.imageUrl) ?? pick(o.images) ?? pick(o.photo);
    if (direct) return direct;
    for (const k of Object.keys(o)) {
        if (/image|img|photo|picture/i.test(k)) {
            const v = pick(o[k]);
            if (v) return v;
        }
    }
    return undefined;
};

type ComboItem = { product: ProductPayload; qty: number };
type ActiveOffer = { target: number; items: ComboItem[] };

const inr = (n: number) =>
    "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inr0 = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

function mulberry32(a: number) {
    return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/* ------------------------------------------------------------------ */
/*  Analyzer: takes products one by one from every product type, on     */
/*  NET price, until the total is inside [target - 4%, target + 4%]     */
/* ------------------------------------------------------------------ */
function buildCombo(products: ProductPayload[], target: number, seed: number): ComboItem[] {
    const lower = target * (1 - TOLERANCE);
    const upper = target * (1 + TOLERANCE);
    const rand = mulberry32(seed + 1);

    function shuffle<T>(arr: T[]): T[] {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    const valid = products.filter((p) => getPrice(p) > 0);
    const grouped = new Map<string, ProductPayload[]>();
    valid.forEach((p) => {
        const c = getCategory(p);
        grouped.set(c, [...(grouped.get(c) || []), p]);
    });
    const cats = shuffle(Array.from(grouped.keys()));
    const groups: Record<string, ProductPayload[]> = {};
    cats.forEach((c) => (groups[c] = shuffle(grouped.get(c)!)));

    const qty = new Map<string, number>();
    const byId = new Map<string, ProductPayload>();
    const pointer: Record<string, number> = {};
    let total = 0;
    let ci = 0;

    const add = (p: ProductPayload) => {
        const id = getId(p);
        qty.set(id, (qty.get(id) || 0) + 1);
        byId.set(id, p);
        total += getPrice(p);
    };

    for (let guard = 0; guard < 1000 && total < lower; guard++) {
        // 1) one product that finishes the total inside the window (closest to target)
        let finisher: ProductPayload | null = null;
        let best = Infinity;
        for (const p of valid) {
            const t = total + getPrice(p);
            if (t >= lower && t <= upper && (qty.get(getId(p)) || 0) < MAX_QTY) {
                const d = Math.abs(t - target);
                if (d < best) {
                    best = d;
                    finisher = p;
                }
            }
        }
        if (finisher) {
            add(finisher);
            break;
        }

        // 2) otherwise go round the product types, one product from each type
        const gap = lower - total;
        let picked = false;
        for (let k = 0; k < cats.length && !picked; k++) {
            const cat = cats[(ci + k) % cats.length];
            const list = groups[cat];
            const start = pointer[cat] || 0;
            for (let m = 0; m < list.length; m++) {
                const idx = (start + m) % list.length;
                const p = list[idx];
                if (getPrice(p) <= gap && (qty.get(getId(p)) || 0) < MAX_QTY) {
                    add(p);
                    pointer[cat] = idx + 1;
                    ci = (ci + k + 1) % cats.length;
                    picked = true;
                    break;
                }
            }
        }
        if (!picked) break;
    }

    return Array.from(byId.entries())
        .map(([id, product]) => ({ product, qty: qty.get(id) || 0 }))
        .sort((a, b) => getCategory(a.product).localeCompare(getCategory(b.product)));
}

/* ------------------------------------------------------------------ */
/*  Helpers: signature, print                                          */
/* ------------------------------------------------------------------ */
const sigOf = (items: ComboItem[]) =>
    items.map((i) => `${getId(i.product)}:${i.qty}`).sort().join("|");

const byCategory = (a: ComboItem, b: ComboItem) =>
    getCategory(a.product).localeCompare(getCategory(b.product));

const escHtml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Colours used to tell product-type cards apart
const TYPE_COLORS = ["#e11d48", "#ea580c", "#d97706", "#0d9488", "#2563eb", "#7c3aed", "#db2777"];
const typeColor = (name: string) => {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * (i + 1)) % 997;
    return TYPE_COLORS[h % TYPE_COLORS.length];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// Payload: products separated by product type, with full product details
function buildPayload(target: number, items: ComboItem[], total: number) {
    const grouped: Record<string, ComboItem[]> = {};
    items.forEach((i) => {
        const c = getCategory(i.product);
        (grouped[c] = grouped[c] || []).push(i);
    });

    const types = Object.entries(grouped).map(([type, list]) => {
        const products = list.map((i) => {
            const net = getPrice(i.product);
            return {
                productId: getId(i.product),
                name: getName(i.product),
                type,
                netPrice: round2(net),
                qty: i.qty,
                lineAmount: round2(net * i.qty),
                details: { ...(i.product as any) }, // full product data as received
            };
        });
        return {
            type,
            productCount: products.length,
            totalQty: products.reduce((s, p) => s + p.qty, 0),
            typeTotal: round2(products.reduce((s, p) => s + p.lineAmount, 0)),
            products,
        };
    });

    return {
        offerAmount: target,
        acceptedRange: { min: round2(target * (1 - TOLERANCE)), max: round2(target * (1 + TOLERANCE)) },
        netTotal: round2(total),
        totalProducts: items.length,
        totalItems: items.reduce((s, i) => s + i.qty, 0),
        totalTypes: types.length,
        savedAt: new Date().toISOString(),
        types,
    };
}

// Console output: clear, separated by product type
function logOfferPayload(target: number, items: ComboItem[], total: number) {
    const payload = buildPayload(target, items, total);

    console.group(`%cOFFER PAYLOAD · ${inr0(target)}`, "color:#ea580c;font-weight:bold;font-size:14px");
    console.log("Summary", {
        offerAmount: payload.offerAmount,
        acceptedRange: payload.acceptedRange,
        netTotal: payload.netTotal,
        totalTypes: payload.totalTypes,
        totalProducts: payload.totalProducts,
        totalItems: payload.totalItems,
        savedAt: payload.savedAt,
    });

    payload.types.forEach((t) => {
        console.group(`${t.type}  ·  ${t.productCount} products  ·  qty ${t.totalQty}  ·  ${inr(t.typeTotal)}`);
        console.table(
            t.products.map((p) => ({
                productId: p.productId,
                name: p.name,
                netPrice: p.netPrice,
                qty: p.qty,
                lineAmount: p.lineAmount,
            }))
        );
        t.products.forEach((p) => console.log(`${p.name} - full details`, p.details));
        console.groupEnd();
    });

    console.log("Full payload (object)", payload);
    try {
        console.log("Full payload (JSON)\n" + JSON.stringify(payload, null, 2));
    } catch {
        /* ignore circular data */
    }
    console.groupEnd();

    return payload;
}

// ---- Offer API mapping (backend: OfferAPIView) ----
const getMrp = (p: ProductPayload): number => {
    const o = asAny(p);
    return toNum(o.mrp_price ?? o.mrp ?? o.originalPrice) || getPrice(p);
};
const getOfferPercent = (p: ProductPayload): number => {
    const o = asAny(p);
    const given = toNum(o.offers ?? o.offer ?? o.discount);
    if (given > 0) return given;
    const mrp = getMrp(p);
    const net = getPrice(p);
    return mrp > net ? round2((1 - net / mrp) * 100) : 0;
};
// offer_id must be unique per save. The amount is the first number in it (read back on load).
const makeOfferId = (target: number) => `OFFER-${target}-${Date.now()}`;

// Two API bodies, sent in this order: 1) OfferProducts  2) OfferSingleData
// The backend adds mrp_price / net_price as sent, so each row carries LINE totals (unit x qty)
const buildOfferPayloads = (offerId: string, items: ComboItem[]) => {
    const products: OfferProductPayload[] = items.map((i) => ({
        offer_id: offerId,
        product_type: getCategory(i.product),
        product_name: getName(i.product),
        quantity: i.qty,
        mrp_price: round2(getMrp(i.product) * i.qty),
        offer_price: getOfferPercent(i.product),
        net_price: round2(getPrice(i.product) * i.qty),
        product_image: getImage(i.product) ?? "",
    }));
    const productsPayload: OfferProductsPayload = { offer_id: offerId, products };
    const singlePayload: OfferSinglePayload = {
        offer_id: offerId,
        total_products: products.length,
        total_quantity: products.reduce((s, p) => s + p.quantity, 0),
        total_mrp: round2(products.reduce((s, p) => s + p.mrp_price, 0)),
        total_netprice: round2(products.reduce((s, p) => s + p.net_price, 0)),
        banner_image: "",
    };
    return { productsPayload, singlePayload };
};

// the serializer's nested products key can have any name: find the array of products
const extractOfferProducts = (offer: any): OfferProductPayload[] => {
    for (const k of Object.keys(offer || {})) {
        const v = offer[k];
        if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && "product_name" in v[0]) return v;
    }
    return [];
};

// Logo: Vite finds finallogo.png anywhere inside /src automatically.
// Fallback: a finallogo.png placed in the /public folder (served as /finallogo.png).
// @ts-ignore - import.meta.glob is provided by Vite
const logoFiles = import.meta.glob("/src/**/{Logo,logo}.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const logoEntries = Object.entries(logoFiles);
const LOGO_SRC: string = (logoEntries.find(([k]) => k.endsWith("/finallogo.png")) ?? logoEntries[0])?.[1] || "/finallogo.png";

// Print: product image + name + quantity only
function printOffer(target: number, items: ComboItem[]) {
    const toAbs = (u?: string) => {
        if (!u) return "";
        try {
            return new URL(u, window.location.origin).href;
        } catch {
            return "";
        }
    };
    const logoUrl = toAbs(LOGO_SRC);
    const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const rows = items
        .map((i, idx) => {
            const nm = getName(i.product);
            const img = toAbs(getImage(i.product));
            const pic = img
                ? `<img class="pi" src="${escHtml(img)}" alt="" onerror="this.style.visibility='hidden'">`
                : `<span class="pi ph">${escHtml(nm.charAt(0).toUpperCase())}</span>`;
            return `<tr><td class="c">${idx + 1}</td><td><div class="p">${pic}<span class="pn">${escHtml(nm)}</span></div></td><td class="c q">${i.qty}</td></tr>`;
        })
        .join("");

    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Offer ${inr0(target)}</title>
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Arial, Helvetica, sans-serif; color: #1a1109; margin: 0; padding: 14mm; }
.head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 14px; border-bottom: 3px solid #ea580c; }
.logo { height: 64px; width: auto; max-width: 240px; object-fit: contain; }
.meta { text-align: right; }
.doc { font-size: 15px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #c2410c; }
.date { font-size: 13px; color: #6b5744; margin-top: 4px; }
.offer { display: flex; align-items: baseline; gap: 12px; margin: 22px 0 18px; padding: 14px 18px; background: #fff3e8; border-radius: 10px; }
.offer span { font-size: 15px; font-weight: 700; color: #7a4a22; }
.offer b { font-size: 34px; color: #c2410c; }
table { width: 100%; border-collapse: collapse; font-size: 15px; }
thead { display: table-header-group; }
th { background: #ea580c; color: #fff; text-align: left; padding: 10px 12px; font-size: 13px; letter-spacing: .03em; }
td { padding: 8px 12px; border-bottom: 1px solid #e8dccf; vertical-align: middle; }
tr { page-break-inside: avoid; }
tbody tr:nth-child(even) td { background: #fffaf5; }
.c { text-align: center; width: 70px; }
th.c { text-align: center; }
.p { display: flex; align-items: center; gap: 14px; }
.pi { width: 48px; height: 48px; object-fit: contain; border: 1px solid #eadfd3; border-radius: 8px; background: #faf6f1; flex: none; }
.ph { display: inline-flex; align-items: center; justify-content: center; font-weight: 800; color: #c2410c; font-size: 18px; }
.pn { font-weight: 700; }
.q { font-weight: 800; font-size: 17px; }
.foot { margin-top: 18px; display: flex; justify-content: flex-end; gap: 28px; font-size: 14px; color: #3b2a1a; }
.foot b { font-size: 16px; }
</style></head><body>
<div class="head">
  ${logoUrl ? `<img class="logo" src="${escHtml(logoUrl)}" alt="" onerror="this.style.visibility='hidden'">` : "<span></span>"}
  <div class="meta"><div class="doc">Offer product list</div><div class="date">${today}</div></div>
</div>
<div class="offer"><span>Offer</span><b>${inr0(target)}</b></div>
<table>
  <thead><tr><th class="c">#</th><th>Product</th><th class="c">Qty</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<div class="foot"><div>Products: <b>${items.length}</b></div><div>Total quantity: <b>${totalQty}</b></div></div>
</body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    document.body.appendChild(iframe);
    const win = iframe.contentWindow;
    if (!win) return;
    const cleanup = () => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    };
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onafterprint = cleanup;

    // wait for the logo and product images before opening the print dialog
    const imgs = Array.from(win.document.images);
    const ready = Promise.race([
        Promise.all(
            imgs.map((im) =>
                im.complete
                    ? Promise.resolve()
                    : new Promise<void>((res) => {
                        im.onload = () => res();
                        im.onerror = () => res();
                    })
            )
        ),
        new Promise<void>((res) => setTimeout(res, 5000)),
    ]);
    ready.then(() => {
        win.focus();
        win.print();
        setTimeout(cleanup, 60000);
    });
}

/* ------------------------------------------------------------------ */
/*  View Offer popup                                                   */
/* ------------------------------------------------------------------ */
function OfferModal({ target, items, onClose, showPrint = false }: { target: number; items: ComboItem[]; onClose: () => void; showPrint?: boolean }) {
    const closeRef = React.useRef<HTMLButtonElement>(null);
    const total = items.reduce((s, i) => s + getPrice(i.product) * i.qty, 0);
    const totalQty = items.reduce((s, i) => s + i.qty, 0);

    useEffect(() => {
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [onClose]);

    return createPortal(
        <div className="obm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="obm" role="dialog" aria-modal="true" aria-label={`Offer ${inr0(target)}`}>
                <div className="obm-head">
                    <div className="obm-brand">
                        <img
                            className="obm-logo"
                            src={LOGO_SRC}
                            alt="Logo"
                            onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
                        />
                        <div>
                            <div className="obm-kicker">Offer</div>
                            <div className="obm-amount">{inr0(target)}</div>
                        </div>
                    </div>
                    <div className="obm-tools">
                        {/* ---> GRID POPUP KU MATTUM PRINT SHOW AAGUM <--- */}
                        {showPrint && (
                            <button className="obm-print" onClick={() => printOffer(target, items)} aria-label="Print product list" title="Print product list">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <polyline points="6 9 6 2 18 2 18 9" />
                                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                                    <rect x="6" y="14" width="12" height="8" />
                                </svg>
                                Print
                            </button>
                        )}
                        <button ref={closeRef} className="obm-icon" onClick={onClose} aria-label="Close" title="Close">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="obm-body">
                    <table className="ob-table" style={{ minWidth: 560 }}>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Product</th>
                                <th>Type</th>
                                <th className="r">Net price</th>
                                <th className="r">Qty</th>
                                <th className="r">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((i, idx) => {
                                const img = getImage(i.product);
                                const nm = getName(i.product);
                                return (
                                    <tr key={getId(i.product)}>
                                        <td className="ob-idx">{idx + 1}</td>
                                        <td>
                                            <div className="ob-pname">
                                                {img ? <img className="ob-thumb" src={img} alt="" /> : <div className="ob-thumb">{nm.charAt(0).toUpperCase()}</div>}
                                                {nm}
                                            </div>
                                        </td>
                                        <td><span className="ob-tpill">{getCategory(i.product)}</span></td>
                                        <td className="r">{inr(getPrice(i.product))}</td>
                                        <td className="r"><span className="ob-qty">× {i.qty}</span></td>
                                        <td className="r" style={{ fontWeight: 800 }}>{inr(getPrice(i.product) * i.qty)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {items.length === 0 && <div className="ob-empty" style={{ margin: 16 }}>No products in this offer.</div>}
                </div>

                <div className="obm-foot">
                    <span className="obm-count">{items.length} products · {totalQty} items</span>
                    <div className="obm-total">
                        <span>Total amount</span>
                        <b>{inr(total)}</b>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}

/* ------------------------------------------------------------------ */
/*  Offer Builder UI                                                   */
/* ------------------------------------------------------------------ */
export default function OfferBuilder({ products }: { products: ProductPayload[] }) {
    const [amountStr, setAmountStr] = useState("0");
    const [offer, setOffer] = useState<ActiveOffer | null>(null);
    const [seed, setSeed] = useState(0);
    const [analyzing, setAnalyzing] = useState(false);
    const [savedNote, setSavedNote] = useState("");
    const [snapshot, setSnapshot] = useState("");
    const [viewOpen, setViewOpen] = useState(false);
    const [limitMsg, setLimitMsg] = useState("");
    const [search, setSearch] = useState("");
    const [saving, setSaving] = useState(false);
    const [apiError, setApiError] = useState("");
    // Puthiya States for Grid & Toast
    const [allOffers, setAllOffers] = useState<any[]>([]);
    const [toast, setToast] = useState({ msg: "", type: "success" });
    const [viewGridData, setViewGridData] = useState<{ target: number; items: ComboItem[] } | null>(null);

    // Toast Function
    const showToast = (msg: string, type: "success" | "error" = "success") => {
        setToast({ msg, type });
        setTimeout(() => setToast({ msg: "", type: "success" }), 3500);
        if (type === "success") {
            showSuccessToast(msg);
        } else {
            showErrorToast(msg);
        }
    };

    // Load All Offers for Grid
    const loadAllOffers = async () => {
        try {
            const data: any = await fetchOffers();
            const offersArray = Array.isArray(data) ? data : data?.data || [];
            setAllOffers(offersArray);
        } catch (error) {
            console.error("Failed to fetch offers", error);
        }
    };

    // UseEffect to load Grid automatically
    useEffect(() => {
        if (products.length > 0) {
            loadAllOffers();
        }
    }, [products]);

    // Reusable API Data Mapper
    const mapApiProductsToItems = (apiRows: any[]) => {
        return apiRows.map((r: any) => {
            const qty = Math.max(1, Number(r.quantity) || 1);
            const live = products.find((p) => getName(p) === r.product_name && getCategory(p) === r.product_type);
            const product = {
                ...(live || {}),
                product_name: r.product_name,
                product_type: r.product_type,
                mrp_price: round2(Number(r.mrp_price) / qty),
                offers: Number(r.offer_price) || 0,
                net_amount: round2(Number(r.net_price) / qty),
                product_image: r.product_image || (live as any)?.product_image,
            } as ProductPayload;
            return { product, qty };
        });
    };
    const [isEditMode, setIsEditMode] = useState(false);
    const handleEditOffer = async (offerRow: any) => {
        try {
            const productsArray = offerRow.products || [];
            const rows = productsArray.length ? productsArray : await fetchOfferProducts(offerRow.offer_id);
            const loaded = mapApiProductsToItems(rows);
            const m = /(\d+)/.exec(String(offerRow.offer_id));
            const target = m ? Number(m[1]) : Math.round(Number(offerRow.total_netprice) || 0);

            activeIdRef.current = String(offerRow.offer_id);
            setOffer({ target, items: loaded.sort(byCategory) });
            setAmountStr(String(target));
            setSnapshot(sigOf(loaded));

            setIsEditMode(true); // <-- I-ON TI EDIT MODE

            window.scrollTo({ top: 0, behavior: 'smooth' });
            showToast("Offer loaded for editing!", "success");
        } catch (err) {
            console.error(err);
            showToast("Failed to load offer details", "error");
        }
    };

    // Grid View Action
    const handleViewGridOffer = async (offerRow: any) => {
        try {
            const productsArray = offerRow.products || [];
            const rows = productsArray.length ? productsArray : await fetchOfferProducts(offerRow.offer_id);
            const loaded = mapApiProductsToItems(rows);
            const m = /(\d+)/.exec(String(offerRow.offer_id));
            const target = m ? Number(m[1]) : Math.round(Number(offerRow.total_netprice) || 0);

            // SET THE DATA AND OPEN THE MODAL
            setViewGridData({ target, items: loaded.sort(byCategory) });
        } catch (err) {
            console.error(err);
            showToast("Failed to load offer details", "error");
        }
    };

    // Grid Delete Action
    const handleDeleteGridOffer = async (offerId: string) => {
        if (!window.confirm("Are you sure you want to delete this offer permanently?")) return;
        setSaving(true);
        try {
            await deleteOffer(offerId);
            showToast("Offer deleted successfully!", "success");
            loadAllOffers(); // Grid refresh
            if (activeIdRef.current === offerId) {
                setOffer(null);
                setAmountStr("0");
                activeIdRef.current = "";
            }
        } catch (err) {
            showToast(getOfferErrorMessage(err), "error");
        } finally {
            setSaving(false);
        }
    };
    const activeIdRef = React.useRef(""); // offer_id currently stored in the backend
    const loadedRef = React.useRef(false);

    const draft = Number(amountStr) || 0;

    const stats = useMemo(() => {
        const valid = products.filter((p) => getPrice(p) > 0);
        return { count: valid.length, types: new Set(valid.map(getCategory)).size };
    }, [products]);

    const onAmountChange = (raw: string) => {
        const digits = raw.replace(/\D/g, "");
        setAmountStr(digits === "" ? "0" : String(Number(digits)));
        setSavedNote("");
    };

    const logSave = (target: number, items: ComboItem[], total: number) => {
        logOfferPayload(target, items, total);
    };

    // Save to the backend: create the new offer, then delete the previous one (one active offer)
    const persistOffer = async (target: number, items: ComboItem[], total: number): Promise<boolean> => {
        logSave(target, items, total);
        const offerId = makeOfferId(target);
        const { productsPayload, singlePayload } = buildOfferPayloads(offerId, items);
        setSaving(true);
        setApiError("");
        try {
            await saveOfferInTwoSteps(productsPayload, singlePayload);
            const previous = activeIdRef.current;
            activeIdRef.current = offerId;
            if (previous && previous !== offerId) {
                try { await deleteOffer(previous); } catch (err) { /* ignore */ }
            }
            showToast("Offer Saved Successfully!", "success");
            loadAllOffers(); // Update Grid
            return true;
        } catch (err) {
            showToast(getOfferErrorMessage(err), "error");
            setApiError(getOfferErrorMessage(err));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const runSave = (target: number, nextSeed: number) => {
        if (target <= 0 || stats.count === 0) return;
        setAnalyzing(true);
        setSavedNote("");
        setLimitMsg("");
        setApiError("");
        setTimeout(() => {
            const items = buildCombo(products, target, nextSeed);
            const total = items.reduce((s, i) => s + getPrice(i.product) * i.qty, 0);

            // Set offer UI only, NO API CALL here
            setOffer({ target, items });
            setAnalyzing(false);

            // Just clear the snapshot so it marks as "Unsaved" and enables the Save button
            setSnapshot("");
        }, 350);
    };

    const handleSave = () => {
        setSeed(0);
        runSave(draft, 0);
    };
    const handleRepick = () => {
        if (!offer) return;
        const next = seed + 1;
        setSeed(next);
        runSave(offer.target, next);
    };

    // Clear offer: deletes it from the backend too
    const handleClear = async () => {
        if (activeIdRef.current) {
            if (!window.confirm("Delete this offer permanently?")) return;
            setSaving(true);
            setApiError("");
            try {
                await deleteOffer(activeIdRef.current);
                activeIdRef.current = "";
            } catch (err) {
                setApiError(getOfferErrorMessage(err));
                setSaving(false);
                return;
            }
            setSaving(false);
        }
        setOffer(null);
        setAmountStr("0");
        setSavedNote("");
        setSnapshot("");
        setSeed(0);
        setViewOpen(false);
        setLimitMsg("");
    };

    const target = offer?.target ?? 0;
    const lower = target * (1 - TOLERANCE);
    const upper = target * (1 + TOLERANCE);
    const items = offer?.items ?? [];
    const total = items.reduce((s, i) => s + getPrice(i.product) * i.qty, 0);
    const itemCount = items.reduce((s, i) => s + i.qty, 0);
    const matched = !!offer && items.length > 0 && total >= lower && total <= upper;
    const unsaved = !!offer && sigOf(items) !== snapshot;
    const room = Math.max(0, upper - total);

    /* ---------- customize the offer (stays inside min – max) ---------- */
    const updateItems = (fn: (list: ComboItem[]) => ComboItem[]) =>
        setOffer((o) => (o ? { ...o, items: fn(o.items).sort(byCategory) } : o));

    const addProduct = (p: ProductPayload) => {
        if (!offer) return;
        const id = getId(p);
        const price = getPrice(p);
        const cur = items.find((i) => getId(i.product) === id);
        if ((cur?.qty || 0) >= MAX_QTY) {
            setLimitMsg(`${getName(p)}: maximum ${MAX_QTY} per offer.`);
            return;
        }
        if (total + price > upper + 0.0001) {
            setLimitMsg(`Cannot add ${getName(p)} (${inr(price)}). It would take the total above the maximum ${inr0(upper)}.`);
            return;
        }
        setLimitMsg("");
        updateItems((list) =>
            cur
                ? list.map((i) => (getId(i.product) === id ? { ...i, qty: i.qty + 1 } : i))
                : [...list, { product: p, qty: 1 }]
        );
    };

    const decreaseProduct = (id: string) => {
        setLimitMsg("");
        updateItems((list) =>
            list.map((i) => (getId(i.product) === id ? { ...i, qty: i.qty - 1 } : i)).filter((i) => i.qty > 0)
        );
    };

    const removeProduct = (id: string) => {
        setLimitMsg("");
        updateItems((list) => list.filter((i) => getId(i.product) !== id));
    };

    // "Save changes": commits the edits, which enables "Save Offer"
    const handleSaveChanges = () => {
        if (!matched) return;
        setSnapshot(sigOf(items));
        setSavedNote("Changes saved. You can now press Save Offer");
    };

    // "Save Offer": final save, full payload goes to the console / API
    const handleSaveOffer = async () => {
        if (!matched || unsaved || saving) return;

        if (await persistOffer(target, items, total)) {
            // API success aayal UI muzhuvan reset cheyyanam
            setOffer(null);          // Matched products / Add products UI hide cheyyan
            setAmountStr("0");       // Amount input 0 aakkan
            setIsEditMode(false);    // Edit mode off aakkan
            setSnapshot("");
            setSavedNote("");
            activeIdRef.current = ""; // Active ID clear cheyyan
        }
    };

    const sampleKeys = products.length ? Object.keys(products[0] as any).join(", ") : "";

    // per-type subtotal strip
    const byType = Object.values(
        items.reduce<Record<string, { name: string; count: number; amount: number }>>((acc, i) => {
            const c = getCategory(i.product);
            const a = acc[c] || (acc[c] = { name: c, count: 0, amount: 0 });
            a.count += i.qty;
            a.amount += getPrice(i.product) * i.qty;
            return acc;
        }, {})
    );

    // range gauge
    const gaugeMax = Math.max(upper * 1.12, total * 1.05, 1);
    const pos = (v: number) => `${Math.min(100, Math.max(0, (v / gaugeMax) * 100))}%`;
    const diff = total - target;

    // products that can be added
    const pickList = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products
            .filter((p) => getPrice(p) > 0)
            .filter((p) => !q || getName(p).toLowerCase().includes(q) || getCategory(p).toLowerCase().includes(q));
    }, [products, search]);

    // group the addable products by product type (like a price list)
    const pickGroups = useMemo(() => {
        const map = new Map<string, ProductPayload[]>();
        pickList.forEach((p) => {
            const c = getCategory(p);
            map.set(c, [...(map.get(c) || []), p]);
        });
        return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    }, [pickList]);

    return (
        <section className="ob" aria-label="Offer builder (admin)">
            <style>{`
                .ob { font-family:inherit; margin-bottom:32px; color:#2a1708; padding-top:0; }
                .ob * { box-sizing:border-box; }
                .ob-top { display:flex; flex-wrap:wrap; gap:8px 14px; align-items:center; margin-bottom:18px; }
                .ob-title { margin:0; font-size:26px; font-weight:800; letter-spacing:-.01em; }
                .ob-badge { font-size:12px; font-weight:700; color:#c2410c; background:#ffedd5; padding:4px 10px; border-radius:999px; }
                .ob-sub { flex-basis:100%; margin:0; color:#7a6a5c; font-size:14px; }

                .ob-bar { display:grid; grid-template-columns:auto 1fr auto; gap:20px 28px; align-items:end; border:1px solid #f6dcc6; background:linear-gradient(180deg,#fffaf5,#fff); border-radius:20px; padding:20px 22px; }
                .ob-field { display:flex; flex-direction:column; gap:8px; min-width:0; }
                .ob-label { font-size:12px; font-weight:700; color:#8a7766; }
                .ob-amount { display:flex; align-items:center; gap:6px; border:2px solid #f5cfb2; border-radius:14px; padding:2px 16px; background:#fff; width:250px; max-width:100%; height:56px; }
                .ob-amount:focus-within { border-color:#10b981; box-shadow:0 0 0 4px rgba(249,115,22,.15); }
                .ob-amount > span { font-size:24px; font-weight:800; color:#ea580c; }
                .ob-amount input { border:none; background:transparent; outline:none; font-size:30px; font-weight:800; width:100%; color:#2a1708; font-family:inherit; min-width:0; }
                .ob-chips { display:flex; flex-wrap:wrap; gap:8px; }
                .ob-chip { height:40px; border:1.5px solid #f5cfb2; background:#fff; color:#b45309; padding:0 16px; border-radius:12px; font-weight:700; font-size:14px; cursor:pointer; font-family:inherit; }
                .ob-chip:hover { background:#fff3e8; }
                .ob-chip[aria-pressed="true"] { background:#ea580c; border-color:#ea580c; color:#fff; }
                .ob-save { display:inline-flex; align-items:center; justify-content:center; gap:10px; border:none; cursor:pointer; background:linear-gradient(135deg,#fb923c,#ea580c); color:#fff; font-weight:800; font-size:16px; padding:0 30px; height:56px; border-radius:14px; font-family:inherit; box-shadow:0 8px 18px rgba(234,88,12,.28); }
                .ob-save:disabled { background:#f1e4d8; color:#b9a592; cursor:not-allowed; box-shadow:none; }
                .ob-chip:focus-visible, .ob-save:focus-visible, .ob-btn:focus-visible, .ob-mini:focus-visible, .ob-add-btn:focus-visible, .obm-icon:focus-visible { outline:3px solid rgba(249,115,22,.45); outline-offset:2px; }
                .ob-hint { margin:12px 4px 0; font-size:13px; color:#7a6a5c; min-height:20px; }
                .ob-warn { margin-top:12px; background:#fef2f2; color:#b91c1c; border-radius:12px; padding:10px 12px; font-size:12px; line-height:1.5; word-break:break-word; }

                .ob-result { margin-top:24px; }
                .ob-banner { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; background:#dcfce7; color:#166534; font-weight:700; font-size:14px; padding:11px 16px; border-radius:12px; margin-bottom:14px; }
                .ob-banner.warn { background:#fef3c7; color:#92400e; }
                .ob-match { border:1px solid #f3e2d2; border-radius:20px; padding:20px 22px; background:#fff; }
                .ob-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:16px; }
                .ob-stat small { display:block; font-size:12px; font-weight:700; color:#9a8575; margin-bottom:4px; }
                .ob-stat b { display:block; font-size:22px; line-height:1.2; }
                .ob-stat span { display:block; font-size:12px; color:#7a6a5c; margin-top:2px; }
                .ob-stat b.ok { color:#15803d; } .ob-stat b.bad { color:#b45309; }
                .ob-gauge { position:relative; height:12px; border-radius:99px; background:#f4e9df; margin:34px 0 8px; }
                .ob-band { position:absolute; top:0; bottom:0; background:#bbf7d0; border-radius:99px; }
                .ob-fill { position:absolute; top:0; bottom:0; left:0; border-radius:99px; background:#fb923c; }
                .ob-fill.ok { background:#16a34a; }
                .ob-pin { position:absolute; top:-8px; width:4px; height:28px; margin-left:-2px; border-radius:2px; background:#2a1708; }
                .ob-pin em { position:absolute; bottom:32px; left:50%; transform:translateX(-50%); white-space:nowrap; font-style:normal; font-size:12px; font-weight:800; background:#2a1708; color:#fff; padding:3px 8px; border-radius:8px; }
                .ob-gauge-meta { display:flex; justify-content:space-between; font-size:12px; color:#7a6a5c; }

                .ob-types { display:flex; flex-wrap:wrap; gap:8px; margin:16px 0 4px; }
                .ob-tchip { display:inline-flex; gap:8px; align-items:center; font-size:13px; background:#fff7ed; border:1px solid #fde1c4; border-radius:999px; padding:5px 12px; color:#7c2d12; }
                .ob-tchip b { font-weight:800; }

                .ob-listhead { display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; margin:22px 0 10px; }
                .ob-listhead h3 { margin:0; font-size:18px; font-weight:800; }
                .ob-listhead h3 small { font-size:13px; font-weight:600; color:#7a6a5c; margin-left:6px; }
                .ob-btn { border:none; border-radius:12px; padding:10px 16px; font-weight:700; font-size:14px; cursor:pointer; font-family:inherit; background:#fff3e8; color:#c2410c; margin-left:8px; }
                .ob-btn.danger { background:#fef2f2; color:#b91c1c; }
                .ob-btn.dark { background:#2a1708; color:#fff; }
                .ob-btn.solid { background:#16a34a; color:#fff; margin-left:0; }
                .ob-btn:disabled { opacity:.45; cursor:not-allowed; }
                .ob-tablewrap { overflow:auto; max-height:540px; border:1px solid #f3e2d2; border-radius:16px; }
                .ob-table { width:100%; border-collapse:separate; border-spacing:0; font-size:14px; min-width:700px; }
                .ob-table th { position:sticky; top:0; z-index:1; background:#fff7ed; text-align:left; font-size:12px; font-weight:700; color:#8a7766; padding:12px 14px; border-bottom:1px solid #f3dcc8; white-space:nowrap; }
                .ob-table td { padding:11px 14px; border-bottom:1px solid #f8eadd; vertical-align:middle; }
                .ob-table tbody tr:hover { background:#fffaf5; }
                .ob-table .r { text-align:right; }
                .ob-table tfoot td { position:sticky; bottom:0; background:#fff7ed; border-bottom:none; border-top:1px solid #f3dcc8; font-weight:800; font-size:16px; }
                .ob-idx { color:#b0a090; width:36px; }
                .ob-pname { display:flex; align-items:center; gap:12px; font-weight:700; }
                .ob-thumb { width:64px; height:64px; border-radius:12px; background:#f7f1ea; border:1px solid #f0e3d6; object-fit:contain; flex:none; display:flex; align-items:center; justify-content:center; color:#c2410c; font-weight:800; font-size:22px; }
                .ob-tpill { display:inline-block; font-size:12px; font-weight:700; padding:3px 10px; border-radius:999px; background:#f5f0ea; color:#6b5744; }
                .ob-qty { display:inline-block; min-width:36px; text-align:center; font-weight:800; background:#fff3e8; color:#c2410c; border-radius:8px; padding:3px 8px; }
                .ob-stepper { display:inline-flex; align-items:center; border:1.5px solid #f5cfb2; border-radius:10px; overflow:hidden; }
                .ob-mini { border:none; background:#fff3e8; width:28px; height:28px; font-size:16px; font-weight:800; color:#c2410c; cursor:pointer; }
                .ob-mini:disabled { opacity:.35; cursor:not-allowed; }
                .ob-stepper span { min-width:28px; text-align:center; font-weight:800; }
                .ob-del { border:none; background:#fef2f2; color:#b91c1c; width:32px; height:32px; border-radius:10px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; }
                .ob-del:focus-visible { outline:3px solid rgba(220,38,38,.4); outline-offset:2px; }
                .ob-empty { margin-top:24px; padding:44px 20px; text-align:center; color:#7a6a5c; font-size:15px; border:2px dashed #f3dcc8; border-radius:20px; }
                .ob-empty b { display:block; font-size:18px; color:#2a1708; margin-bottom:6px; }
                .ob-spin { display:inline-block; width:14px; height:14px; border:2px solid #fdba74; border-top-color:#ea580c; border-radius:50%; vertical-align:-2px; margin-right:6px; }

                .ob-add { margin-top:30px; }
                .ob-search { height:42px; border:1.5px solid #f5cfb2; border-radius:12px; padding:0 14px; font-size:14px; font-family:inherit; min-width:240px; outline:none; background:#fff; }
                .ob-search:focus { border-color:#10b981; box-shadow:0 0 0 3px rgba(249,115,22,.15); }
                .ob-limit { background:#fef2f2; color:#b91c1c; font-size:13px; font-weight:700; padding:10px 14px; border-radius:12px; margin-bottom:12px; }
                .ob-types-wrap { display:flex; flex-direction:column; gap:20px; margin-top:6px; }
                .ob-tcard { --tc:#e11d48; border:1px solid #f1dcc8; border-radius:22px; background:#fffaf6; box-shadow:0 8px 24px rgba(120,60,10,.07); overflow:hidden; }
                .ob-tcard-head { display:flex; flex-wrap:wrap; gap:8px 14px; align-items:center; justify-content:space-between; padding:15px 22px; background:#fff3e8; background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 12%,#fff),#fff 75%); border-bottom:1px solid #f1dcc8; }
                .ob-tcard-title { display:flex; align-items:center; gap:12px; min-width:0; }
                .ob-gbar { width:6px; height:32px; border-radius:4px; background:var(--tc); flex:none; }
                .ob-tcard-title h4 { margin:0; font-size:20px; font-weight:800; }
                .ob-gcount { min-width:30px; height:30px; border-radius:99px; background:#fff1f2; background:color-mix(in srgb,var(--tc) 14%,#fff); color:var(--tc); font-weight:800; font-size:13px; display:inline-flex; align-items:center; justify-content:center; padding:0 9px; }
                .ob-tcard-meta { font-size:13px; font-weight:700; color:#8a7766; }
                .ob-tcard-meta.on { color:#15803d; background:#dcfce7; padding:6px 14px; border-radius:999px; }
                .ob-tcard-body { padding:18px 22px 22px; }
                .ob-picker { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:16px; }
                .ob-pcard { display:flex; flex-direction:column; gap:14px; border:1px solid #f0e2d3; border-radius:18px; padding:14px; background:#fff; }
                @media (prefers-reduced-motion: no-preference) { .ob-pcard { transition:box-shadow .15s, transform .15s; } .ob-pcard:hover { box-shadow:0 8px 20px rgba(120,60,10,.12); transform:translateY(-2px); } }
                .ob-pcard.in { border-color:#86efac; background:#f7fef9; }
                .ob-pcard-top { display:flex; gap:14px; align-items:center; min-width:0; }
                .ob-pcard .ob-thumb { width:84px; height:84px; border-radius:14px; }
                .ob-pcard-name { font-weight:800; font-size:15px; line-height:1.3; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; word-break:break-word; }
                .ob-pcard-bot { display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:12px; border-top:1px dashed #f0e2d3; }
                .ob-pcard-price { font-weight:800; font-size:19px; white-space:nowrap; }
                .ob-add-btn { border:none; border-radius:10px; padding:10px 18px; min-width:92px; font-weight:800; font-size:13px; cursor:pointer; background:#ea580c; color:#fff; font-family:inherit; white-space:nowrap; }
                .ob-add-btn:disabled { background:#f1e4d8; color:#a8957f; cursor:not-allowed; }
                .ob-inbadge { display:inline-block; margin-top:6px; font-size:11px; font-weight:800; color:#15803d; background:#dcfce7; padding:3px 9px; border-radius:999px; white-space:nowrap; }
                .ob-saveoffer { display:inline-flex; align-items:center; gap:8px; border:none; border-radius:12px; padding:11px 22px; background:linear-gradient(135deg,#fb923c,#ea580c); color:#fff; font-weight:800; font-size:14px; cursor:pointer; font-family:inherit; box-shadow:0 6px 14px rgba(234,88,12,.25); }
                .ob-saveoffer:disabled { background:#f1e4d8; color:#a8957f; box-shadow:none; cursor:not-allowed; }
                .ob-saveoffer:focus-visible { outline:3px solid rgba(249,115,22,.45); outline-offset:2px; }

                
.obm-backdrop { position:fixed; inset:0; z-index:100000; background:rgba(30,15,5,.55); display:flex; align-items:center; justify-content:center; padding:16px; }
                .obm { background:#fff; border-radius:22px; width:min(960px,100%); max-height:90vh; display:flex; flex-direction:column; box-shadow:0 30px 80px rgba(0,0,0,.35); overflow:hidden; font-family:inherit; color:#2a1708; }
                .obm-head { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:16px 24px; border-bottom:3px solid #ea580c; background:#fff; }
                .obm-brand { display:flex; align-items:center; gap:18px; min-width:0; }
                .obm-logo { height:54px; width:auto; max-width:170px; object-fit:contain; padding-right:18px; border-right:1px solid #f3dcc8; }
                .obm-kicker { font-size:13px; font-weight:700; color:#9a8575; }
                .obm-amount { font-size:36px; font-weight:800; color:#c2410c; line-height:1.1; }
                .obm-tools { display:flex; gap:10px; align-items:center; }
                .obm-print { display:inline-flex; align-items:center; gap:8px; height:44px; padding:0 20px; border:none; border-radius:12px; background:linear-gradient(135deg,#fb923c,#ea580c); color:#fff; font-weight:800; font-size:14px; cursor:pointer; font-family:inherit; box-shadow:0 6px 14px rgba(234,88,12,.28); }
                .obm-icon { width:44px; height:44px; border-radius:12px; border:1.5px solid #f5cfb2; background:#fff; color:#c2410c; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; }
                .obm-icon:hover { background:#fff3e8; }
                .obm-print:focus-visible { outline:3px solid rgba(249,115,22,.45); outline-offset:2px; }
                .obm-body { overflow:auto; flex:1; }
                .obm-body .ob-table th { background:#fff7ed; }
                .obm-foot { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; padding:16px 24px; border-top:1px solid #f3dcc8; background:#fff7ed; }
                .obm-count { font-size:14px; font-weight:600; color:#7a6a5c; }
                .obm-total { display:flex; align-items:baseline; gap:14px; }
                .obm-total span { font-size:14px; font-weight:700; color:#7a6a5c; }
                .obm-total b { font-size:30px; font-weight:800; color:#15803d; }

                
@media (prefers-reduced-motion: no-preference) { .ob-spin { animation: ob-r .8s linear infinite; } .ob-fill, .ob-pin { transition: all .3s; } }
                @keyframes ob-r { to { transform: rotate(360deg); } }
                @media (max-width: 900px) {
                    .ob-bar { grid-template-columns:1fr; }
                    .ob-save { width:100%; }
                    .ob-stats { grid-template-columns:repeat(2,minmax(0,1fr)); }
                    .ob-search { width:100%; min-width:0; }
                }
            `}</style>

            <header className="ob-top">
                <h2 className="ob-title">Add Offers</h2>
                <p className="ob-sub">Choose an amount and save. Products from every type are matched to it on their net price.</p>
            </header>

            {/* ---------------- Choose amount + save ---------------- */}
            <div className="ob-bar">
                <div className="ob-field">
                    <label className="ob-label" htmlFor="ob-amount">Offer amount</label>
                    <div className="ob-amount">
                        <span>₹</span>
                        <input
                            id="ob-amount"
                            type="text"
                            inputMode="numeric"
                            value={amountStr}
                            onChange={(e) => onAmountChange(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && draft > 0 && !analyzing && handleSave()}
                        />
                    </div>
                </div>

                <div className="ob-field">
                    <span className="ob-label">Quick pick</span>
                    <div className="ob-chips">
                        {QUICK_AMOUNTS.map((a) => (
                            <button key={a} className="ob-chip" aria-pressed={draft === a} onClick={() => onAmountChange(String(a))}>
                                {inr0(a)}
                            </button>
                        ))}
                    </div>
                </div>

                <button className="ob-save" onClick={handleSave} disabled={draft <= 0 || analyzing || saving || stats.count === 0} aria-label="Save offer">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                        <polyline points="17 21 17 13 7 13 7 21" />
                        <polyline points="7 3 7 8 15 8" />
                    </svg>
                    {analyzing ? "Matching…" : saving ? "Saving…" : "Save"}
                </button>
            </div>

            <div className="ob-hint">
                {analyzing ? (
                    <><span className="ob-spin" />Analyzing {stats.count} products across {stats.types} types…</>
                ) : draft > 0 ? (
                    <>{inr0(draft)} will match products worth {inr0(draft * (1 - TOLERANCE))} – {inr0(draft * (1 + TOLERANCE))} net. Saving a new amount replaces the current offer.</>
                ) : (
                    <>{stats.count} products across {stats.types} types are ready. Choose an amount, then press Save.</>
                )}
            </div>

            {products.length > 0 && stats.count === 0 && (
                <div className="ob-warn">
                    Products loaded, but no price could be read. Your product fields are:<br />
                    <b>{sampleKeys}</b><br />
                    Send me this list and I will point <code>getPrice</code> to the right one.
                </div>
            )}
            {products.length === 0 && <div className="ob-warn">No products loaded yet from fetchProducts().</div>}
            {apiError && <div className="ob-warn" role="alert">{apiError}</div>}

            {allOffers.length > 0 && (
                <div style={{ marginTop: '40px', background: '#fff', padding: '20px', borderRadius: '16px', border: '1px solid #f3e2d2' }}>
                    <div className="ob-listhead" style={{ marginTop: 0 }}>
                        <h3>Saved Offers <small>{allOffers.length} offers active</small></h3>
                    </div>
                    <div className="ob-tablewrap">
                        <table className="ob-table">
                            <thead>
                                <tr>
                                    <th>Offer ID</th>
                                    <th>Date</th>
                                    <th>Target Amount</th>
                                    <th>Products Count</th>
                                    <th className="r">Net Total</th>
                                    <th className="r">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allOffers.map((o: any) => {
                                    const m = /(\d+)/.exec(String(o.offer_id));
                                    const target = m ? Number(m[1]) : 0;

                                    // FORMAT DATE (DD/MM/YYYY)
                                    const offerDate = o.created_at
                                        ? new Date(o.created_at).toLocaleDateString("en-IN", { day: '2-digit', month: 'short', year: 'numeric' })
                                        : "—";

                                    return (
                                        <tr key={o.offer_id}>
                                            <td style={{ fontWeight: 'bold', color: '#ea580c' }}>{o.offer_id}</td>

                                            <td>{offerDate}</td> {/* DATE DATA ADDED HERE */}

                                            <td>{inr0(target)}</td>
                                            <td>{o.total_products || 0} Items</td>
                                            <td className="r" style={{ fontWeight: 800 }}>{inr(Number(o.total_netprice || 0))}</td>
                                            <td className="r">
                                                <button className="ob-btn solid" onClick={() => handleViewGridOffer(o)} style={{ padding: '6px 12px', fontSize: '12px' }}>View</button>
                                                <button className="ob-btn" onClick={() => handleEditOffer(o)} style={{ padding: '6px 12px', fontSize: '12px' }}>Edit</button>
                                                <button className="ob-btn danger" onClick={() => handleDeleteGridOffer(o.offer_id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Delete</button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ---------------- Matched products ---------------- */}
            {!offer ? (
                // allOffers array empty ah irundha mattum thaan intha message show aagum
                allOffers.length === 0 ? (
                    <div className="ob-empty">
                        <b>No offer yet</b>
                        Choose an amount such as {inr0(2999)} and press Save. The matching products will be listed here.
                    </div>
                ) : null
            ) : (
                <div className="ob-result">
                    {!unsaved && matched && savedNote && (
                        <div className="ob-banner" role="status">✓ {savedNote}</div>
                    )}
                    {unsaved && matched && (
                        <div className="ob-banner warn" role="status">
                            <span>Changes are not saved yet. Click Save changes to enable Save Offer.</span>
                            <button className="ob-btn solid" onClick={handleSaveChanges}>Save changes</button>
                        </div>
                    )}
                    {!matched && !analyzing && (
                        <div className="ob-banner warn" role="status">
                            {items.length === 0
                                ? `No products left. Add products to reach ${inr0(lower)} – ${inr0(upper)}.`
                                : total < lower
                                    ? `Total is ${inr0(lower - total)} below the minimum. Add products to reach ${inr0(lower)} – ${inr0(upper)}. Saving is blocked until then.`
                                    : `Total is ${inr0(total - upper)} above the maximum. Remove products to get inside ${inr0(lower)} – ${inr0(upper)}. Saving is blocked until then.`}
                        </div>
                    )}

                    <div className="ob-match">
                        <div className="ob-stats">
                            <div className="ob-stat"><small>Offer amount</small><b>{inr0(target)}</b></div>
                            <div className="ob-stat"><small>Accepted range</small><b>{inr0(lower)} – {inr0(upper)}</b></div>
                            <div className="ob-stat">
                                <small>Net total</small>
                                <b className={matched ? "ok" : "bad"}>{inr(total)}</b>
                                <span>{diff === 0 ? "Exactly on the amount" : `${inr(Math.abs(diff))} ${diff < 0 ? "below" : "above"} the amount`}</span>
                            </div>
                            <div className="ob-stat">
                                <small>Products</small>
                                <b>{items.length}</b>
                                <span>{itemCount} items · {byType.length} types</span>
                            </div>
                        </div>

                        <div className="ob-gauge" aria-hidden="true">
                            <div className="ob-band" style={{ left: pos(lower), width: `calc(${pos(upper)} - ${pos(lower)})` }} />
                            <div className={`ob-fill ${matched ? "ok" : ""}`} style={{ width: pos(total) }} />
                            <div className="ob-pin" style={{ left: pos(total) }}><em>{inr0(total)}</em></div>
                        </div>
                        <div className="ob-gauge-meta">
                            <span>₹0</span>
                            <span>Green zone = accepted range</span>
                        </div>

                        {byType.length > 0 && (
                            <div className="ob-types">
                                {byType.map((t) => (
                                    <span className="ob-tchip" key={t.name}>
                                        {t.name} <b>{inr0(t.amount)}</b>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="ob-listhead">
                        <h3>Products in this offer<small>{items.length} products</small></h3>
                        <div>
                            <button className="ob-btn" onClick={handleRepick} disabled={analyzing || saving}>Pick a different mix</button>

                            {/* ---> CLEAR OFFER: Save changes (unsaved && matched) active aagirundha mattum enable aagum <--- */}
                            <button className="ob-btn danger" onClick={handleClear} disabled={!(unsaved && matched) || analyzing || saving}>Clear offer</button>

                            {/* ---> VIEW OFFER: Normal popup open aagum <--- */}
                            <button className="ob-btn dark" onClick={() => setViewOpen(true)} disabled={analyzing || saving}>View Offer</button>
                        </div>
                    </div>

                    {items.length === 0 ? (
                        <div className="ob-empty" style={{ marginTop: 0 }}>No products in this offer. Add products below.</div>
                    ) : (
                        <div className="ob-tablewrap">
                            <table className="ob-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Product</th>
                                        <th>Type</th>
                                        <th className="r">Net price</th>
                                        <th className="r">Qty</th>
                                        <th className="r">Amount</th>
                                        <th />
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((i, idx) => {
                                        const img = getImage(i.product);
                                        const nm = getName(i.product);
                                        const id = getId(i.product);
                                        const price = getPrice(i.product);
                                        const cantAdd = i.qty >= MAX_QTY || price > room + 0.0001;
                                        return (
                                            <tr key={id}>
                                                <td className="ob-idx">{idx + 1}</td>
                                                <td>
                                                    <div className="ob-pname">
                                                        {img ? <img className="ob-thumb" src={img} alt="" /> : <div className="ob-thumb">{nm.charAt(0).toUpperCase()}</div>}
                                                        {nm}
                                                    </div>
                                                </td>
                                                <td><span className="ob-tpill">{getCategory(i.product)}</span></td>
                                                <td className="r">{inr(price)}</td>
                                                <td className="r">
                                                    <div className="ob-stepper">
                                                        <button className="ob-mini" aria-label={`Decrease ${nm}`} onClick={() => decreaseProduct(id)}>−</button>
                                                        <span>{i.qty}</span>
                                                        <button className="ob-mini" aria-label={`Increase ${nm}`} onClick={() => addProduct(i.product)} disabled={cantAdd} title={cantAdd ? "Would go above the maximum" : ""}>+</button>
                                                    </div>
                                                </td>
                                                <td className="r" style={{ fontWeight: 800 }}>{inr(price * i.qty)}</td>
                                                <td className="r">
                                                    <button className="ob-del" aria-label={`Delete ${nm}`} title="Delete product" onClick={() => removeProduct(id)}>
                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                            <polyline points="3 6 5 6 21 6" />
                                                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                            <path d="M10 11v6M14 11v6" />
                                                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan={4}>
                                            <button
                                                className="ob-saveoffer"
                                                onClick={handleSaveOffer}
                                                disabled={!matched || analyzing || unsaved || saving}
                                                title={unsaved ? "Click Save changes first" : matched ? "Save offer" : "Total must be inside the accepted range to save"}
                                            >
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                                                    <polyline points="17 21 17 13 7 13 7 21" />
                                                    <polyline points="7 3 7 8 15 8" />
                                                </svg>

                                                {/* SUKATAM DAYTOY A LINYA: */}
                                                {saving ? "Saving…" : isEditMode ? "Update Offer" : "Save Offer"}

                                            </button>
                                        </td>
                                        <td className="r" style={{ whiteSpace: "nowrap" }}>Net total</td>
                                        <td className="r">{inr(total)}</td>
                                        <td />
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}

                    {/* ---------------- Add products ---------------- */}
                    <div className="ob-add">
                        <div className="ob-listhead">
                            <h3>
                                Add products
                                <small>You can add up to {inr0(room)} more (max {inr0(upper)})</small>
                            </h3>
                            <input
                                className="ob-search"
                                type="search"
                                placeholder="Search product or type…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                aria-label="Search products to add"
                            />
                        </div>
                        {limitMsg && <div className="ob-limit" role="alert">{limitMsg}</div>}
                        {pickGroups.length === 0 && <div className="ob-empty" style={{ margin: 0 }}>No products found.</div>}
                        {pickGroups.length > 0 && (
                            <div className="ob-types-wrap">
                                {pickGroups.map(([cat, list]) => {
                                    const inCat = items.filter((i) => getCategory(i.product) === cat);
                                    const inQtyTotal = inCat.reduce((s, i) => s + i.qty, 0);
                                    const inAmount = inCat.reduce((s, i) => s + getPrice(i.product) * i.qty, 0);
                                    return (
                                        <div className="ob-tcard" key={cat} style={{ "--tc": typeColor(cat) } as React.CSSProperties}>
                                            <div className="ob-tcard-head">
                                                <div className="ob-tcard-title">
                                                    <span className="ob-gbar" />
                                                    <h4>{cat}</h4>
                                                    <span className="ob-gcount" title={`${list.length} products`}>{list.length}</span>
                                                </div>
                                                <div className={`ob-tcard-meta ${inQtyTotal > 0 ? "on" : ""}`}>
                                                    {inQtyTotal > 0 ? `In offer: ${inQtyTotal} items · ${inr0(inAmount)}` : "Nothing added from this type"}
                                                </div>
                                            </div>
                                            <div className="ob-tcard-body">
                                                <div className="ob-picker">
                                                    {list.map((p) => {
                                                        const id = getId(p);
                                                        const price = getPrice(p);
                                                        const nm = getName(p);
                                                        const img = getImage(p);
                                                        const inQty = items.find((i) => getId(i.product) === id)?.qty || 0;
                                                        const over = price > room + 0.0001;
                                                        const full = inQty >= MAX_QTY;
                                                        return (
                                                            <div className={`ob-pcard ${inQty > 0 ? "in" : ""}`} key={id}>
                                                                <div className="ob-pcard-top">
                                                                    {img ? <img className="ob-thumb" src={img} alt="" /> : <div className="ob-thumb">{nm.charAt(0).toUpperCase()}</div>}
                                                                    <div style={{ minWidth: 0 }}>
                                                                        <div className="ob-pcard-name" title={nm}>{nm}</div>
                                                                        {inQty > 0 && <span className="ob-inbadge">In offer × {inQty}</span>}
                                                                    </div>
                                                                </div>
                                                                <div className="ob-pcard-bot">
                                                                    <span className="ob-pcard-price">{inr(price)}</span>
                                                                    <button
                                                                        className="ob-add-btn"
                                                                        onClick={() => addProduct(p)}
                                                                        disabled={over || full}
                                                                        title={over ? "Would go above the maximum" : ""}
                                                                    >
                                                                        {over ? "Over max" : full ? "Max qty" : "Add"}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {viewOpen && offer && (
                <OfferModal target={offer.target} items={items} onClose={() => setViewOpen(false)} showPrint={false} />
            )}

            {/* View modal for Grid Saved Offers (Has Print) */}
            {viewGridData && (
                <OfferModal target={viewGridData.target} items={viewGridData.items} onClose={() => setViewGridData(null)} showPrint={true} />
            )}
        </section>
    );
}
