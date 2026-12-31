export const isRequired = (value: string): boolean => value.trim().length > 0;

export const isValidPhone = (phone: string): boolean =>
  /^[6-9]\d{9}$/.test(phone.replace(/\D/g, ""));

export const passwordsMatch = (password: string, confirmPassword: string): boolean =>
  password.length > 0 && password === confirmPassword;
