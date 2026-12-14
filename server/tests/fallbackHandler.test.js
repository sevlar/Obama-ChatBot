
import test from "node:test";
import assert from "node:assert/strict";

import {
    selectGeneralPattern,
    formatTopicLabel,
    selectGeneralFollowUp,
    buildGeneralResponse,
    buildClarificationResponse,
    buildUnfamiliarResponse,
    buildDefaultResponse,
    handleFallback
} from "../engine/fallbackHandler.js";

import {
    retrieveKnowledge
} from "../engine/knowledgeRetriever.js";

const alwaysFirst = () => 0;
const highRandom = () => 0.99;

const samplePattern = {
    id: "TEST001",
    intent: "advice",
    topic: "education",
    keywords: ["university"],
    responses: [
        "Keep working towards your goals.",
        "Progress takes time."
    ],
    followUps: [
        "What are you studying?"
    ]
};

const sampleMatches = [
    {
        pattern: samplePattern,
        score: 5,
        matchedKeywords: ["university"],
        intentMatched: true
    }
];

test("Selects a relevant general conversation pattern", () => {
    assert.equal(
        selectGeneralPattern(sampleMatches, "advice").id,
        "TEST001"
    );
});

test("Intent-only matches are not selected", () => {
    const matches = [
        {
            pattern: samplePattern,
            score: 2,
            matchedKeywords: [],
            intentMatched: true
        }
    ];

    assert.equal(
        selectGeneralPattern(matches, "advice"),
        null
    );
});

test("Incompatible intents are excluded", () => {
    assert.equal(
        selectGeneralPattern(sampleMatches, "farewell"),
        null
    );
});

test("Unknown intents can use relevant keyword matches", () => {
    assert.equal(
        selectGeneralPattern(sampleMatches, "unknown").id,
        "TEST001"
    );
});

test("Empty general matches are handled safely", () => {
    assert.equal(selectGeneralPattern([]), null);
});

test("Invalid general matches are handled safely", () => {
    assert.equal(selectGeneralPattern(null), null);
});

test("Formats topic identifiers into readable labels", () => {
    assert.equal(
        formatTopicLabel("foreign_policy"),
        "foreign policy"
    );
});

test("Missing topic identifiers use a default label", () => {
    assert.equal(
        formatTopicLabel(null),
        "that subject"
    );
});

test("Selects a relevant general follow-up", () => {
    assert.equal(
        selectGeneralFollowUp(
            samplePattern,
            "Keep working towards your goals.",
            { random: alwaysFirst }
        ),
        "What are you studying?"
    );
});

test("Avoids adding multiple follow-up questions", () => {
    assert.equal(
        selectGeneralFollowUp(
            samplePattern,
            "How are your studies going?",
            { random: alwaysFirst }
        ),
        ""
    );
});

test("General follow-up probability is respected", () => {
    assert.equal(
        selectGeneralFollowUp(
            samplePattern,
            "Keep working towards your goals.",
            { random: highRandom }
        ),
        ""
    );
});

test("Constructs a general conversation response", () => {
    assert.equal(
        buildGeneralResponse(
            samplePattern,
            "advice",
            { random: alwaysFirst }
        ),
        "Keep working towards your goals."
    );
});

test("Missing general patterns return empty text", () => {
    assert.equal(
        buildGeneralResponse(null, "advice"),
        ""
    );
});

test("General responses support variation", () => {
    const result = buildGeneralResponse(
        samplePattern,
        "advice",
        {
            random: highRandom,
            includeFollowUp: false
        }
    );

    assert.equal(result, "Progress takes time.");
});

test("Constructs clarification for multiple topics", () => {
    const result = buildClarificationResponse(
        {
            topic: "healthcare",
            ambiguous: true,
            alternatives: [
                { topic: "economy", score: 3 }
            ]
        },
        { random: alwaysFirst }
    );

    assert.ok(result.includes("healthcare"));
    assert.ok(result.includes("economy"));
    assert.ok(result.includes("?"));
});

test("Constructs clarification for a single topic", () => {
    const result = buildClarificationResponse(
        {
            topic: "foreign_policy",
            ambiguous: false
        },
        { random: alwaysFirst }
    );

    assert.ok(result.includes("foreign policy"));
});

test("Clarification handles missing topics safely", () => {
    const result = buildClarificationResponse(
        null,
        { random: alwaysFirst }
    );

    assert.ok(result.length > 0);
});

test("Unfamiliar factual responses acknowledge limitations", () => {
    const result = buildUnfamiliarResponse({
        random: alwaysFirst
    });

    assert.ok(
        result.includes("reliable information")
    );
});

test("Default responses continue the conversation", () => {
    const result = buildDefaultResponse({
        random: alwaysFirst
    });

    assert.ok(result.length > 0);
    assert.match(
        result,
        /tell me|hear|perspective|thinking|understand|what you/i
    );
});

test("Handles greetings using general conversation", () => {
    const message = "Hello Obama";

    const result = handleFallback(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "general");
    assert.equal(result.metadata.patternId, "G001");
    assert.ok(result.message.length > 0);
});

test("Handles educational advice using relevant patterns", () => {
    const message = "I'm struggling with university";

    const result = handleFallback(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "general");
    assert.equal(result.metadata.patternId, "G004");
    assert.ok(result.message.length > 0);
});

test("Handles unfamiliar factual questions", () => {
    const message = "What is quantum entanglement?";

    const result = handleFallback(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.equal(
        result.metadata.mode,
        "unfamiliar_factual"
    );

    assert.ok(result.message.length > 0);
});

test("Handles ambiguous historical topics", () => {
    const message = "Healthcare economy";

    const result = handleFallback(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.equal(
        result.metadata.mode,
        "clarification"
    );

    assert.ok(result.message.length > 0);
});

test("Identity responses disclose the simulation", () => {
    const result = handleFallback(
        "Who are you?",
        {
            intent: { intent: "identity" },
            mode: "general"
        },
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "identity");

    assert.ok(
        result.message.includes("not Barack Obama himself")
    );
});

test("Unknown messages receive a conversational response", () => {
    const message = "Purple elephants";

    const result = handleFallback(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "fallback");
    assert.ok(result.message.length > 0);
});

test("Fallback responses contain no historical citations", () => {
    const result = handleFallback(
        "Hello",
        retrieveKnowledge("Hello")
    );

    assert.deepEqual(result.sources, []);
    assert.equal(result.metadata.factCount, 0);
});

test("Fallback responses contain personality metadata", () => {
    const result = handleFallback(
        "Hello",
        retrieveKnowledge("Hello")
    );

    assert.ok(result.metadata.tone);
    assert.ok(result.metadata.intent);
});

test("Fallback responses contain no unresolved placeholders", () => {
    const result = handleFallback(
        "Healthcare economy",
        retrieveKnowledge("Healthcare economy"),
        { random: alwaysFirst }
    );

    assert.doesNotMatch(
        result.message,
        /\{\w+\}/
    );
});

test("Missing retrieval results are handled safely", () => {
    const result = handleFallback("Hello", null);

    assert.ok(result.message.length > 0);
});

test("Empty input does not cause a fallback exception", () => {
    const result = handleFallback("", {});

    assert.ok(result.message.length > 0);
});


/* Stage 8 — Everyday conversation expansion */

const everydayExamples = [
    ["Do you like pizza?", "G024"],
    ["What music do you listen to?", "G025"],
    ["What is your favourite movie?", "G026"],
    ["Do you enjoy basketball?", "G027"],
    ["What do you think about travel?", "G028"],
    ["How do I make new friends?", "G029"],
    ["I am bored", "G030"],
    ["How can I stop procrastinating?", "G031"],
    ["How can I build better habits?", "G032"],
    ["What do you think about AI?", "G033"],
    ["I feel overwhelmed", "G034"],
    ["Do you enjoy reading?", "G035"],
    ["Tell me a joke", "G013"],
    ["How are you?", "G002"],
    ["How can I become more confident?", "G009"],
    ["How can I prepare for an interview?", "G006"],
    ["What do you think about video games?", "G040"],
    ["How can I improve my grades?", "G004"],
    ["I had a long day", "G016"]
];

for (const [message, expectedId] of everydayExamples) {
    test(`Expanded conversation: ${message}`, () => {
        const result = handleFallback(
            message,
            retrieveKnowledge(message),
            {
                random: alwaysFirst,
                includeFollowUp: false
            }
        );

        assert.equal(result.metadata.mode, "general");

        assert.equal(
            result.metadata.patternId,
            expectedId
        );

        assert.ok(result.message.trim().length > 0);
        assert.deepEqual(result.sources, []);
        assert.equal(result.metadata.factCount, 0);
    });
}

test("Advice can use relevant everyday patterns", () => {
    const matches = [
        {
            pattern: {
                id: "TEST002",
                intent: "everyday_conversation"
            },
            score: 3,
            matchedKeywords: ["travel"]
        }
    ];

    assert.equal(
        selectGeneralPattern(matches, "advice").id,
        "TEST002"
    );
});

test("Specific keywords resolve equal pattern scores", () => {
    const matches = [
        {
            pattern: {
                id: "GENERIC",
                intent: "everyday_conversation"
            },
            score: 5,
            matchedKeywords: ["food"]
        },
        {
            pattern: {
                id: "SPECIFIC",
                intent: "everyday_conversation"
            },
            score: 5,
            matchedKeywords: ["pizza toppings"]
        }
    ];

    assert.equal(
        selectGeneralPattern(
            matches,
            "everyday_conversation"
        ).id,
        "SPECIFIC"
    );
});

test("Everyday conversation does not select farewells", () => {
    const matches = [
        {
            pattern: {
                id: "FAREWELL",
                intent: "farewell"
            },
            score: 5,
            matchedKeywords: ["goodbye"]
        }
    ];

    assert.equal(
        selectGeneralPattern(
            matches,
            "everyday_conversation"
        ),
        null
    );
});

test("Expanded conversation preserves response variation", () => {
    const message = "Do you like pizza?";
    const retrieval = retrieveKnowledge(message);

    const first = handleFallback(
        message,
        retrieval,
        {
            random: alwaysFirst,
            includeFollowUp: false
        }
    );

    const second = handleFallback(
        message,
        retrieval,
        {
            random: highRandom,
            includeFollowUp: false
        }
    );

    assert.equal(first.metadata.patternId, "G024");
    assert.equal(second.metadata.patternId, "G024");
    assert.notEqual(first.message, second.message);
});

test("Unrecognised messages continue receiving responses", () => {
    const message = "Purple elephants";

    const result = handleFallback(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "fallback");
    assert.ok(result.message.length > 0);
});


import { findPreferencePattern } from "../engine/preferenceEngine.js";

for (const message of ["Do you like Snickers?", "Are you a fan of chocolate?", "Do you like pineapple on pizza?", "Do you play Minecraft?", "Do you like cats?", "What is your favourite colour?", "Do you like rainy days?", "Do you like me?"]) {
    test(`Simulated preference: ${message}`, () => {
        const result = handleFallback(message, retrieveKnowledge(message), { random: alwaysFirst });
        assert.equal(result.metadata.mode, "general");
        assert.equal(result.metadata.intent, "everyday_conversation");
        assert.deepEqual(result.sources, []);
        assert.doesNotMatch(result.message, /reliable information|outside the information/i);
        assert.ok(findPreferencePattern(message));
    });
}
for (const message of ["Do you like Obamacare?", "Do you like violence?", "Do you like Snickers and political violence?", "Did you eat Snickers as president?"]) {
    test(`Preference guard: ${message}`, () => assert.equal(findPreferencePattern(message), null));
}
