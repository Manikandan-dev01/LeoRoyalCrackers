export interface SignUpPayload {
  name: string;
  username?: string;
  email?: string;
  age?: number;
  gender?: string;
  password: string;
  confirmpassword: string;
}

export interface SignUpUser {
  id: number;
  name: string;
  age: number;
  gender: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  token?: string;
  user_details?: {
    id: number;
    name: string;
    age: number;
    gender: string;
    role?: string;
  };
}

export interface ShopAuthPayload {
  id?: number;
  ShopFlag: number; // 1 = Open, 0 = Closed
}
