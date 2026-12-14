
import {
    createSession,
    deleteSession,
    hasSession
} from "../engine/contextManager.js";

/**
 * Creates a new independent conversation session.
 */
export function handleCreateSession(req, res) {
    const sessionId = createSession();

    if (!sessionId) {
        return res.status(503).json({
            success: false,
            error: { code: "SESSION_CAPACITY", message: "The server is at conversation capacity. Please try again later." }
        });
    }

    return res.status(201).json({
        success: true,
        sessionId
    });
}

/**
 * Deletes an existing conversation session
 * and its associated temporary context.
 */
export function handleDeleteSession(req, res) {
    const { sessionId } = req.params;

    if (!hasSession(sessionId)) {
        return res.status(404).json({
            success: false,
            error: {
                code: "SESSION_NOT_FOUND",
                message: "The conversation session does not exist."
            }
        });
    }

    deleteSession(sessionId);

    return res.status(200).json({
        success: true,
        message: "Conversation session deleted."
    });
}
