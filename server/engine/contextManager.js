
import { randomUUID } from "node:crypto";

// Temporary in-memory conversation storage.
const sessions = new Map();

// Maximum number of recent conversational exchanges.
export const MAX_HISTORY_LENGTH = 10;

/**
 * Creates the initial state of a conversation.
 */
function createInitialContext(sessionId) {
    const now = Date.now();

    return {
        sessionId,
        currentTopic: null,
        previousTopic: null,
        lastIntent: null,
        lastRecordIds: [],
        lastOpening: "",
        history: [],
        messageCount: 0,
        createdAt: now,
        lastActivity: now
    };
}

/**
 * Creates a new independent conversation session.
 */
export function createSession() {
    const sessionId = randomUUID();

    sessions.set(
        sessionId,
        createInitialContext(sessionId)
    );

    return sessionId;
}

/**
 * Determines whether a session exists.
 */
export function hasSession(sessionId) {
    return sessions.has(sessionId);
}

/**
 * Retrieves a copy of the current session context.
 */
export function getContext(sessionId) {
    const context = sessions.get(sessionId);

    if (!context) {
        return null;
    }

    return structuredClone(context);
}

/**
 * Updates conversational context after a response.
 */
export function updateContext(
    sessionId,
    message,
    response
) {
    const context = sessions.get(sessionId);

    if (!context) {
        return null;
    }

    if (
        typeof message !== "string" ||
        !message.trim() ||
        typeof response?.message !== "string" ||
        !response.message.trim()
    ) {
        return null;
    }

    const metadata = response.metadata ?? {};

    // Only confirmed historical responses change
    // the active historical discussion topic.
    if (
        metadata.mode === "historical" &&
        typeof metadata.topic === "string" &&
        metadata.topic.trim()
    ) {
        if (metadata.topic !== context.currentTopic) {
            context.previousTopic = context.currentTopic;
            context.currentTopic = metadata.topic;
        }

        if (Array.isArray(metadata.recordIds)) {
            context.lastRecordIds = [
                ...metadata.recordIds
            ];
        }
    }

    if (typeof metadata.intent === "string") {
        context.lastIntent = metadata.intent;
    }

    if (typeof metadata.opening === "string") {
        context.lastOpening = metadata.opening;
    }

    // Store the completed conversational exchange.
    context.history.push({
        userMessage: message.trim(),
        assistantMessage: response.message.trim(),
        intent: metadata.intent ?? null,
        topic: metadata.topic ?? null,
        mode: metadata.mode ?? null,
        timestamp: Date.now()
    });

    // Prevent individual conversation histories
    // from growing indefinitely.
    if (context.history.length > MAX_HISTORY_LENGTH) {
        context.history = context.history.slice(
            -MAX_HISTORY_LENGTH
        );
    }

    context.messageCount += 1;
    context.lastActivity = Date.now();

    return structuredClone(context);
}

/**
 * Clears conversational memory while preserving
 * the existing session identifier.
 */
export function resetSession(sessionId) {
    if (!sessions.has(sessionId)) {
        return null;
    }

    const context = createInitialContext(sessionId);

    sessions.set(sessionId, context);

    return structuredClone(context);
}

/**
 * Completely removes an existing session.
 */
export function deleteSession(sessionId) {
    return sessions.delete(sessionId);
}

/**
 * Returns the number of active sessions.
 */
export function getSessionCount() {
    return sessions.size;
}
