import React, { useState, useEffect } from "react";
import Navbar from "../../dashboard/components/Navbar";

import { fetchProducts, type ProductPayload } from "../../products/services/productsApi";
import OfferBuilder from "../components/OfferBuilder";

const NAVBAR_HEIGHT = 60;

export default function AddOffers() {
    const [products, setProducts] = useState<ProductPayload[]>([]);

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const data = await fetchProducts();
                setProducts(data);
            } catch (error) {
                console.error("Failed to load products");
            }
        };
        loadProducts();
    }, []);

    return (
        <div style={{ position: "relative", minHeight: "100vh", backgroundColor: "#f8fafc", fontFamily: "'Poppins', sans-serif" }}>
            <Navbar />

            <div style={{ padding: `${NAVBAR_HEIGHT + 16}px 24px 40px` }}>
                <OfferBuilder products={products} />
            </div>
        </div>
    );
}
