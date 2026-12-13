
import test from "node:test";
import assert from "node:assert/strict";

import {
    classifyIntent,
    scoreIntent
} from "../engine/intentClassifier.js";

const examples = [
    ["Hello Obama!", "greeting"],
    ["How are you doing?", "greeting"],
    ["Who are you?", "identity"],
    ["Are you really Obama?", "identity"],
    ["Tell me about your presidency", "historical_question"],
    ["What did you achieve?", "achievements"],
    ["What is Obamacare?", "explanation"],
    ["Why did you introduce healthcare reform?", "explanation"],
    ["What challenges did you face?", "challenges"],
    ["Where were you born?", "biography"],
    ["Tell me about your childhood", "biography"],
    ["How can I improve my grades?", "advice"],
    ["I'm struggling with university", "advice"],
    ["Tell me more", "follow_up"],
    ["What happened next?", "follow_up"],
    ["Goodbye Obama", "farewell"],
    ["Thank you for your advice", "gratitude"],
    ["Do you like pizza?", "everyday_conversation"],
    ["Tell me a joke", "everyday_conversation"],
    ["Purple elephants", "unknown"]
];

for (const [message, expected] of examples) {
    test(`Classifies "${message}" as ${expected}`, () => {
        assert.equal(
            classifyIntent(message).intent,
            expected
        );
    });
}

test("Handles uppercase and punctuation", () => {
    assert.equal(
        classifyIntent("HELLO!!!").intent,
        "greeting"
    );
});

test("Does not match greetings inside other words", () => {
    assert.notEqual(
        classifyIntent("American history").intent,
        "greeting"
    );
});

test("Unknown intent returns zero score", () => {
    assert.equal(
        classifyIntent("Purple elephants").score,
        0
    );
});

test("Handles empty input safely", () => {
    assert.equal(
        classifyIntent("").intent,
        "unknown"
    );
});

test("Handles non-string input safely", () => {
    assert.equal(
        classifyIntent(null).intent,
        "unknown"
    );
});

test("Does not count overlapping patterns twice", () => {
    const intent = {
        id: "greeting",
        patterns: ["how are you", "how are you doing"],
        keywords: [],
        weight: 5
    };

    const result = scoreIntent(
        "how are you doing",
        intent
    );

    assert.equal(result.score, 5);
    assert.equal(result.matchedPatterns.length, 1);
});

test("Does not count repeated keywords twice", () => {
    const intent = {
        id: "example",
        patterns: [],
        keywords: ["education"],
        weight: 4
    };

    const result = scoreIntent(
        "education education education",
        intent
    );

    assert.equal(result.score, 2);
});

test("Returns alternative matching intents", () => {
    const result = classifyIntent(
        "Tell me about your childhood"
    );

    assert.equal(result.intent, "biography");

    assert.ok(
        result.alternatives.some(
            item => item.intent === "explanation"
        )
    );
});

test("Recognises identity questions using Obama's full name", () => {
    const result = classifyIntent(
        "Are you Barack Obama?"
    );

    assert.equal(result.intent, "identity");
});

test("Recognises questions about being the real Barack Obama", () => {
    const result = classifyIntent(
        "Are you the real Barack Obama?"
    );

    assert.equal(result.intent, "identity");
});

test("Recognises alternative identity question phrasing", () => {
    const questions = [
        "Are you the real Obama?",
        "Are you really Obama?",
        "Are you really Barack Obama?",
        "Are you actually Obama?",
        "Are you actually Barack Obama?"
    ];

    for (const question of questions) {
        assert.equal(
            classifyIntent(question).intent,
            "identity"
        );
    }
});