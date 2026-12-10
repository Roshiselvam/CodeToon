
import { apiRequest } from "./api.js";

import {
    saveSession,
    isAuthenticated
} from "./auth.js";

const loginForm = document.getElementById("loginForm");

const loginButton = document.getElementById("loginButton");

const loginMessage = document.getElementById("loginMessage");


// If already logged in, open dashboard
if (isAuthenticated()) {
    window.location.replace("/dashboard.html");
}


// Display status messages
function showMessage(message, type = "error") {

    loginMessage.textContent = message;

    loginMessage.className = `auth-message ${type}`;

}


// Password visibility toggle
document.querySelectorAll(".toggle-password").forEach(button => {

    button.addEventListener("click", () => {

        const targetId = button.dataset.target;

        const passwordInput = document.getElementById(targetId);

        if (passwordInput.type === "password") {

            passwordInput.type = "text";

            button.textContent = "Hide";

        } else {

            passwordInput.type = "password";

            button.textContent = "Show";

        }

    });

});


// Login form submission
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    loginMessage.className = "auth-message";

    loginMessage.textContent = "";


    const email = document
        .getElementById("email")
        .value
        .trim()
        .toLowerCase();

    const password = document
        .getElementById("password")
        .value;


    // Basic validation
    if (!email || !password) {

        showMessage("Please enter your email and password.");

        return;

    }

    if (password.length > 72) {

        showMessage("Password cannot exceed 72 characters.");

        return;

    }


    try {

        loginButton.disabled = true;

        loginButton.textContent = "Signing In...";


        // Connect to Express backend
        const data = await apiRequest("/auth/login", {

            method: "POST",

            body: JSON.stringify({
                email,
                password
            })

        });


        if (!data.success || !data.token || !data.user) {

            throw new Error(
                data.message || "Login failed."
            );

        }


        // Save JWT and user details
        saveSession(data.token, data.user);


        showMessage(
            "Login successful! Redirecting...",
            "success"
        );


        // Open dashboard
        window.location.replace("/dashboard.html");


    } catch (error) {

        console.error("Login error:", error);

        showMessage(
            error.message || "Unable to login. Please try again."
        );

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "Sign In";

    }

});
