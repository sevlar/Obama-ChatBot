
import test from "node:test";
import assert from "node:assert/strict";

import {
    generateResponse
} from "../engine/conversationEngine.js";

import {
    createSession,
    getContext,
    resetSession,
    deleteSession
} from "../engine/contextManager.js";

import {
    isGeneralFollowUp,
    getContextualGeneralPattern
} from "../engine/fallbackHandler.js";

const alwaysFirst = () => 0;

function createTestSession(t) {
    const sessionId = createSession();

    t.after(() => deleteSession(sessionId));

    return sessionId;
}

function send(sessionId, message) {
    return generateResponse(message, {
        sessionId,
        random: alwaysFirst,
        includeFollowUp: false
    });
}

test("Recognises everyday expansion requests", () => {
    assert.equal(
        isGeneralFollowUp("Tell me more"),
        true
    );
});

test("Normalises everyday follow-up expressions", () => {
    assert.equal(
        isGeneralFollowUp("TELL ME MORE!"),
        true
    );
});

test("Explicit new subjects are not generic follow-ups", () => {
    assert.equal(
        isGeneralFollowUp(
            "Tell me more about quantum physics"
        ),
        false
    );
});

test("Unrelated messages are not contextual follow-ups", () => {
    assert.equal(
        isGeneralFollowUp("Purple elephants"),
        false
    );
});

test("Empty contextual messages are handled safely", () => {
    assert.equal(isGeneralFollowUp(""), false);
    assert.equal(isGeneralFollowUp(null), false);
});

test("Missing context cannot retrieve everyday patterns", () => {
    assert.equal(
        getContextualGeneralPattern(
            "Tell me more",
            null
        ),
        null
    );
});

test("Invalid remembered patterns are ignored", () => {
    assert.equal(
        getContextualGeneralPattern(
            "Tell me more",
            {
                activeMode: "general",
                lastGeneralPatternId: "INVALID"
            }
        ),
        null
    );
});

test("Historical memory cannot retrieve everyday patterns", () => {
    assert.equal(
        getContextualGeneralPattern(
            "Tell me more",
            {
                activeMode: "historical",
                lastGeneralPatternId: "G024"
            }
        ),
        null
    );
});

test("Pizza conversations support contextual expansion", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "Tell me more"
    );

    assert.equal(response.metadata.mode, "general");
    assert.equal(response.metadata.patternId, "G024");
    assert.deepEqual(response.sources, []);
});

test("Contextual expansion avoids identical responses", t => {
    const sessionId = createTestSession(t);

    const first = send(
        sessionId,
        "Do you like pizza?"
    );

    const second = send(
        sessionId,
        "Tell me more"
    );

    assert.equal(first.metadata.patternId, "G024");
    assert.equal(second.metadata.patternId, "G024");

    assert.notEqual(
        first.metadata.generalResponse,
        second.metadata.generalResponse
    );
});

test("Repeated everyday questions support variation", t => {
    const sessionId = createTestSession(t);

    const first = send(
        sessionId,
        "Do you like pizza?"
    );

    const second = send(
        sessionId,
        "Do you like pizza?"
    );

    assert.notEqual(
        first.metadata.generalResponse,
        second.metadata.generalResponse
    );
});

test("Music conversations support contextual expansion", t => {
    const sessionId = createTestSession(t);

    send(
        sessionId,
        "What music do you listen to?"
    );

    const response = send(
        sessionId,
        "Tell me more"
    );

    assert.equal(response.metadata.patternId, "G025");
});

test("University conversations support assignment advice", t => {
    const sessionId = createTestSession(t);

    send(
        sessionId,
        "I'm struggling with university"
    );

    const response = send(
        sessionId,
        "My assignments"
    );

    assert.equal(response.metadata.mode, "general");
    assert.equal(response.metadata.patternId, "G036");
});

test("Explicit everyday topics replace previous subjects", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "What music do you listen to?"
    );

    assert.equal(response.metadata.patternId, "G025");

    assert.equal(
        getContext(sessionId).currentGeneralTopic,
        "music"
    );
});

test("Explicit historical topics override everyday memory", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "What is Obamacare?"
    );

    assert.equal(response.metadata.mode, "historical");
    assert.equal(response.metadata.topic, "healthcare");
    assert.ok(response.sources.length > 0);
});

test("Everyday follow-ups do not inherit stale history", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "What is Obamacare?");
    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "Tell me more"
    );

    assert.equal(response.metadata.mode, "general");
    assert.equal(response.metadata.patternId, "G024");
    assert.deepEqual(response.sources, []);
});

test("Gratitude preserves everyday conversational context", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");
    send(sessionId, "Thank you");

    const response = send(
        sessionId,
        "Tell me more"
    );

    assert.equal(response.metadata.patternId, "G024");
});

test("Gratitude preserves historical conversational context", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "What is Obamacare?");
    send(sessionId, "Thank you");

    const response = send(
        sessionId,
        "Tell me more"
    );

    assert.equal(response.metadata.mode, "historical");
    assert.equal(response.metadata.topic, "healthcare");
});

test("Unrelated messages do not force remembered topics", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "Purple elephants"
    );

    assert.equal(response.metadata.mode, "fallback");
    assert.equal(response.metadata.patternId, null);
});

test("Identity disclosure overrides everyday memory", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "Who are you?"
    );

    assert.equal(response.metadata.mode, "identity");

    assert.match(
        response.message,
        /not Barack Obama himself/i
    );
});

test("Everyday contextual retrieval respects session isolation", t => {
    const first = createTestSession(t);
    const second = createTestSession(t);

    send(first, "Do you like pizza?");

    const response = send(
        second,
        "Tell me more"
    );

    assert.notEqual(response.metadata.patternId, "G024");
});

test("Reset prevents inheritance of everyday subjects", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "Do you like pizza?");
    resetSession(sessionId);

    const response = send(
        sessionId,
        "Tell me more"
    );

    assert.notEqual(response.metadata.patternId, "G024");
});


/* Historical contextual direction */

const outcomeQuestions = [
    "Was it successful?",
    "Was it effective?",
    "Did it work?",
    "Did it help?",
    "What did it achieve?",
    "Did it make a difference?"
];

for (const question of outcomeQuestions) {
    test(`Historical outcomes: ${question}`, t => {
        const sessionId = createTestSession(t);

        send(sessionId, "What is Obamacare?");

        const response = send(sessionId, question);

        assert.equal(
            response.metadata.mode,
            "historical"
        );

        assert.equal(
            response.metadata.topic,
            "healthcare"
        );

        assert.equal(
            response.metadata.intent,
            "achievements"
        );

        assert.ok(
            response.metadata.recordIds.includes("K016")
        );

        assert.ok(response.sources.length > 0);
    });
}

test("Outcome questions do not inherit inactive history", t => {
    const sessionId = createTestSession(t);

    send(sessionId, "What is Obamacare?");
    send(sessionId, "Do you like pizza?");

    const response = send(
        sessionId,
        "Was it successful?"
    );

    assert.notEqual(
        response.metadata.mode,
        "historical"
    );

    assert.deepEqual(response.sources, []);
});
