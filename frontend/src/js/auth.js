
const TOKEN_KEY = "codetoon_token";
const USER_KEY = "codetoon_user";

import { getAccessToken } from "../lib/authToken.js";

// Save authenticated session
export function saveSession(token, user) {
    if (!token || !user) {
        throw new Error("Invalid authentication response");
    }

    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Get stored token
export function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

// Get stored user
export function getUser() {
    const user = sessionStorage.getItem(USER_KEY);

    if (!user) return null;

    try {
        return JSON.parse(user);
    } catch {
        clearSession();
        return null;
    }
}

// Check login status
export function isAuthenticated() {
    return Boolean(getToken());
}

// Clear session
export function clearSession() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
}

// Logout
export function logout() {
    clearSession();
    window.location.replace("/login.html");
}

// Protect dashboard
export async function requireAuth() {
    const token = await getAccessToken() || getToken();

    if (!token) {
        window.location.replace("/login.html");
        return null;
    }

    try {
        const response = await fetch(
            `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/auth/me`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            clearSession();
            window.location.replace("/login.html");
            return null;
        }

        const data = await response.json();

        if (!data.success || !data.user) {
            clearSession();
            window.location.replace("/login.html");
            return null;
        }

        sessionStorage.setItem(
            USER_KEY,
            JSON.stringify(data.user)
        );

        return data.user;

    } catch (error) {
        console.error("Authentication error:", error);
        return null;
    }
}
