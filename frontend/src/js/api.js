
import { getToken, clearSession } from "./auth.js";
import { getAccessToken } from "../lib/authToken.js";

export const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function apiRequest(endpoint, options = {}) {
    const token = await getAccessToken() || getToken();

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (response.status === 401) {
        clearSession();
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

export async function checkServer() {
    try {
        const response = await fetch(`${API_URL}/health`);

        if (!response.ok) {
            throw new Error("Backend request failed");
        }

        return await response.json();

    } catch (error) {
        console.error("Backend connection error:", error);

        return {
            success: false,
            message: "Backend connection unavailable"
        };
    }
}
