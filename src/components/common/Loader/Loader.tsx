import React from "react";
import { Box, CircularProgress, Typography } from "@mui/material";

interface LoaderProps {
  message?: string;
  fullScreen?: boolean;
}

const Loader: React.FC<LoaderProps> = ({ message = "Loading...", fullScreen = false }) => {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1.5,
        minHeight: fullScreen ? "100vh" : "180px",
        width: "100%",
      }}
    >
      <CircularProgress size={34} sx={{ color: "#ea580c" }} />
      {message && (
        <Typography sx={{ fontSize: "0.88rem", color: "#64748b", fontWeight: 500 }}>
          {message}
        </Typography>
      )}
    </Box>
  );
};

export default Loader;
