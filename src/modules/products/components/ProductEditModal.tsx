import React, { useState, useEffect, useRef } from "react";
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import ProductTypeSelect from "./ProductTypeSelect";
import { createProduct, updateProduct, getApiErrorMessage, type ProductPayload } from "../services/productsApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";

interface ProductEditModalProps {
    open: boolean;
    onClose: () => void;
    product: ProductPayload | null;
    onSuccess?: (updatedProduct?: ProductPayload) => void;
}

export default function ProductEditModal({ open, onClose, product, onSuccess }: ProductEditModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [productName, setProductName] = useState("");
    const [productType, setProductType] = useState("");
    const [mrp, setMrp] = useState<number | string>("");
    const [offer, setOffer] = useState<number | string>("");
    const [netAmount, setNetAmount] = useState<number | string>("");
    const [stockDate, setStockDate] = useState("");
    const [productDescription, setProductDescription] = useState("");
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [fullImagePreview, setFullImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const isEditMode = Boolean(product && product.id);

    useEffect(() => {
        if (open && product) {
            setProductName(product.product_name || "");
            setProductType(product.product_type || "");
            setMrp(product.mrp_price ?? "");
            setOffer(product.offers ?? "");
            setNetAmount(product.net_amount ?? "");
            setStockDate(product.stock_date ? String(product.stock_date).slice(0, 10) : "");
            setProductDescription(product.product_description || "");
            setImagePreview(product.product_image || null);
        } else if (open && !product) {
            setProductName("");
            setProductType("");
            setMrp("");
            setOffer("");
            setNetAmount("");
            setStockDate(new Date().toISOString().slice(0, 10));
            setProductDescription("");
            setImagePreview(null);
        }
    }, [open, product]);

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
        } else if (!isNaN(mrpValue) && mrpValue > 0 && (offer === "" || offer === 0 || offer === "0")) {
            setNetAmount(mrpValue.toFixed(2));
        } else {
            setNetAmount("");
        }
    }, [mrp, offer]);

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const payload: any = {
                product_name: productName,
                product_type: productType,
                mrp_price: Number(mrp),
                offers: offer ? Number(offer) : 0,
                net_amount: Number(netAmount),
                stock_date: stockDate,
                product_image: imagePreview || "",
                product_description: productDescription,
            };

            if (isEditMode && product?.id) {
                payload.id = product.id;
                await updateProduct(payload);
                showSuccessToast("Product updated successfully.");
            } else {
                await createProduct(payload);
                showSuccessToast("Product created successfully.");
            }

            if (onSuccess) {
                onSuccess(payload);
            }
            onClose();
        } catch (error) {
            showErrorToast(getApiErrorMessage(error) || (isEditMode ? "Failed to update product." : "Failed to create product."));
        } finally {
            setIsLoading(false);
        }
    };

    if (!open) return null;

    const inputStyle: React.CSSProperties = {
        width: "100%",
        padding: "10px",
        border: "1px solid #cbd5e1",
        borderRadius: "8px",
        fontSize: "0.95rem",
        boxSizing: "border-box",
        fontFamily: "'Poppins', sans-serif",
        outline: "none",
    };

    const labelStyle: React.CSSProperties = {
        display: "block",
        marginBottom: "6px",
        fontSize: "0.85rem",
        fontWeight: 600,
        color: "#334155",
        fontFamily: "'Poppins', sans-serif",
        whiteSpace: "nowrap",
    };

    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1300,
            padding: "16px",
            boxSizing: "border-box",
        }}>
            <div style={{
                backgroundColor: "#fff",
                borderRadius: "16px",
                width: "100%",
                maxWidth: "750px",
                maxHeight: "90vh",
                overflowY: "auto",
                boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
                position: "relative",
                fontFamily: "'Poppins', sans-serif",
            }}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "20px 24px",
                    borderBottom: "1px solid #e2e8f0",
                }}>
                    <h2 style={{ margin: 0, color: "#1e293b", fontSize: "1.25rem", fontWeight: 700 }}>
                        {isEditMode ? "Edit Product" : "Add New Product"}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "#64748b",
                            display: "flex",
                            padding: "4px",
                            borderRadius: "6px",
                        }}
                    >
                        <CloseIcon />
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ display: "flex", gap: "16px", width: "100%", flexWrap: "wrap" }}>
                        <div style={{ flex: 1, minWidth: "220px" }}>
                            <ProductTypeSelect value={productType} onChange={setProductType} />
                        </div>
                        <div style={{ flex: 1, minWidth: "220px" }}>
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

                    <div style={{ display: "flex", gap: "16px", width: "100%", flexWrap: "wrap" }}>
                        <div style={{ flex: 1, minWidth: "140px" }}>
                            <label style={labelStyle}>MRP Price (₹)</label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                required
                                min="0"
                                style={inputStyle}
                                value={mrp}
                                onChange={(e) => setMrp(e.target.value)}
                            />
                        </div>
                        <div style={{ flex: 1, minWidth: "140px" }}>
                            <label style={labelStyle}>Offers (%)</label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="e.g. 10.5"
                                min="0"
                                max="100"
                                style={inputStyle}
                                value={offer}
                                onChange={(e) => setOffer(e.target.value)}
                            />
                        </div>
                        <div style={{ flex: 1, minWidth: "140px" }}>
                            <label style={labelStyle}>
                                Net Amount (₹) <span style={{ color: "#ea580c", fontSize: "0.75rem", fontWeight: "normal" }}>(Auto)</span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="Selling price"
                                required
                                style={{ ...inputStyle, backgroundColor: "#f1f5f9", cursor: "not-allowed", fontWeight: "bold", color: "#0f172a" }}
                                value={netAmount}
                                readOnly
                            />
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
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            ref={fileInputRef}
                            style={{ ...inputStyle, padding: "8px" }}
                        />

                        {imagePreview && (
                            <div style={{
                                marginTop: "16px",
                                position: "relative",
                                display: "inline-block",
                                padding: "36px 16px 16px 16px",
                                backgroundColor: "#f8fafc",
                                border: "1px solid #cbd5e1",
                                borderRadius: "12px",
                                boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                                maxWidth: "100%",
                                boxSizing: "border-box",
                            }}>
                                <button
                                    type="button"
                                    onClick={handleRemoveImage}
                                    title="Remove image"
                                    style={{
                                        position: "absolute",
                                        top: "8px",
                                        right: "8px",
                                        backgroundColor: "#ef4444",
                                        color: "#fff",
                                        border: "none",
                                        borderRadius: "50%",
                                        width: "28px",
                                        height: "28px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        cursor: "pointer",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
                                        transition: "background 0.2s",
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#dc2626"}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#ef4444"}
                                >
                                    <DeleteIcon style={{ fontSize: "16px" }} />
                                </button>
                                <img
                                    src={imagePreview}
                                    alt="Preview"
                                    title="Double click for full preview"
                                    onDoubleClick={() => setFullImagePreview(imagePreview)}
                                    style={{
                                        maxWidth: "100%",
                                        maxHeight: "160px",
                                        borderRadius: "6px",
                                        cursor: "pointer",
                                        display: "block",
                                        objectFit: "contain",
                                    }}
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
                        />
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "10px" }}>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isLoading}
                            style={{
                                padding: "10px 20px",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                backgroundColor: "#fff",
                                color: "#475569",
                                fontWeight: 600,
                                cursor: isLoading ? "not-allowed" : "pointer",
                                fontFamily: "'Poppins', sans-serif",
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading}
                            style={{
                                padding: "10px 24px",
                                borderRadius: "8px",
                                border: "none",
                                backgroundColor: isLoading ? "#fdba74" : "#ea580c",
                                color: "#fff",
                                fontWeight: 600,
                                cursor: isLoading ? "not-allowed" : "pointer",
                                fontFamily: "'Poppins', sans-serif",
                                boxShadow: "0 4px 10px rgba(234, 88, 12, 0.3)",
                            }}
                        >
                            {isLoading ? "Saving..." : (isEditMode ? "Update Product" : "Save Product")}
                        </button>
                    </div>
                </form>
            </div>

            {fullImagePreview && (
                <div
                    onClick={() => setFullImagePreview(null)}
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
                        backgroundColor: "rgba(0, 0, 0, 0.85)",
                        backdropFilter: "blur(5px)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        zIndex: 1600,
                        cursor: "zoom-out",
                        padding: "16px",
                        boxSizing: "border-box",
                    }}
                >
                    <img
                        src={fullImagePreview}
                        alt="Full Preview"
                        style={{
                            maxWidth: "90%",
                            maxHeight: "90%",
                            borderRadius: "12px",
                            boxShadow: "0 4px 25px rgba(0,0,0,0.5)",
                            objectFit: "contain",
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => setFullImagePreview(null)}
                        style={{
                            position: "absolute",
                            top: "20px",
                            right: "20px",
                            background: "rgba(255, 255, 255, 0.2)",
                            border: "none",
                            color: "#fff",
                            borderRadius: "50%",
                            width: "45px",
                            height: "45px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            transition: "background 0.2s",
                        }}
                    >
                        <CloseIcon style={{ fontSize: "28px" }} />
                    </button>
                </div>
            )}
        </div>
    );
}
