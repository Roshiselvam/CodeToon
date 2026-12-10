
import { apiRequest } from "./api.js";
import { saveSession, isAuthenticated } from "./auth.js";

const signupForm = document.getElementById("signupForm");

const signupButton = document.getElementById("signupButton");

const signupMessage = document.getElementById("signupMessage");

// If already logged in, open dashboard
if (isAuthenticated()) {
    window.location.replace("/dashboard.html");
}

// Display messages
function showMessage(message, type = "error") {
    signupMessage.textContent = message;
    signupMessage.className = `auth-message ${type}`;
}

// Password visibility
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

// Registration form submission
signupForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    signupMessage.className = "auth-message";
    signupMessage.textContent = "";

    const fullName = document
        .getElementById("fullName")
        .value.trim();

    const email = document
        .getElementById("email")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("password")
        .value;

    const confirmPassword = document
        .getElementById("confirmPassword")
        .value;

    const termsAccepted = document
        .getElementById("terms")
        .checked;

    // Full name validation
    if (fullName.length < 2 || fullName.length > 100) {
        showMessage("Please enter a valid full name.");
        return;
    }

    // Password validation
    if (password.length < 8 || password.length > 72) {
        showMessage("Password must contain 8 to 72 characters.");
        return;
    }

    // Confirm password validation
    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    // Terms validation
    if (!termsAccepted) {
        showMessage("Please accept the Terms of Service and Privacy Policy.");
        return;
    }

    try {

        signupButton.disabled = true;
        signupButton.textContent = "Creating Account...";

        // Connect to Express backend
        const data = await apiRequest("/auth/register", {
            method: "POST",

            body: JSON.stringify({
                fullName,
                email,
                password
            })
        });

        if (!data.success || !data.token || !data.user) {
            throw new Error(
                data.message || "Registration failed."
            );
        }

        // Save authentication session
        saveSession(data.token, data.user);

        showMessage(
            "Account created successfully! Redirecting...",
            "success"
        );

        // Open dashboard
        window.location.replace("/dashboard.html");

    } catch (error) {

        console.error("Registration error:", error);

        showMessage(
            error.message || "Unable to create account. Please try again."
        );

    } finally {

        signupButton.disabled = false;
        signupButton.textContent = "Create Account";

    }

});
