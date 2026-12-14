
import express from "express";

import {
    handleMessage,
    getHealth,
    getTopics
} from "../controllers/chatController.js";

import {
    handleCreateSession,
    handleDeleteSession
} from "../controllers/sessionController.js";

import {
    validateMessage
} from "../middleware/validateMessage.js";

const router = express.Router();

// Conversation sessions
router.post("/session", handleCreateSession);

router.delete(
    "/session/:sessionId",
    handleDeleteSession
);

// Conversation processing
router.post(
    "/message",
    validateMessage,
    handleMessage
);

// Initial conversation suggestions
router.get("/topics", getTopics);

// Backend availability
router.get("/health", getHealth);

export default router;
