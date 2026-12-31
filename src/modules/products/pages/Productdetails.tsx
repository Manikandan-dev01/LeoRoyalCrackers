import React, { useState, useEffect, useRef } from "react";

import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import FileDownloadIcon from '@mui/icons-material/FileDownload'; // Download Icon
import logo from "../../../assets/finallogo.png";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import ProductList from "../components/ProductList";
import {
    createProduct,
    updateProduct,
    createProductType,
    deleteProductType,
    fetchProducts,
    fetchProductTypes,
    getApiErrorMessage,
    updateProductType,
    type ProductPayload
} from "../services/productsApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";
import Navbar from "../../dashboard/components/Navbar";
import ProductTypeSelect from "../components/ProductTypeSelect";

const responsiveCss = `
.pd-container {
    padding-top: 80px;
    padding-left: 20px;
    transition: padding-right 0.35s cubic-bezier(0.25, 0.8, 0.25, 1);
    width: 100%;
    box-sizing: border-box;
}
.pd-drawer-open {
    padding-right: 412px;
}
.pd-drawer-closed {
    padding-right: 20px;
}
.pd-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 32px;
    gap: 20px;
    flex-wrap: wrap;
}
.pd-note {
    background-color: #e2f0ff;
    border-left: 4px solid #ea580c;
    padding: 12px 16px;
    border-radius: 6px;
    font-size: 0.88rem;
    color: #1e293b;
    flex: 1;
    min-width: 250px;
    line-height: 1.6;
    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}
.pd-controls {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 4px;
    flex-wrap: wrap;
}
.pd-search {
    display: flex;
    align-items: center;
    background-color: #fff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 8px 16px;
    width: 280px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
    box-sizing: border-box;
}
.pd-modal-row {
    display: flex;
    gap: 16px;
    width: 100%;
}
.pd-modal-content {
    padding: 24px;
}

/* Top section stays fixed below the Navbar; only the product list scrolls */
.top-sticky-section {
    position: sticky;
    top: calc(var(--pd-nav-bottom, 64px) - 1px);
    z-index: 30;
    background-color: #f8fafc;
    padding-top: 8px;
    box-shadow: -20px 0 0 #f8fafc, 20px 0 0 #f8fafc;
}
.top-sticky-section .pd-header {
    margin-bottom: 12px;
}
/* CategoryNav sticks right under the top section */
.pd-container .pl-sticky-header.static-mode {
    position: sticky !important;
    top: var(--pd-bar-bottom, 170px) !important;
    z-index: 25 !important;
    background: #f8fafc !important;
    box-shadow: -20px 0 0 #f8fafc, 20px 0 0 #f8fafc;
    margin-bottom: 0 !important;
}

@media (max-width: 900px) {
    .pd-drawer-open {
        padding-right: 20px; 
    }
}

@media (max-width: 600px) {
.pd-note {
        display: none;
    }
    .pd-container {
        padding-left: 12px;
        padding-right: 12px;
    }
    .pd-drawer-open, .pd-drawer-closed {
        padding-right: 12px;
    }
    .pd-controls {
        width: 100%;
        justify-content: space-between;
    }
    .pd-search {
        width: 100%;
        flex: 1;
    }
    .pd-add-btn, .pd-download-btn {
        width: 100%;
        justify-content: center;
    }
    .pd-modal-row {
        flex-direction: column;
        gap: 12px;
    }
    .pd-modal-content {
        padding: 16px;
    }
}
`;

export default function Productdetails() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [productTypesList, setProductTypesList] = useState<any[]>([]);

    // Product List State
    const [products, setProducts] = useState<ProductPayload[]>([]);

    const [productName, setProductName] = useState("");
    const [productType, setProductType] = useState("");
    const [mrp, setMrp] = useState<number | string>("");
    const [offer, setOffer] = useState<number | string>("");
    const [netAmount, setNetAmount] = useState<number | string>("");
    const [stockDate, setStockDate] = useState("");
    const [productDescription, setProductDescription] = useState("");

    const [editingProduct, setEditingProduct] = useState<ProductPayload | null>(null);
    const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [fullImagePreview, setFullImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // ==========================================
    // PDF DOWNLOAD & PRINT LOGIC (TRIMMED LOGO & FOOTER LINE)
    // ==========================================
    const handleDownloadPDF = () => {
        // Open the new tab right on click so the browser does not block it for printing
        const printWindow = window.open("", "_blank");
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 14;

        const img = new Image();
        img.src = logo;

        const renderPDFContent = () => {
            // ---------- Header (Logo Trimming Logic) ----------
            const getTrimmedLogo = (): { data: string; ratio: number } | null => {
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
                } catch (e) {
                    return null;
                }
            };

            const trimmedLogo = getTrimmedLogo();
            const logoH = 30; // Standard height for the logo
            const logoW = trimmedLogo ? logoH * trimmedLogo.ratio : logoH;
            const headerTop = 10;
            const headerBottom = headerTop + logoH + 4;

            try {
                if (trimmedLogo) { doc.addImage(trimmedLogo.data, "PNG", margin, headerTop, logoW, logoH); }
                else { doc.addImage(img, "PNG", margin, headerTop, logoW, logoH); }
            } catch (error) { console.error("Logo failed"); }

            const textX = margin + logoW + 6;

            // Header Title
            doc.setFontSize(26);
            doc.setTextColor(11, 36, 71);
            doc.setFont("helvetica", "bold");
            doc.text("Leo Royal Crackers", textX, headerTop + 14);

            // Subtitle
            doc.setFontSize(11);
            doc.setTextColor(234, 88, 12);
            doc.setFont("helvetica", "normal");
            doc.text("Sparkle more, spend less", textX, headerTop + 22);

            // Right side 
            doc.setFontSize(18);
            doc.setTextColor(11, 36, 71);
            doc.setFont("helvetica", "bold");
            doc.text("PRICE LIST", pageWidth - margin, headerTop + 14, { align: "right" });

            const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            doc.setFontSize(10);
            doc.setTextColor(100, 116, 139);
            doc.setFont("helvetica", "normal");
            doc.text(`Date: ${today}`, pageWidth - margin, headerTop + 22, { align: "right" });

            // Line separator
            doc.setDrawColor(234, 88, 12);
            doc.setLineWidth(1.2);
            doc.line(margin, headerBottom, pageWidth - margin, headerBottom);

            // ---------- Prepare Table Data ----------
            const tableColumn = ["S.No", "Product Type", "Product Name", "MRP (Rs)", "Offer (%)", "Net Price (Rs)"];
            const tableRows: any[] = [];

            const sortedProducts = [...products].sort((a, b) =>
                (a.product_type || "").localeCompare(b.product_type || "")
            );

            sortedProducts.forEach((product, index) => {
                const rowData = [
                    index + 1,
                    product.product_type || "-",
                    product.product_name || "-",
                    product.mrp_price || "0.00",
                    product.offers ? `${product.offers}%` : "0%",
                    product.net_amount || "0.00"
                ];
                tableRows.push(rowData);
            });

            // Generate Table 
            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: headerBottom + 6,
                theme: 'grid',
                headStyles: { fillColor: [11, 36, 71], textColor: 255, fontSize: 10, fontStyle: 'bold' },
                styles: { fontSize: 9, cellPadding: 3 },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                columnStyles: {
                    0: { cellWidth: 15, halign: 'center' },
                    3: { halign: 'right' },
                    4: { halign: 'center' },
                    5: { halign: 'right', fontStyle: 'bold' }
                },
                margin: { bottom: 22 } // Space for footer
            });

            // ---------- Footer: line, text on the left, page number on the right ----------
            const totalPages = (doc.internal as any).getNumberOfPages();
            for (let p = 1; p <= totalPages; p++) {
                doc.setPage(p);
                doc.setDrawColor(226, 232, 240); // Light gray line
                doc.setLineWidth(0.3);
                doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(8.5);
                doc.setTextColor(100, 116, 139);
                doc.text("Thank you for shopping with Leo Royal Crackers. Have a safe and Happy Diwali!", margin, pageHeight - 8.5);
                doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8.5, { align: "right" });
            }

            // ---------- Print & Download ----------
            doc.autoPrint();
            const url = doc.output("bloburl").toString();
            if (printWindow) {
                printWindow.location.href = url;
            } else if (!window.open(url, "_blank")) {
                doc.save(`Leo_Crackers_PriceList.pdf`);
            }
            // Uncomment the next line if you still want to force download the PDF in addition to printing
            // doc.save(`Leo_Crackers_PriceList.pdf`);
        };

        img.onload = renderPDFContent;
        img.onerror = renderPDFContent; // Run anyway if logo fails to load
    };
    // ==========================================
    const loadProductTypes = async () => {
        try {
            const data = await fetchProductTypes();
            setProductTypesList(data);
        } catch (err) {
            console.error("Error fetching types:", err);
        }
    };

    useEffect(() => {
        loadProductTypes();
    }, []);

    const containerRef = useRef<HTMLDivElement>(null);
    const stickyRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const container = containerRef.current;
        const sticky = stickyRef.current;
        if (!container || !sticky) return;
        const update = () => {
            let navBottom = parseFloat(container.style.getPropertyValue("--pd-nav-bottom")) || 64;
            const topEl = document.elementFromPoint(window.innerWidth / 2, 2) as HTMLElement | null;
            if (topEl && !sticky.contains(topEl)) {
                navBottom = 64;
                let el: HTMLElement | null = topEl;
                while (el && el !== document.body) {
                    const pos = window.getComputedStyle(el).position;
                    if (pos === "fixed" || pos === "sticky") { navBottom = el.getBoundingClientRect().bottom; break; }
                    el = el.parentElement;
                }
            }
            navBottom = Math.round(navBottom);
            container.style.setProperty("--pd-nav-bottom", `${navBottom}px`);
            container.style.setProperty("--pd-bar-bottom", `${navBottom - 1 + sticky.offsetHeight}px`);
        };
        update();
        window.addEventListener("resize", update);
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
        if (ro) ro.observe(sticky);
        return () => {
            window.removeEventListener("resize", update);
            if (ro) ro.disconnect();
        };
    }, []);

    const hasSearchedRef = useRef(false);
    useEffect(() => {
        const q = searchTerm.toLowerCase().trim();
        const timer = setTimeout(() => {
            document.querySelectorAll(".pl-card.highlight").forEach((n) => n.classList.remove("highlight"));
            if (!q) {
                if (hasSearchedRef.current) {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    hasSearchedRef.current = false;
                }
                return;
            }
            hasSearchedRef.current = true;
            const match = products.find((p) =>
                (p.product_name || "").toLowerCase().includes(q) ||
                (p.product_type || "").toLowerCase().includes(q)
            );
            if (!match) return;
            const card = document.getElementById(`prod-${String(match.id ?? match.product_name)}`);
            if (!card) return;
            card.classList.add("highlight");

            const categoryButtons = document.querySelectorAll('.pl-sticky-header button, button');
            categoryButtons.forEach(btn => {
                const buttonElement = btn as HTMLButtonElement;
                const btnText = buttonElement.textContent?.toLowerCase() || "";
                const matchedCategory = (match.product_type || "").toLowerCase();

                if (matchedCategory && btnText.includes(matchedCategory)) {
                    buttonElement.click();
                }
            });

            const navBottom = parseFloat(containerRef.current?.style.getPropertyValue("--pd-nav-bottom") || "64") || 64;
            const barH = stickyRef.current?.offsetHeight || 0;
            const catH = (document.querySelector(".pd-container .pl-sticky-header") as HTMLElement | null)?.offsetHeight || 0;
            const isMobile = window.innerWidth <= 600;
            const extraOffset = isMobile ? 180 : 100;

            const top = card.getBoundingClientRect().top + window.scrollY - (navBottom + barH + catH + extraOffset);
            window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });

        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm, products]);

    const loadProducts = async () => {
        try {
            const data = await fetchProducts();
            setProducts(data);
        } catch (error) {
            console.error("Failed to load products");
        }
    };

    useEffect(() => {
        loadProducts();
    }, []);

    const handleOpenModal = () => setIsModalOpen(true);

    const handleEditProduct = (product: ProductPayload) => {
        setEditingProduct(product);
        setProductName(product.product_name || "");
        setProductType(product.product_type || "");
        setMrp(product.mrp_price ?? "");
        setOffer(product.offers ?? "");
        setStockDate(product.stock_date ? String(product.stock_date).slice(0, 10) : "");
        setProductDescription(product.product_description || "");
        setImagePreview(product.product_image || null);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingProduct(null);
        setProductName("");
        setProductType("");
        setMrp("");
        setOffer("");
        setNetAmount("");
        setStockDate("");
        setProductDescription("");
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setImagePreview(null);
        }
    };

    const handleRemoveImage = () => {
        setImagePreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    useEffect(() => {
        const mrpValue = parseFloat(mrp as string);
        if (!isNaN(mrpValue) && mrpValue > 0 && offer !== "") {
            const offerValue = parseFloat(offer as string);
            if (!isNaN(offerValue) && offerValue >= 0) {
                const discountAmount = (mrpValue * offerValue) / 100;
                const calculatedNet = mrpValue - discountAmount;
                setNetAmount(calculatedNet.toFixed(2));
            } else {
                setNetAmount("");
            }
        } else {
            setNetAmount("");
        }
    }, [mrp, offer]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const payload = {
                product_name: productName,
                product_type: productType,
                mrp_price: Number(mrp),
                offers: offer ? Number(offer) : 0,
                net_amount: Number(netAmount),
                stock_date: stockDate,
                product_image: imagePreview || "",
                product_description: productDescription
            };

            if (editingProduct && editingProduct.id) {
                await updateProduct({ ...payload, id: editingProduct.id });
                showSuccessToast("Product updated successfully.");
                handleCloseModal();
                loadProducts();
                return;
            }

            await createProduct(payload);
            showSuccessToast("Record inserted successfully.");
            handleCloseModal();
            loadProducts();
        } catch (error) {
            showErrorToast(getApiErrorMessage(error) || "Failed to save record.");
        } finally {
            setIsLoading(false);
        }
    };

    const inputStyle: React.CSSProperties = {
        width: "100%", padding: "10px", border: "1px solid #cbd5e1",
        borderRadius: "8px", fontSize: "0.95rem", boxSizing: "border-box",
        fontFamily: "'Poppins', sans-serif", outline: "none",
    };

    const labelStyle: React.CSSProperties = {
        display: "block", marginBottom: "6px", fontSize: "0.85rem",
        fontWeight: 600, color: "#334155", fontFamily: "'Poppins', sans-serif",
        whiteSpace: "nowrap",
    };

    return (
        <>
            <style>{responsiveCss}</style>
            <div style={{ minHeight: "100vh", backgroundColor: "#f8fafc", fontFamily: "'Poppins', sans-serif" }}>
                <Navbar />

                <div ref={containerRef} className={`pd-container ${cartDrawerOpen ? "pd-drawer-open" : "pd-drawer-closed"}`}>
                    <div ref={stickyRef} className="top-sticky-section">
                        <div className="pd-header">
                            <div className="pd-note">
                                <span style={{ fontWeight: 700, color: "#ea580c" }}>Note: </span>
                                You can easily Add, Edit, and Delete products here.
                                Ensure all product details and pricing are entered accurately.<br />
                            </div>

                            <div className="pd-controls">
                                {/* NEW DOWNLOAD PDF BUTTON */}
                                <button
                                    className="pd-download-btn"
                                    onClick={handleDownloadPDF}
                                    style={{
                                        display: "flex", alignItems: "center", gap: "6px", backgroundColor: "#fff", color: "#1e293b",
                                        border: "1px solid #cbd5e1", padding: "9px 18px", borderRadius: "8px", fontSize: "0.9rem", fontWeight: 600,
                                        cursor: "pointer", boxShadow: "0 2px 4px rgba(0,0,0,0.02)", transition: "all 0.2s ease", whiteSpace: "nowrap"
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; e.currentTarget.style.borderColor = "#94a3b8"; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#fff"; e.currentTarget.style.borderColor = "#cbd5e1"; }}
                                >
                                    <FileDownloadIcon style={{ fontSize: "20px", color: "#ea580c" }} />
                                    Product List
                                </button>

                                <div className="pd-search">
                                    <SearchIcon style={{ color: "#94a3b8", fontSize: "20px" }} />
                                    <input
                                        type="text" placeholder="Search products..." value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        style={{ border: "none", outline: "none", marginLeft: "10px", width: "100%", fontSize: "0.9rem", fontFamily: "'Poppins', sans-serif" }}
                                    />
                                </div>

                                <button
                                    className="pd-add-btn"
                                    onClick={handleOpenModal}
                                    style={{
                                        display: "flex", alignItems: "center", gap: "6px", backgroundColor: "#ea580c", color: "#fff",
                                        border: "none", padding: "9px 18px", borderRadius: "8px", fontSize: "0.9rem", fontWeight: 600,
                                        cursor: "pointer", boxShadow: "0 4px 10px rgba(234, 88, 12, 0.3)", transition: "all 0.2s ease", whiteSpace: "nowrap"
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#c2410c"}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#ea580c"}
                                >
                                    <AddIcon style={{ fontSize: "18px" }} />
                                    Add Product
                                </button>
                            </div>
                        </div>
                    </div>

                    <ProductList products={products} onEdit={handleEditProduct} onCartDrawerChange={setCartDrawerOpen} />
                </div>

                {isModalOpen && (
                    <div style={{
                        position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
                        backgroundColor: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)", display: "flex",
                        justifyContent: "center", alignItems: "center", zIndex: 1200, padding: "16px", boxSizing: "border-box"
                    }}>
                        <div style={{
                            backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: "750px",
                            maxHeight: "90vh", overflowY: "auto", boxShadow: "0 10px 25px rgba(0,0,0,0.2)", position: "relative"
                        }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", borderBottom: "1px solid #e2e8f0" }}>
                                <h2 style={{ margin: 0, color: "#1e293b", fontSize: "1.25rem" }}>{editingProduct ? "Edit Product" : "Add New Product"}</h2>
                                <button type="button" onClick={handleCloseModal} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", display: "flex", padding: 0 }}>
                                    <CloseIcon />
                                </button>
                            </div>
                            <form onSubmit={handleSubmit} className="pd-modal-content" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                <div className="pd-modal-row">
                                    <ProductTypeSelect value={productType} onChange={setProductType} />
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>Product Name</label>
                                        <input
                                            type="text"
                                            placeholder="Enter product name"
                                            required
                                            style={inputStyle}
                                            value={productName}
                                            onChange={(e) => setProductName(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="pd-modal-row">
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>MRP Price (₹)</label>
                                        <input type="number" step="0.01" placeholder="0.00" required min="0" style={inputStyle}
                                            value={mrp} onChange={(e) => setMrp(e.target.value)} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>Offers (%)</label>
                                        <input type="number" step="0.01" placeholder="e.g. 10.5" min="0" max="100" style={inputStyle}
                                            value={offer} onChange={(e) => setOffer(e.target.value)} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>
                                            Net Amount (₹) <span style={{ color: "#ea580c", fontSize: "0.75rem", fontWeight: "normal" }}>(Auto)</span>
                                        </label>
                                        <input type="number" step="0.01" placeholder="Selling price" required
                                            style={{ ...inputStyle, backgroundColor: "#f1f5f9", cursor: "not-allowed", fontWeight: "bold", color: "#0f172a" }}
                                            value={netAmount} readOnly />
                                    </div>
                                </div>
                                <div>
                                    <label style={labelStyle}>Stock Date</label>
                                    <input
                                        type="date"
                                        required
                                        style={inputStyle}
                                        value={stockDate}
                                        onChange={(e) => setStockDate(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Product Image</label>
                                    <input type="file" accept="image/*" onChange={handleImageChange} ref={fileInputRef} style={{ ...inputStyle, padding: "8px" }} />

                                    {imagePreview && (
                                        <div style={{
                                            marginTop: "16px", position: "relative", display: "inline-block", padding: "36px 16px 16px 16px",
                                            backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "12px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                                            maxWidth: "100%", boxSizing: "border-box"
                                        }}>
                                            <button
                                                type="button" onClick={handleRemoveImage} title="Remove image"
                                                style={{
                                                    position: "absolute", top: "8px", right: "8px", backgroundColor: "#ef4444", color: "#fff",
                                                    border: "none", borderRadius: "50%", width: "28px", height: "28px", display: "flex", alignItems: "center", justifyContent: "center",
                                                    cursor: "pointer", boxShadow: "0 2px 4px rgba(0,0,0,0.15)", transition: "background 0.2s"
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#dc2626"}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#ef4444"}
                                            >
                                                <DeleteIcon style={{ fontSize: "16px" }} />
                                            </button>
                                            <img
                                                src={imagePreview} alt="Preview" title="Double click for full preview"
                                                onDoubleClick={() => setFullImagePreview(imagePreview)}
                                                style={{ maxWidth: "100%", maxHeight: "160px", borderRadius: "6px", cursor: "pointer", display: "block", objectFit: "contain" }}
                                            />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label style={labelStyle}>Product Description</label>
                                    <textarea
                                        rows={3}
                                        placeholder="Write details about the product..."
                                        style={{ ...inputStyle, resize: "vertical" }}
                                        value={productDescription}
                                        onChange={(e) => setProductDescription(e.target.value)}
                                    ></textarea>
                                </div>
                                <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "10px" }}>
                                    <button type="button" onClick={handleCloseModal} disabled={isLoading} style={{
                                        padding: "10px 20px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#fff",
                                        color: "#475569", fontWeight: 600, cursor: isLoading ? "not-allowed" : "pointer", fontFamily: "'Poppins', sans-serif"
                                    }}>
                                        Cancel
                                    </button>
                                    <button type="submit" disabled={isLoading} style={{
                                        padding: "10px 24px", borderRadius: "8px", border: "none", backgroundColor: isLoading ? "#fdba74" : "#ea580c",
                                        color: "#fff", fontWeight: 600, cursor: isLoading ? "not-allowed" : "pointer", fontFamily: "'Poppins', sans-serif"
                                    }}>
                                        {isLoading ? "Saving..." : "Save Product"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Full Image Preview Modal */}
                {fullImagePreview && (
                    <div
                        onClick={() => setFullImagePreview(null)}
                        style={{
                            position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
                            backgroundColor: "rgba(0, 0, 0, 0.85)", backdropFilter: "blur(5px)", display: "flex", justifyContent: "center", alignItems: "center",
                            zIndex: 1500, cursor: "zoom-out", padding: "16px", boxSizing: "border-box"
                        }}
                    >
                        <img src={fullImagePreview} alt="Full Preview" style={{ maxWidth: "90%", maxHeight: "90%", borderRadius: "12px", boxShadow: "0 4px 25px rgba(0,0,0,0.5)", objectFit: "contain" }} />
                        <button
                            type="button" onClick={() => setFullImagePreview(null)}
                            style={{
                                position: "absolute", top: "20px", right: "20px", background: "rgba(255, 255, 255, 0.2)", border: "none", color: "#fff",
                                borderRadius: "50%", width: "45px", height: "45px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "background 0.2s"
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255, 255, 255, 0.3)"}
                            onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)"}
                        >
                            <CloseIcon style={{ fontSize: "28px" }} />
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}