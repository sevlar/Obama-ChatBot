
import test from "node:test";
import assert from "node:assert/strict";

import {
    determineRecordLimit,
    isValidResponse,
    generateResponse
} from "../engine/conversationEngine.js";

import {
    getRecordById
} from "../engine/knowledgeRetriever.js";

import {
    createSession,
    getContext,
    resetSession,
    deleteSession,
    getSessionCount
} from "../engine/contextManager.js";

const alwaysFirst = () => 0;
const highRandom = () => 0.99;

const recordLimitCases = [
    ["general", 1],
    ["thematic", 1],
    ["topic_specific", 1],
    ["detailed_historical", 2],
    ["broader_historical", 3]
];

for (const [strategy, expected] of recordLimitCases) {
    test(`Determines record limit for ${strategy}`, () => {
        assert.equal(
            determineRecordLimit(strategy),
            expected
        );
    });
}

test("Explicit detailed requests increase retrieval depth", () => {
    assert.equal(
        determineRecordLimit(
            "topic_specific",
            "Explain this in detail"
        ),
        3
    );
});

test("Explicit brief requests reduce retrieval depth", () => {
    assert.equal(
        determineRecordLimit(
            "broader_historical",
            "Give me a short answer"
        ),
        1
    );
});

test("Recognises a valid response structure", () => {
    assert.equal(
        isValidResponse({
            message: "Hello.",
            sources: [],
            metadata: {
                mode: "general"
            }
        }),
        true
    );
});

test("Rejects empty response structures", () => {
    assert.equal(
        isValidResponse({
            message: "",
            sources: [],
            metadata: {
                mode: "general"
            }
        }),
        false
    );
});

test("Rejects missing response structures", () => {
    assert.equal(isValidResponse(null), false);
});

test("Rejects responses without sources arrays", () => {
    assert.equal(
        isValidResponse({
            message: "Hello.",
            metadata: {
                mode: "general"
            }
        }),
        false
    );
});

test("Rejects responses without metadata", () => {
    assert.equal(
        isValidResponse({
            message: "Hello.",
            sources: []
        }),
        false
    );
});

test("Generates a historical healthcare response", () => {
    const result = generateResponse(
        "What is Obamacare?",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");
    assert.equal(result.metadata.topic, "healthcare");
    assert.ok(result.message.length > 0);
});

test("Generates a healthcare challenges response", () => {
    const result = generateResponse(
        "What challenges did you face with Obamacare?",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");

    assert.ok(
        result.metadata.recordIds.includes("K017")
    );
});

test("Generates a healthcare outcomes response", () => {
    const result = generateResponse(
        "What were the outcomes of Obamacare?",
        { random: alwaysFirst }
    );

    assert.ok(
        result.metadata.recordIds.includes("K016")
    );
});

test("Generates a biographical response", () => {
    const result = generateResponse(
        "Where were you born?",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");

    assert.ok(
        result.metadata.recordIds.includes("K001")
    );
});

test("Generates a historical election response", () => {
    const result = generateResponse(
        "Tell me about the 2008 election",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");

    assert.ok(
        result.metadata.recordIds.includes("K008")
    );
});

test("Generates a historical climate response", () => {
    const result = generateResponse(
        "Tell me about the Paris Agreement",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");

    assert.ok(
        result.metadata.recordIds.includes("K021")
    );
});

test("Historical responses include citations", () => {
    const result = generateResponse(
        "What is Obamacare?"
    );

    assert.ok(result.sources.length > 0);
});

test("Historical citations belong to selected records", () => {
    const result = generateResponse(
        "What is Obamacare?"
    );

    const expectedIds = new Set(
        result.metadata.recordIds.flatMap(id =>
            getRecordById(id).sourceIds
        )
    );

    assert.ok(
        result.sources.every(source =>
            expectedIds.has(source.id)
        )
    );
});


test("Historical responses contain factual information", () => {
    const result = generateResponse(
        "What is Obamacare?",
        { random: alwaysFirst }
    );

    const record = getRecordById("K015");

    assert.ok(
        record.firstPersonFacts.some(fact =>
            result.message.includes(fact)
        )
    );

    assert.equal(result.metadata.mode, "historical");

    assert.ok(
        result.metadata.recordIds.includes("K015")
    );

    assert.ok(result.sources.length > 0);

    assert.match(
        result.message,
        /Affordable Care Act/i
    );
});


test("Generates a greeting response", () => {
    const result = generateResponse(
        "Hello Obama",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "general");
    assert.equal(result.metadata.tone, "welcoming");
});

test("Generates an educational advice response", () => {
    const result = generateResponse(
        "I'm struggling with university",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "general");
    assert.equal(result.metadata.patternId, "G004");
});

test("Generates a response to everyday food conversation", () => {
    const result = generateResponse(
        "Do you like pizza?",
        { random: alwaysFirst }
    );

    assert.ok(result.message.length > 0);
    assert.equal(result.sources.length, 0);
    assert.notEqual(result.metadata.mode, "historical");
});

test("Unfamiliar factual questions receive responses", () => {
    const result = generateResponse(
        "What is quantum entanglement?",
        { random: alwaysFirst }
    );

    assert.equal(
        result.metadata.mode,
        "unfamiliar_factual"
    );

    assert.ok(result.message.length > 0);
});

test("Ambiguous historical topics receive clarification", () => {
    const result = generateResponse(
        "Healthcare economy",
        { random: alwaysFirst }
    );

    assert.equal(
        result.metadata.mode,
        "clarification"
    );

    assert.ok(result.message.includes("?"));
});

test("Identity questions disclose the simulation", () => {
    const result = generateResponse(
        "Who are you?",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "identity");

    assert.ok(
        result.message.includes("not Barack Obama himself")
    );
});

test("Zero relevance messages receive responses", () => {
    const result = generateResponse(
        "Purple elephants",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.relevanceScore, 0);
    assert.ok(result.message.length > 0);
});

test("Weak thematic matches receive responses", () => {
    const result = generateResponse(
        "Coverage",
        { random: alwaysFirst }
    );

    assert.ok(result.message.length > 0);
    assert.notEqual(result.metadata.mode, "historical");
});

test("Brief historical responses respect fact limits", () => {
    const result = generateResponse(
        "Explain Obamacare briefly",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");
    assert.ok(result.metadata.factCount <= 2);
});

test("Detailed historical responses use available facts", () => {
    const result = generateResponse(
        "Explain Obamacare in detail",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");
    assert.ok(result.metadata.factCount > 0);
    assert.ok(result.metadata.factCount <= 8);
    assert.ok(result.metadata.recordIds.length <= 3);
});

test("Detailed responses are not shorter than brief responses by fact count", () => {
    const brief = generateResponse(
        "Explain Obamacare briefly",
        { random: alwaysFirst }
    );

    const detailed = generateResponse(
        "Explain Obamacare in detail",
        { random: alwaysFirst }
    );

    assert.ok(
        detailed.metadata.factCount >=
        brief.metadata.factCount
    );
});

test("Historical follow-ups can be disabled", () => {
    const result = generateResponse(
        "What is Obamacare?",
        {
            random: highRandom,
            includeFollowUp: false
        }
    );

    assert.equal(result.metadata.followUp, "");
});

test("Generated responses support variation", () => {
    const first = generateResponse(
        "Purple elephants",
        { random: alwaysFirst }
    );

    const second = generateResponse(
        "Purple elephants",
        { random: highRandom }
    );

    assert.notEqual(first.message, second.message);
});

test("Generated responses contain no unresolved placeholders", () => {
    const messages = [
        "Hello Obama",
        "What is Obamacare?",
        "Healthcare economy",
        "What is quantum entanglement?",
        "Purple elephants"
    ];

    for (const message of messages) {
        const result = generateResponse(message, {
            random: alwaysFirst
        });

        assert.doesNotMatch(
            result.message,
            /\{\w+\}/
        );
    }
});

test("Different response pathways return consistent structures", () => {
    const messages = [
        "Hello Obama",
        "What is Obamacare?",
        "Who are you?",
        "Healthcare economy",
        "What is quantum entanglement?",
        "Purple elephants"
    ];

    for (const message of messages) {
        const result = generateResponse(message);

        assert.equal(isValidResponse(result), true);
    }
});

test("Empty input is handled defensively", () => {
    const result = generateResponse("");

    assert.equal(isValidResponse(result), true);
});

test("Non-string input is handled defensively", () => {
    const result = generateResponse(null);

    assert.equal(isValidResponse(result), true);
});

test("Whitespace-only input is handled defensively", () => {
    const result = generateResponse("   ");

    assert.equal(isValidResponse(result), true);
});

test("General responses do not contain historical citations", () => {
    const result = generateResponse("Hello Obama");

    assert.deepEqual(result.sources, []);
    assert.equal(result.metadata.factCount, 0);
});


test("Session-based responses remain valid", () => {
    const sessionId = createSession();

    try {
        const response = generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        assert.ok(isValidResponse(response));
    } finally {
        deleteSession(sessionId);
    }
});

test("Historical responses update the session topic", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const context = getContext(sessionId);

        assert.equal(
            context.currentTopic,
            "healthcare"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Historical responses remember retrieved record IDs", () => {
    const sessionId = createSession();

    try {
        const response = generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const context = getContext(sessionId);

        assert.ok(context.lastRecordIds.length > 0);

        assert.deepEqual(
            context.lastRecordIds,
            response.metadata.recordIds
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Session-based responses store conversation history", () => {
    const sessionId = createSession();

    try {
        generateResponse("Hello", { sessionId });

        const context = getContext(sessionId);

        assert.equal(context.history.length, 1);
        assert.equal(
            context.history[0].userMessage,
            "Hello"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Sessions count completed interactions", () => {
    const sessionId = createSession();

    try {
        generateResponse("Hello", { sessionId });
        generateResponse("Thank you", { sessionId });

        assert.equal(
            getContext(sessionId).messageCount,
            2
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Follow-up questions inherit historical topics", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Tell me more",
            { sessionId }
        );

        assert.equal(
            response.metadata.mode,
            "historical"
        );

        assert.equal(
            response.metadata.topic,
            "healthcare"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Contextual challenge questions retrieve appropriate records", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "What were the challenges?",
            { sessionId }
        );

        assert.equal(
            response.metadata.intent,
            "challenges"
        );

        assert.ok(
            response.metadata.recordIds.includes("K017")
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Contextual outcome questions retrieve appropriate records", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "What were the outcomes?",
            { sessionId }
        );

        assert.equal(
            response.metadata.intent,
            "achievements"
        );

        assert.ok(
            response.metadata.recordIds.includes("K016")
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Contextual objective questions retrieve appropriate records", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "What were the objectives?",
            { sessionId }
        );

        assert.ok(
            response.metadata.recordIds.includes("K015")
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Detailed follow-ups preserve historical context", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Explain it in more detail",
            { sessionId }
        );

        assert.equal(
            response.metadata.mode,
            "historical"
        );

        assert.equal(
            response.metadata.topic,
            "healthcare"
        );

        assert.ok(response.sources.length > 0);
    } finally {
        deleteSession(sessionId);
    }
});

test("Explicit historical questions can change session topics", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        generateResponse(
            "Where were you born?",
            { sessionId }
        );

        const context = getContext(sessionId);

        assert.equal(
            context.currentTopic,
            "biography"
        );

        assert.equal(
            context.previousTopic,
            "healthcare"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("General conversation preserves the historical topic", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        generateResponse(
            "Thank you",
            { sessionId }
        );

        assert.equal(
            getContext(sessionId).currentTopic,
            "healthcare"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Unrelated messages remain conversational", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Purple elephants",
            { sessionId }
        );

        assert.ok(isValidResponse(response));

        assert.notEqual(
            response.metadata.mode,
            "historical"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Independent sessions maintain separate topics", () => {
    const firstSession = createSession();
    const secondSession = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId: firstSession }
        );

        generateResponse(
            "Where were you born?",
            { sessionId: secondSession }
        );

        assert.equal(
            getContext(firstSession).currentTopic,
            "healthcare"
        );

        assert.equal(
            getContext(secondSession).currentTopic,
            "biography"
        );
    } finally {
        deleteSession(firstSession);
        deleteSession(secondSession);
    }
});

test("Independent sessions maintain separate histories", () => {
    const firstSession = createSession();
    const secondSession = createSession();

    try {
        generateResponse(
            "Hello",
            { sessionId: firstSession }
        );

        assert.equal(
            getContext(firstSession).history.length,
            1
        );

        assert.equal(
            getContext(secondSession).history.length,
            0
        );
    } finally {
        deleteSession(firstSession);
        deleteSession(secondSession);
    }
});

test("Stateless requests do not create sessions", () => {
    const initialCount = getSessionCount();

    const response = generateResponse("Hello");

    assert.ok(isValidResponse(response));

    assert.equal(
        getSessionCount(),
        initialCount
    );
});

test("Unknown session IDs do not create sessions", () => {
    const initialCount = getSessionCount();

    const response = generateResponse(
        "Hello",
        {
            sessionId: "invalid-session-id"
        }
    );

    assert.ok(isValidResponse(response));

    assert.equal(
        getSessionCount(),
        initialCount
    );
});

test("Invalid session identifiers preserve response functionality", () => {
    const response = generateResponse(
        "Hello",
        { sessionId: 12345 }
    );

    assert.ok(isValidResponse(response));
});

test("Resetting a session removes historical context", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        resetSession(sessionId);

        const context = getContext(sessionId);

        assert.equal(context.currentTopic, null);
        assert.equal(context.history.length, 0);
        assert.equal(context.messageCount, 0);
    } finally {
        deleteSession(sessionId);
    }
});

test("Follow-ups cannot inherit topics after session reset", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        resetSession(sessionId);

        const response = generateResponse(
            "Tell me more",
            { sessionId }
        );

        assert.ok(isValidResponse(response));

        assert.notEqual(
            response.metadata.mode,
            "historical"
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Empty messages do not update session history", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "   ",
            { sessionId }
        );

        assert.equal(
            getContext(sessionId).messageCount,
            0
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Session context remembers the personality opening", () => {
    const sessionId = createSession();

    try {
        const response = generateResponse(
            "What is Obamacare?",
            {
                sessionId,
                random: () => 0
            }
        );

        assert.equal(
            getContext(sessionId).lastOpening,
            response.metadata.opening
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Identity disclosure remains available within sessions", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Are you Barack Obama?",
            { sessionId }
        );

        assert.equal(
            response.metadata.mode,
            "identity"
        );

        assert.ok(
            response.message.includes(
                "educational chatbot"
            )
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Contextual historical responses preserve source attribution", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "What were the challenges?",
            { sessionId }
        );

        assert.ok(response.sources.length > 0);

        assert.ok(
            response.sources.every(source =>
                source.id &&
                source.title &&
                source.url
            )
        );
    } finally {
        deleteSession(sessionId);
    }
});


test("Responses include a suggestions array", () => {
    const response = generateResponse("Hello");

    assert.ok(Array.isArray(response.suggestions));
});

test("Historical responses include relevant suggestions", () => {
    const response = generateResponse(
        "What is Obamacare?"
    );

    assert.equal(response.suggestions.length, 3);

    assert.ok(
        response.suggestions.every(suggestion =>
            suggestion.id.startsWith("healthcare_")
        )
    );
});

test("General responses include default suggestions", () => {
    const response = generateResponse("Hello");

    assert.equal(response.suggestions.length, 3);

    assert.ok(
        response.suggestions.every(suggestion =>
            suggestion.id.startsWith("default_")
        )
    );
});

test("Suggestions contain all required properties", () => {
    const response = generateResponse("Hello");

    for (const suggestion of response.suggestions) {
        assert.ok(suggestion.id);
        assert.ok(suggestion.label);
        assert.ok(suggestion.message);
        assert.ok(suggestion.intent);
    }
});

test("Farewell responses contain no suggestions", () => {
    const response = generateResponse("Goodbye");

    assert.deepEqual(response.suggestions, []);
});

test("Suggestions can be disabled", () => {
    const response = generateResponse(
        "What is Obamacare?",
        {
            includeSuggestions: false
        }
    );

    assert.deepEqual(response.suggestions, []);
});

test("Custom suggestion limits are respected", () => {
    const response = generateResponse(
        "What is Obamacare?",
        {
            suggestionLimit: 1
        }
    );

    assert.equal(response.suggestions.length, 1);
});

test("Suggestions cannot exceed the maximum limit", () => {
    const response = generateResponse(
        "What is Obamacare?",
        {
            suggestionLimit: 100
        }
    );

    assert.equal(response.suggestions.length, 3);
});

test("Zero suggestion limit returns no suggestions", () => {
    const response = generateResponse(
        "Hello",
        {
            suggestionLimit: 0
        }
    );

    assert.deepEqual(response.suggestions, []);
});

test("Contextual follow-ups retain relevant suggestions", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Tell me more",
            { sessionId }
        );

        assert.ok(response.suggestions.length > 0);

        assert.ok(
            response.suggestions.every(suggestion =>
                suggestion.id.startsWith("healthcare_")
            )
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Changing historical topics updates suggestions", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Where were you born?",
            { sessionId }
        );

        assert.ok(response.suggestions.length > 0);

        assert.ok(
            response.suggestions.every(suggestion =>
                suggestion.id.startsWith("biography_")
            )
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("General conversation retains session topic suggestions", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const response = generateResponse(
            "Thank you",
            { sessionId }
        );

        assert.ok(response.suggestions.length > 0);

        assert.ok(
            response.suggestions.every(suggestion =>
                suggestion.id.startsWith("healthcare_")
            )
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Explored conversation branches receive lower priority", () => {
    const sessionId = createSession();

    try {
        const initialResponse = generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        const selectedSuggestion =
            initialResponse.suggestions[0];

        const response = generateResponse(
            selectedSuggestion.message,
            { sessionId }
        );

        assert.equal(
            response.suggestions.at(-1).id,
            selectedSuggestion.id
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Resetting a session restores default suggestions", () => {
    const sessionId = createSession();

    try {
        generateResponse(
            "What is Obamacare?",
            { sessionId }
        );

        resetSession(sessionId);

        const response = generateResponse(
            "Hello",
            { sessionId }
        );

        assert.equal(response.suggestions.length, 3);

        assert.ok(
            response.suggestions.every(suggestion =>
                suggestion.id.startsWith("default_")
            )
        );
    } finally {
        deleteSession(sessionId);
    }
});

test("Suggestions preserve existing response validity", () => {
    const response = generateResponse(
        "What is Obamacare?"
    );

    assert.ok(isValidResponse(response));
    assert.ok(response.sources.length > 0);
    assert.ok(response.suggestions.length > 0);
});
