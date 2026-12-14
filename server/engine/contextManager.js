
import { randomUUID } from "node:crypto";

// Temporary in-memory conversation storage.
const sessions = new Map();

// Maximum number of recent conversational exchanges.
export const MAX_HISTORY_LENGTH = 10;
export const MAX_SESSIONS = 1000;


function createInitialContext(sessionId) {
    const now = Date.now();

    return {
        sessionId,

        // Historical memory
        currentTopic: null,
        previousTopic: null,
        lastRecordIds: [],

        // Everyday conversation memory
        currentGeneralTopic: null,
        lastGeneralPatternId: null,
        lastGeneralResponse: "",

        // Shared conversation state
        activeMode: null,
        lastIntent: null,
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
    if (sessions.size >= MAX_SESSIONS) return null;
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


    const socialIntents = [
        "greeting",
        "gratitude"
    ];

    if (metadata.mode === "historical") {
        context.activeMode = "historical";

        context.currentGeneralTopic = null;
        context.lastGeneralPatternId = null;
        context.lastGeneralResponse = "";
    }

    else if (
        metadata.mode === "general" &&
        !socialIntents.includes(metadata.intent) &&
        metadata.intent !== "farewell" &&
        typeof metadata.patternId === "string"
    ) {
        context.activeMode = "general";

        context.currentGeneralTopic =
            metadata.generalTopic ?? null;

        context.lastGeneralPatternId =
            metadata.patternId;

        context.lastGeneralResponse =
            metadata.generalResponse ?? response.message;
    }

    else if (
        metadata.mode === "fallback" ||
        metadata.mode === "unfamiliar_factual" ||
        metadata.mode === "clarification" ||
        metadata.mode === "identity" ||
        metadata.intent === "farewell"
    ) {
        context.activeMode = null;
        context.currentGeneralTopic = null;
        context.lastGeneralPatternId = null;
        context.lastGeneralResponse = "";
    }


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
        generalTopic: metadata.generalTopic ?? null,
        patternId: metadata.patternId ?? null,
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
