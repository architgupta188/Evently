import { apiRequest } from "./api";
import type { User } from "../types/domain";

interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

interface ApiTokenResponse {
  access_token: string;
  token_type: string;
  user: ApiUser;
}

export interface AuthSession {
  accessToken: string;
  user: User;
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthSession> {
  const data = await apiRequest<ApiTokenResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
  return { accessToken: data.access_token, user: data.user };
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthSession> {
  const data = await apiRequest<ApiTokenResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return { accessToken: data.access_token, user: data.user };
}

export async function fetchCurrentUser(token: string): Promise<User> {
  return apiRequest<ApiUser>("/api/auth/me", { token });
}
