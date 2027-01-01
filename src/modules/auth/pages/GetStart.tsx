import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box } from "@mui/material";
import { motion } from "framer-motion";

import bgImage from "../../../assets/getScreen.png";

const GetStart: React.FC = () => {
   const navigate = useNavigate();
  const [isExiting, setIsExiting] = useState(false);

  const handleImageClick = () => {
    setIsExiting(true); // Animation start panna state-a true aakurom

    // Animation 0.6 seconds edukum, so 600ms wait panni navigate panrom
    setTimeout(() => {
      navigate("/signup");
    }, 600);
  };

  return (
  <Box
    sx={{
      position: "fixed",
      top: 0,
      left: 0,
      width: "100vw",
      height: "100vh",
      margin: 0,
      padding: 0,
      overflow: "hidden",
    }}
  >
    <motion.img
      src={bgImage}
      alt="Happy Diwali"
      onClick={() => navigate("/signup")}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.7 }}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: "center",
        margin: 0,
        padding: 0,
        cursor: "pointer",
      }}
    />
  </Box>
);
};

export default GetStart;
