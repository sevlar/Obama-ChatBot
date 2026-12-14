
import express from "express";
import cors from "cors";

import chatRoutes from "./routes/chatRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Application middleware
app.disable("x-powered-by");
const allowedOrigins = (process.env.CORS_ORIGINS ??
    "http://localhost:5173,http://127.0.0.1:5173")
    .split(",").map(origin => origin.trim());
app.use(cors({ origin: allowedOrigins }));
app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    next();
});
app.use(express.json({ limit: "32kb" }));

// API routes
app.use("/api", chatRoutes);

app.use((req, res) => res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Endpoint not found." }
}));

// Centralised error handling
app.use(errorHandler);

export default app;
