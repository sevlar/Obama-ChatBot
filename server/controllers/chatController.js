
import { randomUUID } from "node:crypto";

import {
    generateResponse,
    isValidResponse
} from "../engine/conversationEngine.js";

import {
    getDefaultSuggestions
} from "../engine/suggestionEngine.js";

/**
 * Generates a conversational response using
 * the current session and conversation engine.
 */
export function handleMessage(req, res) {
    const {
        sessionId,
        message
    } = req.validatedMessage;

    // Generate a session-aware response
    const result = generateResponse(message, {
        sessionId
    });

    // Verify the generated response
    if (!isValidResponse(result)) {
        throw new Error(
            "The conversation engine returned an invalid response."
        );
    }

    // Return structured conversational data
    return res.status(200).json({
        success: true,
        sessionId,
        response: {
            id: randomUUID(),
            message: result.message,
            topic: result.metadata.topic ?? null,
            intent: result.metadata.intent ?? "unknown",
            sources: result.sources,
            suggestions: result.suggestions ?? []
        }
    });
}

/**
 * Reports whether the backend is operational.
 */
export function getHealth(req, res) {
    return res.status(200).json({
        status: "ok"
    });
}


/**
 * Returns the initial conversation suggestions.
 */
export function getTopics(req, res) {
    return res.status(200).json({
        success: true,
        suggestions: getDefaultSuggestions()
    });
}

