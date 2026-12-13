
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
        record.facts.some(fact =>
            result.message.includes(fact)
        )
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
