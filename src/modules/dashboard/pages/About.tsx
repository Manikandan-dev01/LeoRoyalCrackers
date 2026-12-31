import React from "react";
import { Box, Typography, Button, Chip, Paper } from "@mui/material";
import Navbar from "../components/Navbar";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import VerifiedIcon from "@mui/icons-material/Verified";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import StorefrontIcon from "@mui/icons-material/Storefront";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ShieldIcon from "@mui/icons-material/Shield";
import CelebrationIcon from "@mui/icons-material/Celebration";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import PaymentsIcon from "@mui/icons-material/Payments";

// Keep these in sync with CartDrawer.tsx
const WHATSAPP_NUMBER = "919361463782";
const MIN_ORDER = 3000;
const FREE_HANDLING_ABOVE = 5000;

const BRAND = "#ea580c";
const DARK = "#0f172a";

const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const highlights = [
    { value: "Up to 90% OFF", label: "On all crackers" },
    { value: formatINR(MIN_ORDER), label: "Minimum order" },
    { value: "Free handling", label: `Above ${formatINR(FREE_HANDLING_ABOVE)}` },
    { value: "WhatsApp", label: "Quick order & support" },
];

const features = [
    {
        icon: <LocalOfferIcon />,
        title: "Factory-direct prices",
        text: "Sparkle more, spend less. Big discounts on every product, with MRP and your price shown side by side.",
    },
    {
        icon: <VerifiedIcon />,
        title: "Premium quality",
        text: "Carefully selected crackers from Sattur, so your celebration is bright, loud and safe.",
    },
    {
        icon: <Inventory2Icon />,
        title: "Combo offers",
        text: "Ready-made combo packs that fit your budget. Pick an amount and get a pack full of crackers.",
    },
    {
        icon: <LocalShippingIcon />,
        title: "Packed & sent by courier",
        text: "Your order is packed with care and dispatched by courier. We message you on WhatsApp once it is on the way.",
    },
];

const steps = [
    { icon: <StorefrontIcon />, title: "Browse", text: "Choose crackers by category or search by name." },
    { icon: <ShoppingCartIcon />, title: "Add to bill", text: `Add items to your bill. Minimum order is ${formatINR(MIN_ORDER)}.` },
    { icon: <WhatsAppIcon />, title: "Send on WhatsApp", text: "Enter your details and place the order on WhatsApp." },
    { icon: <PaymentsIcon />, title: "Pay & receive", text: "We confirm your payment, pack the order and dispatch it to you." },
];

const handlingFees = [
    { region: "Tamil Nadu, Puducherry", fee: 150 },
    { region: "Kerala, Karnataka, Andhra Pradesh, Telangana", fee: 250 },
    { region: "Other states", fee: 400 },
    { region: "North-East states, J&K, Ladakh, Islands", fee: 600 },
];

const safetyTips = [
    "Light crackers outdoors, in an open area, away from houses and dry leaves.",
    "Keep a bucket of water or sand nearby.",
    "Children should always be supervised by an adult.",
    "Never relight a cracker that has not burst. Pour water on it.",
    "Wear cotton clothes and keep your distance after lighting.",
];

const sectionTitleSx = {
    fontWeight: 800,
    color: DARK,
    fontSize: { xs: "1.35rem", sm: "1.7rem" },
    letterSpacing: "-0.01em",
    textAlign: "center" as const,
};

const sectionSubSx = {
    color: "#64748b",
    textAlign: "center" as const,
    mt: 0.8,
    mb: 4,
    fontSize: { xs: "0.88rem", sm: "0.95rem" },
};

const About: React.FC = () => {
    const openWhatsApp = () => {
        const msg = "Hi Leo Royal Crackers, I would like to know more about your crackers.";
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    };

    return (
        <Box sx={{ bgcolor: "#f8fafc", minHeight: "100vh", fontFamily: "'Poppins', sans-serif", pt: "60px" }}>
            <Navbar />
            {/* Hero */}
            <Box
                sx={{
                    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #7c2d12 100%)",
                    color: "#fff",
                    textAlign: "center",
                    px: { xs: 2, sm: 4 },
                    py: { xs: 6, sm: 9 },
                    position: "relative",
                    overflow: "hidden",
                }}
            >
                <Box sx={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", bgcolor: "rgba(251, 146, 60, 0.18)" }} />
                <Box sx={{ position: "absolute", bottom: -80, left: -50, width: 240, height: 240, borderRadius: "50%", bgcolor: "rgba(234, 88, 12, 0.18)" }} />

                <Box sx={{ position: "relative", maxWidth: 760, mx: "auto" }}>
                    <Chip
                        icon={<CelebrationIcon sx={{ color: "#fb923c !important" }} />}
                        label="Happy Diwali from Sattur"
                        sx={{ bgcolor: "rgba(255,255,255,0.1)", color: "#fed7aa", fontWeight: 600, mb: 2.5, border: "1px solid rgba(255,255,255,0.15)" }}
                    />
                    <Typography sx={{ fontWeight: 800, fontSize: { xs: "2rem", sm: "3rem" }, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
                        About <Box component="span" sx={{ color: "#fb923c", fontStyle: "italic" }}>Leo Royal Crackers</Box>
                    </Typography>
                    <Typography sx={{ mt: 1.5, fontSize: { xs: "1rem", sm: "1.2rem" }, color: "#cbd5e1", fontStyle: "italic" }}>
                        Sparkle more, spend less
                    </Typography>
                    <Typography sx={{ mt: 2.5, color: "#e2e8f0", fontSize: { xs: "0.92rem", sm: "1.02rem" }, lineHeight: 1.8 }}>
                        We bring premium quality crackers from Sattur straight to your doorstep at honest, discounted prices,
                        so every family can celebrate Diwali and every special day with joy.
                    </Typography>
                </Box>
            </Box>

            {/* Highlights strip */}
            <Box sx={{ maxWidth: 1100, mx: "auto", px: { xs: 2, sm: 3 }, mt: { xs: -3, sm: -4 }, position: "relative" }}>
                <Paper
                    sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" },
                        borderRadius: "18px",
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 12px 34px rgba(15, 23, 42, 0.1)",
                        overflow: "hidden",
                    }}
                >
                    {highlights.map((h, i) => (
                        <Box
                            key={h.label}
                            sx={{
                                p: { xs: 2, sm: 2.8 },
                                textAlign: "center",
                                borderRight: { md: i < highlights.length - 1 ? "1px solid #f1f5f9" : "none" },
                                borderBottom: { xs: i < 2 ? "1px solid #f1f5f9" : "none", md: "none" },
                            }}
                        >
                            <Typography sx={{ fontWeight: 800, color: BRAND, fontSize: { xs: "1.05rem", sm: "1.3rem" } }}>{h.value}</Typography>
                            <Typography sx={{ color: "#64748b", fontSize: { xs: "0.74rem", sm: "0.84rem" }, mt: 0.3 }}>{h.label}</Typography>
                        </Box>
                    ))}
                </Paper>
            </Box>

            <Box sx={{ maxWidth: 1100, mx: "auto", px: { xs: 2, sm: 3 }, py: { xs: 5, sm: 8 }, display: "flex", flexDirection: "column", gap: { xs: 6, sm: 9 } }}>
                {/* Our story */}
                <Box>
                    <Typography sx={sectionTitleSx}>Our story</Typography>
                    <Typography sx={sectionSubSx}>Made in Sattur, shared with the world</Typography>
                    <Paper
                        sx={{
                            p: { xs: 2.5, sm: 4 },
                            borderRadius: "20px",
                            border: "1px solid #e2e8f0",
                            boxShadow: "0 6px 24px rgba(15, 23, 42, 0.05)",
                            maxWidth: 860,
                            mx: "auto",
                        }}
                    >
                        <Typography sx={{ color: "#334155", lineHeight: 1.9, fontSize: { xs: "0.92rem", sm: "1rem" } }}>
                            Sattur is known across India as the home of fireworks, and that is where Leo Royal Crackers begins.
                            We believe celebrations should not be expensive, so we keep our prices low and our quality high.
                            Every product on our site shows the MRP and your discounted price clearly, so you always know how much you save.
                        </Typography>
                        <Typography sx={{ color: "#334155", lineHeight: 1.9, mt: 2, fontSize: { xs: "0.92rem", sm: "1rem" } }}>
                            Ordering is simple: pick your crackers, send the bill on WhatsApp, and we take care of the rest.
                            Our team packs each order carefully and sends it by courier, and we keep you updated on WhatsApp all the way.
                        </Typography>
                    </Paper>
                </Box>

                {/* Why choose us */}
                <Box>
                    <Typography sx={sectionTitleSx}>Why choose us</Typography>
                    <Typography sx={sectionSubSx}>Everything you need for a bright celebration</Typography>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2.5 }}>
                        {features.map((f) => (
                            <Paper
                                key={f.title}
                                sx={{
                                    p: 3,
                                    borderRadius: "18px",
                                    border: "1px solid #e2e8f0",
                                    boxShadow: "0 4px 18px rgba(15, 23, 42, 0.04)",
                                    transition: "all 0.2s ease",
                                    "&:hover": { transform: "translateY(-4px)", borderColor: "#fdba74", boxShadow: "0 14px 30px rgba(234, 88, 12, 0.12)" },
                                }}
                            >
                                <Box sx={{ width: 48, height: 48, borderRadius: "14px", bgcolor: "#fff7ed", color: BRAND, display: "flex", alignItems: "center", justifyContent: "center", mb: 2 }}>
                                    {f.icon}
                                </Box>
                                <Typography sx={{ fontWeight: 700, color: DARK, fontSize: "1rem", mb: 0.8 }}>{f.title}</Typography>
                                <Typography sx={{ color: "#64748b", fontSize: "0.86rem", lineHeight: 1.7 }}>{f.text}</Typography>
                            </Paper>
                        ))}
                    </Box>
                </Box>

                {/* How to order */}
                <Box>
                    <Typography sx={sectionTitleSx}>How to order</Typography>
                    <Typography sx={sectionSubSx}>Four easy steps</Typography>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2.5 }}>
                        {steps.map((st, i) => (
                            <Box key={st.title} sx={{ textAlign: "center", position: "relative", px: 1 }}>
                                <Box sx={{ position: "relative", width: 64, height: 64, mx: "auto", mb: 1.8 }}>
                                    <Box sx={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg, #ffa726 0%, #ea580c 100%)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 20px rgba(234, 88, 12, 0.3)" }}>
                                        {st.icon}
                                    </Box>
                                    <Box sx={{ position: "absolute", top: -4, right: -6, width: 24, height: 24, borderRadius: "50%", bgcolor: DARK, color: "#fff", fontSize: "0.72rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #f8fafc" }}>
                                        {i + 1}
                                    </Box>
                                </Box>
                                <Typography sx={{ fontWeight: 700, color: DARK, mb: 0.5 }}>{st.title}</Typography>
                                <Typography sx={{ color: "#64748b", fontSize: "0.85rem", lineHeight: 1.65 }}>{st.text}</Typography>
                            </Box>
                        ))}
                    </Box>
                </Box>

                {/* Handling fee */}
                <Box>
                    <Typography sx={sectionTitleSx}>Delivery & handling fee</Typography>
                    <Typography sx={sectionSubSx}>
                        Handling fee depends on your state. It is free when your net total is above {formatINR(FREE_HANDLING_ABOVE)}.
                    </Typography>
                    <Paper sx={{ maxWidth: 680, mx: "auto", borderRadius: "18px", border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 6px 24px rgba(15, 23, 42, 0.05)" }}>
                        {handlingFees.map((row, i) => (
                            <Box
                                key={row.region}
                                sx={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 2,
                                    px: { xs: 2, sm: 3 },
                                    py: 1.8,
                                    borderTop: i === 0 ? "none" : "1px solid #f1f5f9",
                                    bgcolor: i % 2 ? "#f8fafc" : "#fff",
                                }}
                            >
                                <Typography sx={{ color: "#334155", fontSize: { xs: "0.85rem", sm: "0.94rem" }, fontWeight: 500 }}>{row.region}</Typography>
                                <Typography sx={{ color: BRAND, fontWeight: 800, whiteSpace: "nowrap" }}>{formatINR(row.fee)}</Typography>
                            </Box>
                        ))}
                        <Box sx={{ px: { xs: 2, sm: 3 }, py: 1.8, bgcolor: "#f0fdf4", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, borderTop: "1px solid #bbf7d0" }}>
                            <Typography sx={{ color: "#15803d", fontWeight: 600, fontSize: { xs: "0.85rem", sm: "0.94rem" } }}>Net total above {formatINR(FREE_HANDLING_ABOVE)}</Typography>
                            <Typography sx={{ color: "#16a34a", fontWeight: 800 }}>FREE</Typography>
                        </Box>
                    </Paper>
                </Box>

                {/* Safety */}
                <Box>
                    <Typography sx={sectionTitleSx}>Celebrate safely</Typography>
                    <Typography sx={sectionSubSx}>A few simple rules keep the festival happy for everyone</Typography>
                    <Paper sx={{ maxWidth: 760, mx: "auto", p: { xs: 2.5, sm: 3.5 }, borderRadius: "20px", border: "1px solid #fed7aa", bgcolor: "#fffaf5" }}>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.6 }}>
                            {safetyTips.map((tip) => (
                                <Box key={tip} sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                                    <ShieldIcon sx={{ color: BRAND, fontSize: 22, mt: "2px", flexShrink: 0 }} />
                                    <Typography sx={{ color: "#334155", fontSize: { xs: "0.88rem", sm: "0.95rem" }, lineHeight: 1.7 }}>{tip}</Typography>
                                </Box>
                            ))}
                        </Box>
                    </Paper>
                </Box>

                {/* Contact CTA */}
                <Box
                    sx={{
                        textAlign: "center",
                        borderRadius: "24px",
                        px: { xs: 2.5, sm: 6 },
                        py: { xs: 4.5, sm: 6 },
                        color: "#fff",
                        background: "linear-gradient(135deg, #ffa726 0%, #ea580c 100%)",
                        boxShadow: "0 18px 40px rgba(234, 88, 12, 0.3)",
                    }}
                >
                    <Typography sx={{ fontWeight: 800, fontSize: { xs: "1.35rem", sm: "1.8rem" } }}>Have a question? Chat with us</Typography>
                    <Typography sx={{ mt: 1, opacity: 0.95, fontSize: { xs: "0.9rem", sm: "1rem" } }}>
                        Need help choosing crackers or a combo pack? We are one message away.
                    </Typography>
                    <Button
                        onClick={openWhatsApp}
                        startIcon={<WhatsAppIcon />}
                        variant="contained"
                        sx={{
                            mt: 3,
                            bgcolor: "#fff",
                            color: BRAND,
                            fontWeight: 700,
                            textTransform: "none",
                            borderRadius: "14px",
                            px: 4,
                            py: 1.3,
                            fontSize: "1rem",
                            boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
                            "&:hover": { bgcolor: "#fff7ed", transform: "translateY(-1px)" },
                        }}
                    >
                        Chat on WhatsApp
                    </Button>
                    <Typography sx={{ mt: 1.8, fontSize: "0.85rem", opacity: 0.9 }}>+91 73392 65803</Typography>
                </Box>
            </Box>

            <Box sx={{ textAlign: "center", pb: 4, color: "#94a3b8", fontSize: "0.8rem" }}>
                Thank you for shopping with Leo Royal Crackers. Have a safe and Happy Diwali!
            </Box>
        </Box>
    );
};

export default About;
