
import {
    test,
    before,
    after
} from "node:test";

import assert from "node:assert/strict";

import app from "../app.js";

let server;
let baseUrl;

const activeSessions = new Set();

// Start an independent HTTP server
before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

// Reusable HTTP request helper
async function request(path, method = "GET", body) {
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        ...(body !== undefined
            ? { body: JSON.stringify(body) }
            : {})
    });

    return {
        status: response.status,
        data: await response.json()
    };
}

// Create a test conversation
async function createTestSession() {
    const result = await request("/session", "POST");

    assert.equal(result.status, 201);
    assert.equal(result.data.success, true);

    const sessionId = result.data.sessionId;

    activeSessions.add(sessionId);

    return sessionId;
}

// Send a message to an existing session
async function sendMessage(sessionId, message) {
    return request("/message", "POST", {
        sessionId,
        message
    });
}

// Clean up test sessions and close the server
after(async () => {
    try {
        for (const sessionId of activeSessions) {
            await request(`/session/${sessionId}`, "DELETE");
        }
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => {
                if (error) reject(error);
                else resolve();
            });
        });
    }
});

// Health endpoint

test("API health endpoint returns operational status", async () => {
    const result = await request("/health");

    assert.equal(result.status, 200);
    assert.equal(result.data.status, "ok");
});

// Session endpoints

test("API creates a valid session identifier", async () => {
    const sessionId = await createTestSession();

    assert.match(
        sessionId,
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
});

test("API creates independent session identifiers", async () => {
    const first = await createTestSession();
    const second = await createTestSession();

    assert.notEqual(first, second);
});

test("API deletes an existing session", async () => {
    const sessionId = await createTestSession();

    const result = await request(
        `/session/${sessionId}`,
        "DELETE"
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.success, true);

    activeSessions.delete(sessionId);
});

test("API rejects deletion of an unknown session", async () => {
    const result = await request(
        "/session/unknown-session",
        "DELETE"
    );

    assert.equal(result.status, 404);
    assert.equal(
        result.data.error.code,
        "SESSION_NOT_FOUND"
    );
});

// Initial topics

test("API returns three initial suggestions", async () => {
    const result = await request("/topics");

    assert.equal(result.status, 200);
    assert.equal(result.data.success, true);
    assert.equal(result.data.suggestions.length, 3);
});

test("API suggestions contain required properties", async () => {
    const result = await request("/topics");

    for (const suggestion of result.data.suggestions) {
        assert.equal(typeof suggestion.id, "string");
        assert.equal(typeof suggestion.label, "string");
        assert.equal(typeof suggestion.message, "string");
        assert.equal(typeof suggestion.intent, "string");
    }
});

// Message processing

test("API generates a valid conversational response", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(sessionId, "Hello");

    assert.equal(result.status, 200);
    assert.equal(result.data.success, true);
    assert.equal(result.data.sessionId, sessionId);

    const response = result.data.response;

    assert.equal(typeof response.id, "string");
    assert.equal(typeof response.message, "string");
    assert.ok(response.message.trim().length > 0);
    assert.ok(Array.isArray(response.sources));
    assert.ok(Array.isArray(response.suggestions));
});

test("API returns historical information and sources", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "What is Obamacare?"
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.response.topic, "healthcare");
    assert.ok(result.data.response.sources.length > 0);
});

test("API historical sources contain required properties", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "What is Obamacare?"
    );

    assert.ok(result.data.response.sources.length > 0);

    for (const source of result.data.response.sources) {
        assert.equal(typeof source.id, "string");
        assert.equal(typeof source.title, "string");
        assert.equal(typeof source.publisher, "string");
        assert.match(source.url, /^https?:\/\//);
    }
});

test("API maintains historical conversation context", async () => {
    const sessionId = await createTestSession();

    await sendMessage(sessionId, "What is Obamacare?");

    const result = await sendMessage(
        sessionId,
        "Tell me more"
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.response.topic, "healthcare");
});

test("API maintains independent conversation contexts", async () => {
    const first = await createTestSession();
    const second = await createTestSession();

    await sendMessage(first, "What is Obamacare?");

    const result = await sendMessage(second, "Tell me more");

    assert.equal(result.status, 200);
    assert.notEqual(result.data.response.topic, "healthcare");
});

test("API responds to unrelated conversational messages", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "Purple elephants"
    );

    assert.equal(result.status, 200);
    assert.ok(result.data.response.message.trim().length > 0);
});

test("API responds to unfamiliar factual questions", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "Explain quantum entanglement"
    );

    assert.equal(result.status, 200);
    assert.ok(result.data.response.message.trim().length > 0);
    assert.equal(result.data.response.sources.length, 0);
});

test("API preserves educational simulation disclosure", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "Are you really Barack Obama?"
    );

    assert.equal(result.status, 200);

    assert.match(
        result.data.response.message,
        /educational|simulation/i
    );
});

test("API returns no suggestions after farewell", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(sessionId, "Goodbye");

    assert.equal(result.status, 200);
    assert.equal(result.data.response.suggestions.length, 0);
});

// Request validation

test("API rejects empty messages", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(sessionId, "   ");

    assert.equal(result.status, 400);
    assert.equal(result.data.error.code, "INVALID_MESSAGE");
});

test("API rejects non-string messages", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(sessionId, 123);

    assert.equal(result.status, 400);
    assert.equal(result.data.error.code, "INVALID_MESSAGE");
});

test("API rejects missing messages", async () => {
    const sessionId = await createTestSession();

    const result = await request("/message", "POST", {
        sessionId
    });

    assert.equal(result.status, 400);
    assert.equal(result.data.error.code, "INVALID_MESSAGE");
});

test("API rejects messages exceeding 2000 characters", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "a".repeat(2001)
    );

    assert.equal(result.status, 400);
    assert.equal(result.data.error.code, "MESSAGE_TOO_LONG");
});

test("API accepts messages of exactly 2000 characters", async () => {
    const sessionId = await createTestSession();

    const result = await sendMessage(
        sessionId,
        "a".repeat(2000)
    );

    assert.equal(result.status, 200);
});

test("API rejects missing session identifiers", async () => {
    const result = await request("/message", "POST", {
        message: "Hello"
    });

    assert.equal(result.status, 400);
    assert.equal(result.data.error.code, "INVALID_SESSION");
});

test("API rejects non-string session identifiers", async () => {
    const result = await sendMessage(123, "Hello");

    assert.equal(result.status, 400);
    assert.equal(result.data.error.code, "INVALID_SESSION");
});

test("API rejects unknown session identifiers", async () => {
    const result = await sendMessage(
        "unknown-session",
        "Hello"
    );

    assert.equal(result.status, 404);
    assert.equal(result.data.error.code, "SESSION_NOT_FOUND");
});

test("API rejects messages sent to deleted sessions", async () => {
    const sessionId = await createTestSession();

    await request(`/session/${sessionId}`, "DELETE");

    activeSessions.delete(sessionId);

    const result = await sendMessage(sessionId, "Hello");

    assert.equal(result.status, 404);
    assert.equal(result.data.error.code, "SESSION_NOT_FOUND");
});

// Error handling

test("API rejects malformed JSON", async () => {
    const response = await fetch(`${baseUrl}/message`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: '{"message":'
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error.code, "INVALID_JSON");
});

test("API rejects oversized request bodies", async () => {
    const result = await request("/message", "POST", {
        message: "a".repeat(40000)
    });

    assert.equal(result.status, 413);
    assert.equal(result.data.error.code, "REQUEST_TOO_LARGE");
});


test("Unknown API routes return structured errors", async () => {
    const result = await request("/not-a-route");
    assert.equal(result.status, 404);
    assert.equal(result.data.error.code, "NOT_FOUND");
});

test("API responses are not cached and hide framework header", async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-powered-by"), null);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    await response.json();
});

test("Unapproved browser origins receive no CORS permission", async () => {
    const response = await fetch(`${baseUrl}/health`, { headers: { Origin: "https://unapproved.example" } });
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    await response.json();
});

test("Session capacity is bounded", async () => {
    const { createSession, deleteSession, MAX_SESSIONS, getSessionCount } = await import("../engine/contextManager.js");
    const created = [];
    try {
        while (getSessionCount() < MAX_SESSIONS) {
            const id = createSession();
            assert.ok(id);
            created.push(id);
        }
        const result = await request("/session", "POST");
        assert.equal(result.status, 503);
        assert.equal(result.data.error.code, "SESSION_CAPACITY");
    } finally {
        created.forEach(deleteSession);
    }
});

test("Farewell clears active everyday memory", async () => {
    const { getContext } = await import("../engine/contextManager.js");
    const id = await createTestSession();
    await sendMessage(id, "Do you like pizza?");
    await sendMessage(id, "Goodbye");
    assert.equal(getContext(id).activeMode, null);
});
