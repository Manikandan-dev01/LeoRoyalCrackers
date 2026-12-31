import React from "react";
import { TextField, type TextFieldProps } from "@mui/material";

const Input: React.FC<TextFieldProps> = (props) => {
  return <TextField fullWidth variant="outlined" {...props} />;
};

export default Input;
