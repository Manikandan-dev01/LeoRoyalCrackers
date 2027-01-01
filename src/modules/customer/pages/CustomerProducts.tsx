import React, { useEffect, useState } from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import Navbar from "../../dashboard/components/Navbar";
import ProductList from "../../products/components/ProductList";
import { fetchProducts, type ProductPayload } from "../../products/services/productsApi";
import useIsMobile from "../../../hooks/useIsMobile";
import { showErrorToast } from "../../../utils/toast";

const NAVBAR_HEIGHT = 60;

const CustomerProducts: React.FC = () => {
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [products, setProducts] = useState<ProductPayload[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchProducts();
        if (active) setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load products", err);
        showErrorToast("Failed to load products. Please refresh.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Box sx={{ position: "relative", minHeight: "100vh", backgroundColor: "#fff" }}>
      <Navbar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <Box sx={{ pt: `${NAVBAR_HEIGHT + 24}px`, px: isMobile ? "10px" : "20px", pb: "24px" }}>
        {loading ? (
          <Box
            sx={{
              py: 12,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
            }}
          >
            <CircularProgress sx={{ color: "#ea580c" }} />
            <Typography sx={{ color: "#64748b", fontFamily: "'Poppins', sans-serif" }}>
              Loading products...
            </Typography>
          </Box>
        ) : (
          <ProductList products={products} drawerTop={NAVBAR_HEIGHT + 16} readOnly />
        )}
      </Box>
    </Box>
  );
};

export default CustomerProducts;
