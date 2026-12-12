
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import explainRoutes from "./routes/explain.routes.js";
import storyRoutes from "./routes/story.routes.js";
import ttsRoutes from "./routes/tts.routes.js";

import healthRoutes from "./routes/health.routes.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "1mb" }));

// Health API
app.use("/api", healthRoutes);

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
function startServer() {
    try {
        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("       CodeToon Backend");
            console.log("--------------------------------");
            console.log(`Server: http://localhost:${PORT}`);
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Backend startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
