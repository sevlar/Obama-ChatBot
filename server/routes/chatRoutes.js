
import express from "express";

import {
    handleMessage,
    getHealth
} from "../controllers/chatController.js";

import {
    validateMessage
} from "../middleware/validateMessage.js";

const router = express.Router();

router.post("/message", validateMessage, handleMessage);

router.get("/health", getHealth);

export default router;
