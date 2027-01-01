import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

// import crs0 from "../../../assets/l1.jpeg";
import crs0 from "../../../assets/l01.png";
// import crs1 from "../../../assets/l2.jpeg";
import crs1 from "../../../assets/l02.png";
// import crs2 from "../../../assets/l3.jpeg";
import crs2 from "../../../assets/l03.png";
import ProductList from "../../products/components/ProductList";
import ProductEditModal from "../../products/components/ProductEditModal";
import { fetchProducts, type ProductPayload } from "../../products/services/productsApi";
import useIsMobile from "../../../hooks/useIsMobile";
import ContactUs from "../components/ContactUs";
import { useAuth } from "../../../context/AuthContext";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";
import LightCrackersBackground from "../../../components/LightCrackersBackground";

const NAVBAR_HEIGHT = 60;

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, logout } = useAuth();
  const isAdminRoute = location.pathname.toLowerCase().startsWith("/admin");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const isMobile = useIsMobile();
  const isCompact = useIsMobile(1024); // mobile + tablet: no arrows
  const touchStartX = useRef<number | null>(null);

  const [products, setProducts] = useState<ProductPayload[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [editingProduct, setEditingProduct] = useState<ProductPayload | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [customerData, setCustomerData] = useState<any>(() => (location.state as any)?.customerData || null);
  const [orderItems, setOrderItems] = useState<any[]>(() => (location.state as any)?.orderItems || []);

  useEffect(() => {
    if (location.state) {
      const st = location.state as any;
      if (st.customerData) setCustomerData(st.customerData);
      if (st.orderItems) setOrderItems(st.orderItems);
    }
  }, [location.state]);

  const loadProducts = async () => {
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (error) {
      console.error("Failed to load products");
      showErrorToast("Failed to load products. Please refresh.");
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Listen for navigation with editProductId (only for standalone master product edit, NOT when editing customer order)
  useEffect(() => {
    const st = location.state as any;
    if (isAdminRoute && st && !st.isEditingOrder && (st.editProductId || st.editProductName) && products.length > 0) {
      const targetId = st.editProductId;
      const targetName = st.editProductName;
      const target = products.find((p) =>
        (targetId && String(p.id) === String(targetId)) ||
        (targetName && p.product_name && p.product_name.trim().toLowerCase() === String(targetName).trim().toLowerCase())
      );
      if (target) {
        setEditingProduct(target);
        setIsEditModalOpen(true);
        window.history.replaceState({}, document.title);
      }
    }
  }, [isAdminRoute, location.state, products]);

  const handleEditProduct = (product: ProductPayload) => {
    if (!isAdminRoute) {
      // From Customer Grid -> Navigate to Admin Home with edit product ID
      navigate("/admin/home", { state: { editProductId: product.id } });
    } else {
      // Directly on Admin Home -> Open Edit Modal
      setEditingProduct(product);
      setIsEditModalOpen(true);
    }
  };

  const images = [crs0, crs1, crs2];

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % images.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [images.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % images.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  return (
    <div style={{ position: "relative", minHeight: "100vh", backgroundColor: "#fff" }}>
      <Navbar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div
        style={{
          paddingTop: `${NAVBAR_HEIGHT}px`,
          marginLeft: "0",
          width: "100%",
          transition: "margin-left 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), width 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
          boxSizing: "border-box",
        }}
      >
        {/* Carousel Section - Full width with overflow hidden to prevent horizontal scroll */}
        <div
          style={{
            padding: isCompact ? "16px 12px 28px" : "40px 80px",
            position: "relative",
            zIndex: 2,
            overflow: "hidden",
            backgroundColor: isAdminRoute ? "#fffcf7" : undefined,
          }}
        >
          {isAdminRoute && <LightCrackersBackground />}
          {!isCompact && (
            <button
              onClick={prevSlide}
              style={{
                position: "absolute",
                top: "50%",
                left: "30px",
                transform: "translateY(-50%)",
                backgroundColor: "#ea580c",
                color: "#ffffff",
                border: "none",
                boxShadow: "0 6px 16px rgba(234, 88, 12, 0.4)",
                borderRadius: "50%",
                width: "50px",
                height: "50px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 10,
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#c2410c";
                e.currentTarget.style.transform = "translateY(-50%) scale(1.1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#ea580c";
                e.currentTarget.style.transform = "translateY(-50%) scale(1)";
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
          )}
          {!isCompact && (
            <button
              onClick={nextSlide}
              style={{
                position: "absolute",
                top: "50%",
                right: "30px",
                transform: "translateY(-50%)",
                backgroundColor: "#ea580c",
                color: "#ffffff",
                border: "none",
                boxShadow: "0 6px 16px rgba(234, 88, 12, 0.4)",
                borderRadius: "50%",
                width: "50px",
                height: "50px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 10,
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#c2410c";
                e.currentTarget.style.transform = "translateY(-50%) scale(1.1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#ea580c";
                e.currentTarget.style.transform = "translateY(-50%) scale(1)";
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          )}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{
              position: "relative",
              zIndex: 1,
              width: "95%",
              margin: "0 auto",
              aspectRatio: "2.1 / 1",
              overflow: "hidden",
              borderRadius: "16px",
              backgroundColor: "#f5f5f5",
            }}
          >
            {images.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`Slide ${index}`}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "fill",
                  opacity: currentSlide === index ? 1 : 0,
                  transition: "opacity 0.8s ease-in-out",
                  zIndex: currentSlide === index ? 1 : 0,
                }}
              />
            ))}

            <div
              style={{
                position: "absolute",
                bottom: "20px",
                width: "100%",
                display: "flex",
                justifyContent: "center",
                gap: "10px",
                zIndex: 2,
              }}
            >
              {images.map((_, idx) => (
                <div
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor:
                      currentSlide === idx ? "#ea580c" : "rgba(255, 255, 255, 0.5)",
                    cursor: "pointer",
                    transition: "background-color 0.3s ease",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ProductList Container */}
        <div style={{ padding: isMobile ? "0 10px 16px" : "0 20px 20px" }}>
          <ProductList
            products={products}
            onEdit={handleEditProduct}
            onCartDrawerChange={setCartDrawerOpen}
            drawerTop={NAVBAR_HEIGHT + 16}
            customerData={customerData}
            orderItems={orderItems}
          />
        </div>
        <ContactUs />
      </div>

      {/* Admin Product Edit Modal */}
      {isAdmin && isAdminRoute && (
        <ProductEditModal
          open={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingProduct(null);
          }}
          product={editingProduct}
          onSuccess={async () => {
            await loadProducts();
            showSuccessToast("Product updated successfully!");
          }}
        />
      )}
    </div>
  );
}
