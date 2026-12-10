
import {
    requireAuth,
    logout
} from "./auth.js";

const loadingScreen = document.getElementById("loadingScreen");

const dashboardWrapper = document.getElementById("dashboardWrapper");

const logoutButton = document.getElementById("logoutButton");

const dashboardMessage = document.getElementById("dashboardMessage");


// Format account creation date
function formatDate(dateValue) {

    if (!dateValue) {
        return "Not available";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

}


// Generate user initials
function getInitials(fullName) {

    return fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(name => name.charAt(0).toUpperCase())
        .join("");

}


// Display user information
function displayUser(user) {

    const fullName = user.fullName || "Student";

    document.getElementById("welcomeName").textContent =
        fullName;

    document.getElementById("profileName").textContent =
        fullName;

    document.getElementById("profileEmail").textContent =
        user.email || "";

    document.getElementById("profileAvatar").textContent =
        getInitials(fullName);

    document.getElementById("createdAt").textContent =
        formatDate(user.createdAt);

}


// Verify session and load dashboard
async function initializeDashboard() {

    try {

        const user = await requireAuth();

        // Stop if authentication failed
        if (!user) {

            loadingScreen.innerHTML = `
                <div>
                    <h3>Unable to verify your session.</h3>
                    <p>Please sign in again.</p>
                    <a href="/login.html">Go to Login</a>
                </div>
            `;

            return;

        }

        // Display authenticated user
        displayUser(user);

        // Show dashboard
        loadingScreen.hidden = true;

        dashboardWrapper.hidden = false;

    } catch (error) {

        console.error("Dashboard error:", error);

        loadingScreen.innerHTML = `
            <div>
                <h3>Unable to load dashboard.</h3>
                <p>Please check your internet connection and try again.</p>
                <a href="/login.html">Go to Login</a>
            </div>
        `;

    }

}


// Logout functionality
if (logoutButton) {

    logoutButton.addEventListener("click", () => {

        const confirmed = window.confirm(
            "Are you sure you want to log out?"
        );

        if (confirmed) {
            logout();
        }

    });

} else {
    console.error("Logout button not found!");
}


// Start dashboard
initializeDashboard();
