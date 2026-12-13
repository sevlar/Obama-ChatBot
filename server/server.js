
import express from "express";
import cors from "cors";

import chatRoutes from "./routes/chatRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = 3001;

// Application middleware
app.use(cors());
app.use(express.json({ limit: "32kb" }));

// API routes
app.use("/api", chatRoutes);

// Centralised error handling
app.use(errorHandler);

// Start the backend server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
