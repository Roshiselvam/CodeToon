
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import explainRoutes from "./routes/explain.routes.js";
import storyRoutes from "./routes/story.routes.js";
import ttsRoutes from "./routes/tts.routes.js";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";

import { testDatabaseConnection } from "./config/database.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "1mb" }));

// Health API
app.use("/api", healthRoutes);

// Authentication API
app.use("/api/auth", authRoutes);

// AI Code Explainer API
app.use("/api/explain", explainRoutes);

// Story API
app.use("/api/story", storyRoutes);

// Natural voice API (Gemini text-to-speech)
app.use("/api/tts", ttsRoutes);

// Root endpoint
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to CodeToon API"
    });
});

// Unknown route
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Start server
async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in .env");
        }

        await testDatabaseConnection();

        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("       CodeToon Backend");
            console.log("--------------------------------");
            console.log(`Server: http://localhost:${PORT}`);
            console.log("Authentication routes: /api/auth");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Backend startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
