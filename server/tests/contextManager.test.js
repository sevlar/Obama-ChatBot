
import test from "node:test";
import assert from "node:assert/strict";

import {
    MAX_HISTORY_LENGTH,
    createSession,
    hasSession,
    getContext,
    updateContext,
    resetSession,
    deleteSession,
    getSessionCount
} from "../engine/contextManager.js";

/**
 * Creates an isolated session for each test.
 */
function createTestSession(t) {
    const sessionId = createSession();

    t.after(() => {
        deleteSession(sessionId);
    });

    return sessionId;
}

/**
 * Creates a simulated chatbot response.
 */
function historicalResponse(
    topic = "healthcare",
    intent = "explanation",
    recordIds = ["K015"]
) {
    return {
        message: "A historical response.",
        sources: [],
        metadata: {
            mode: "historical",
            topic,
            intent,
            recordIds,
            opening: "Well,"
        }
    };
}

function generalResponse() {
    return {
        message: "You are welcome.",
        sources: [],
        metadata: {
            mode: "general",
            topic: null,
            intent: "gratitude",
            recordIds: [],
            opening: ""
        }
    };
}

test("Creates a session identifier", t => {
    const sessionId = createTestSession(t);

    assert.equal(typeof sessionId, "string");
    assert.ok(sessionId.length > 0);
});

test("Creates unique session identifiers", t => {
    const first = createTestSession(t);
    const second = createTestSession(t);

    assert.notEqual(first, second);
});

test("Recognises an existing session", t => {
    const sessionId = createTestSession(t);

    assert.equal(hasSession(sessionId), true);
});

test("Rejects unknown session identifiers", () => {
    assert.equal(hasSession("unknown-session"), false);
});

test("Initialises an empty context", t => {
    const sessionId = createTestSession(t);
    const context = getContext(sessionId);

    assert.equal(context.currentTopic, null);
    assert.equal(context.previousTopic, null);
    assert.equal(context.lastIntent, null);
    assert.deepEqual(context.lastRecordIds, []);
    assert.deepEqual(context.history, []);
    assert.equal(context.messageCount, 0);
});

test("Initialises session timestamps", t => {
    const sessionId = createTestSession(t);
    const context = getContext(sessionId);

    assert.equal(typeof context.createdAt, "number");
    assert.equal(context.createdAt, context.lastActivity);
});

test("Returns null for unknown session context", () => {
    assert.equal(getContext("unknown-session"), null);
});

test("Protects stored context from external modification", t => {
    const sessionId = createTestSession(t);
    const context = getContext(sessionId);

    context.currentTopic = "modified";
    context.history.push("modified");

    const stored = getContext(sessionId);

    assert.equal(stored.currentTopic, null);
    assert.deepEqual(stored.history, []);
});

test("Stores the current historical topic", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    assert.equal(
        getContext(sessionId).currentTopic,
        "healthcare"
    );
});

test("Remembers the previous topic after a topic change", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Explain healthcare",
        historicalResponse("healthcare")
    );

    updateContext(
        sessionId,
        "Explain the economy",
        historicalResponse("economy")
    );

    const context = getContext(sessionId);

    assert.equal(context.currentTopic, "economy");
    assert.equal(context.previousTopic, "healthcare");
});

test("Repeated topics do not overwrite the previous topic", t => {
    const sessionId = createTestSession(t);

    for (const topic of [
        "healthcare",
        "economy",
        "economy"
    ]) {
        updateContext(
            sessionId,
            "Historical question",
            historicalResponse(topic)
        );
    }

    const context = getContext(sessionId);

    assert.equal(context.currentTopic, "economy");
    assert.equal(context.previousTopic, "healthcare");
});

test("General conversation preserves the historical topic", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    updateContext(
        sessionId,
        "Thank you",
        generalResponse()
    );

    assert.equal(
        getContext(sessionId).currentTopic,
        "healthcare"
    );
});

test("General conversation preserves historical record IDs", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    updateContext(
        sessionId,
        "Thank you",
        generalResponse()
    );

    assert.deepEqual(
        getContext(sessionId).lastRecordIds,
        ["K015"]
    );
});

test("Stores the most recent intent", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Thank you",
        generalResponse()
    );

    assert.equal(
        getContext(sessionId).lastIntent,
        "gratitude"
    );
});

test("Stores the most recent historical record IDs", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Explain healthcare",
        historicalResponse(
            "healthcare",
            "explanation",
            ["K015", "K016"]
        )
    );

    assert.deepEqual(
        getContext(sessionId).lastRecordIds,
        ["K015", "K016"]
    );
});

test("Stores the previous personality opening", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Explain healthcare",
        historicalResponse()
    );

    assert.equal(
        getContext(sessionId).lastOpening,
        "Well,"
    );
});

test("Stores completed conversational exchanges", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    const exchange = getContext(sessionId).history[0];

    assert.equal(
        exchange.userMessage,
        "What is Obamacare?"
    );

    assert.equal(
        exchange.assistantMessage,
        "A historical response."
    );

    assert.equal(exchange.topic, "healthcare");
    assert.equal(exchange.mode, "historical");
    assert.equal(exchange.intent, "explanation");
});

test("Increments the message count", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Hello",
        generalResponse()
    );

    updateContext(
        sessionId,
        "Thank you",
        generalResponse()
    );

    assert.equal(
        getContext(sessionId).messageCount,
        2
    );
});

test("Updates the last activity timestamp", t => {
    const sessionId = createTestSession(t);
    const before = getContext(sessionId).lastActivity;

    updateContext(
        sessionId,
        "Hello",
        generalResponse()
    );

    assert.ok(
        getContext(sessionId).lastActivity >= before
    );
});

test("Limits the number of stored exchanges", t => {
    const sessionId = createTestSession(t);

    for (let i = 0; i < MAX_HISTORY_LENGTH + 5; i++) {
        updateContext(
            sessionId,
            `Message ${i}`,
            generalResponse()
        );
    }

    const context = getContext(sessionId);

    assert.equal(
        context.history.length,
        MAX_HISTORY_LENGTH
    );

    assert.equal(
        context.messageCount,
        MAX_HISTORY_LENGTH + 5
    );
});

test("Removes the oldest exchanges when history is full", t => {
    const sessionId = createTestSession(t);

    for (let i = 0; i <= MAX_HISTORY_LENGTH; i++) {
        updateContext(
            sessionId,
            `Message ${i}`,
            generalResponse()
        );
    }

    assert.equal(
        getContext(sessionId).history[0].userMessage,
        "Message 1"
    );
});

test("Keeps different session topics isolated", t => {
    const first = createTestSession(t);
    const second = createTestSession(t);

    updateContext(
        first,
        "Explain healthcare",
        historicalResponse("healthcare")
    );

    updateContext(
        second,
        "Explain education",
        historicalResponse("education")
    );

    assert.equal(
        getContext(first).currentTopic,
        "healthcare"
    );

    assert.equal(
        getContext(second).currentTopic,
        "education"
    );
});

test("Keeps different session histories isolated", t => {
    const first = createTestSession(t);
    const second = createTestSession(t);

    updateContext(
        first,
        "Private conversation",
        generalResponse()
    );

    assert.deepEqual(
        getContext(second).history,
        []
    );
});

test("Resets stored conversational information", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Explain healthcare",
        historicalResponse()
    );

    const context = resetSession(sessionId);

    assert.equal(context.currentTopic, null);
    assert.equal(context.previousTopic, null);
    assert.equal(context.lastIntent, null);
    assert.equal(context.messageCount, 0);
    assert.deepEqual(context.history, []);
    assert.deepEqual(context.lastRecordIds, []);
});

test("Resetting preserves the session identifier", t => {
    const sessionId = createTestSession(t);

    const context = resetSession(sessionId);

    assert.equal(context.sessionId, sessionId);
    assert.equal(hasSession(sessionId), true);
});

test("Returns null when resetting an unknown session", () => {
    assert.equal(resetSession("unknown-session"), null);
});

test("Deletes an existing session", t => {
    const sessionId = createTestSession(t);

    assert.equal(deleteSession(sessionId), true);
    assert.equal(hasSession(sessionId), false);
    assert.equal(getContext(sessionId), null);
});

test("Deleting an unknown session returns false", () => {
    assert.equal(deleteSession("unknown-session"), false);
});

test("Tracks the number of active sessions", t => {
    const initialCount = getSessionCount();

    const sessionId = createTestSession(t);

    assert.equal(
        getSessionCount(),
        initialCount + 1
    );

    deleteSession(sessionId);

    assert.equal(
        getSessionCount(),
        initialCount
    );
});

test("Does not update unknown sessions", () => {
    assert.equal(
        updateContext(
            "unknown-session",
            "Hello",
            generalResponse()
        ),
        null
    );
});

test("Rejects invalid conversational exchanges", t => {
    const sessionId = createTestSession(t);

    assert.equal(
        updateContext(sessionId, "", generalResponse()),
        null
    );

    assert.equal(
        updateContext(sessionId, "Hello", null),
        null
    );

    assert.equal(
        getContext(sessionId).messageCount,
        0
    );
});

test("Clarification does not replace the historical topic", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Explain healthcare",
        historicalResponse()
    );

    updateContext(
        sessionId,
        "Education economy",
        {
            message: "Which topic interests you?",
            metadata: {
                mode: "clarification",
                topic: "education",
                intent: "unknown"
            }
        }
    );

    assert.equal(
        getContext(sessionId).currentTopic,
        "healthcare"
    );
});


/* Stage 8 — Extended contextual memory */

function everydayResponse(
    topic = "pizza",
    patternId = "G024"
) {
    return {
        message: "An everyday conversation response.",
        sources: [],
        metadata: {
            mode: "general",
            intent: "everyday_conversation",
            generalTopic: topic,
            patternId,
            generalResponse: "An everyday conversation response."
        }
    };
}

test("Initialises extended conversational memory", t => {
    const sessionId = createTestSession(t);
    const context = getContext(sessionId);

    assert.equal(context.activeMode, null);
    assert.equal(context.currentGeneralTopic, null);
    assert.equal(context.lastGeneralPatternId, null);
    assert.equal(context.lastGeneralResponse, "");
});

test("Historical responses activate historical memory", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    assert.equal(
        getContext(sessionId).activeMode,
        "historical"
    );
});

test("Stores everyday conversation topics", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    const context = getContext(sessionId);

    assert.equal(context.activeMode, "general");
    assert.equal(context.currentGeneralTopic, "pizza");
    assert.equal(context.lastGeneralPatternId, "G024");
});

test("Remembers the previous everyday response", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    assert.equal(
        getContext(sessionId).lastGeneralResponse,
        "An everyday conversation response."
    );
});

test("Everyday conversation deactivates historical memory", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    const context = getContext(sessionId);

    assert.equal(context.activeMode, "general");
    assert.equal(context.currentTopic, "healthcare");
    assert.equal(context.currentGeneralTopic, "pizza");
});

test("Social acknowledgements preserve everyday memory", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    updateContext(
        sessionId,
        "Thank you",
        generalResponse()
    );

    const context = getContext(sessionId);

    assert.equal(context.activeMode, "general");
    assert.equal(context.currentGeneralTopic, "pizza");
});

test("Historical questions reactivate historical memory", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    updateContext(
        sessionId,
        "What is Obamacare?",
        historicalResponse()
    );

    const context = getContext(sessionId);

    assert.equal(context.activeMode, "historical");
    assert.equal(context.currentGeneralTopic, null);
    assert.equal(context.lastGeneralPatternId, null);
});

test("Everyday topic changes update remembered patterns", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    updateContext(
        sessionId,
        "What music do you listen to?",
        everydayResponse("music", "G025")
    );

    const context = getContext(sessionId);

    assert.equal(context.currentGeneralTopic, "music");
    assert.equal(context.lastGeneralPatternId, "G025");
});

test("Everyday memory remains isolated between sessions", t => {
    const first = createTestSession(t);
    const second = createTestSession(t);

    updateContext(
        first,
        "Do you like pizza?",
        everydayResponse()
    );

    assert.equal(
        getContext(second).currentGeneralTopic,
        null
    );
});

test("Session reset clears extended memory", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    const context = resetSession(sessionId);

    assert.equal(context.activeMode, null);
    assert.equal(context.currentGeneralTopic, null);
    assert.equal(context.lastGeneralPatternId, null);
    assert.equal(context.lastGeneralResponse, "");
});

test("History records everyday conversation metadata", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    const exchange = getContext(sessionId).history[0];

    assert.equal(exchange.generalTopic, "pizza");
    assert.equal(exchange.patternId, "G024");
});

test("Unknown conversation deactivates previous context", t => {
    const sessionId = createTestSession(t);

    updateContext(
        sessionId,
        "Do you like pizza?",
        everydayResponse()
    );

    updateContext(
        sessionId,
        "Purple elephants",
        {
            message: "Tell me more about that.",
            sources: [],
            metadata: {
                mode: "fallback",
                intent: "unknown"
            }
        }
    );

    const context = getContext(sessionId);

    assert.equal(context.activeMode, null);
    assert.equal(context.currentGeneralTopic, null);
});
