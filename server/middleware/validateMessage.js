
import { hasSession } from "../engine/contextManager.js";

const MAX_MESSAGE_LENGTH = 2000;

/**
 * Validates incoming messages and conversation sessions.
 */
export function validateMessage(req, res, next) {
    const { sessionId, message } = req.body ?? {};

    // Validate message content
    if (
        typeof message !== "string" ||
        !message.trim()
    ) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_MESSAGE",
                message: "Enter a valid message."
            }
        });
    }

    // Validate message length
    if (message.length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({
            success: false,
            error: {
                code: "MESSAGE_TOO_LONG",
                message: "Messages cannot exceed 2000 characters."
            }
        });
    }

    // Validate session identifier
    if (
        typeof sessionId !== "string" ||
        !sessionId.trim()
    ) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_SESSION",
                message: "A valid conversation session is required."
            }
        });
    }

    // Verify that the session exists
    if (!hasSession(sessionId)) {
        return res.status(404).json({
            success: false,
            error: {
                code: "SESSION_NOT_FOUND",
                message: "The conversation session does not exist."
            }
        });
    }

    // Store validated request data
    req.validatedMessage = {
        sessionId,
        message: message.trim()
    };

    next();
}
