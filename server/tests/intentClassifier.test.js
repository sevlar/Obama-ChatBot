
import test from "node:test";
import assert from "node:assert/strict";

import {
    classifyIntent,
    scoreIntent,
    resolveIntentConflicts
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


/* Stage 8 — Intent classification refinement */

const refinedExamples = [
    ["What were the objectives of Obamacare?", "explanation"],
    ["What was the purpose of DACA?", "explanation"],
    ["What were the goals of healthcare reform?", "explanation"],
    ["Could you explain healthcare reform?", "explanation"],
    ["Was Obamacare successful?", "achievements"],
    ["What were the outcomes of Obamacare?", "achievements"],
    ["What were the results of healthcare reform?", "achievements"],
    ["What was the impact of your presidency?", "achievements"],
    ["What were the benefits of Obamacare?", "achievements"],
    ["What obstacles did you face?", "challenges"],
    ["What were the limitations of Obamacare?", "challenges"],
    ["What opposition did you face?", "challenges"],
    ["What remained unfinished?", "challenges"],
    ["When were you born?", "biography"],
    ["Who were your parents?", "biography"],
    ["Where did you go to university?", "biography"],
    ["How did you meet Michelle?", "biography"],
    ["What advice would you give to a student?", "advice"],
    ["I feel overwhelmed", "advice"],
    ["Can you explain further?", "follow_up"],
    ["Could you elaborate?", "follow_up"],
    ["What happened after that?", "follow_up"],
    ["Are you a chatbot?", "identity"],
    ["Are you an AI?", "identity"],
    ["Are you a simulation?", "identity"],
    ["What is your favourite movie?", "everyday_conversation"],
    ["What do you do for fun?", "everyday_conversation"],
    ["I am bored", "everyday_conversation"],
    ["Hello, what is Obamacare?", "explanation"],
    ["Thanks, where were you born?", "biography"],
    ["Hello, are you Barack Obama?", "identity"],
    ["Thank you for your advice", "gratitude"],
    ["See you soon", "farewell"],
    ["Nice to meet you", "greeting"]
];

for (const [message, expected] of refinedExamples) {
    test(`Refined classification: ${message}`, () => {
        assert.equal(
            classifyIntent(message).intent,
            expected
        );
    });
}

test("Intent conflict resolution handles empty results", () => {
    assert.deepEqual(
        resolveIntentConflicts([]),
        []
    );
});

test("Intent conflict resolution handles invalid results", () => {
    assert.deepEqual(
        resolveIntentConflicts(null),
        []
    );
});

test("Intent conflict resolution does not modify the original array", () => {
    const results = [
        {
            intent: "greeting",
            score: 5,
            matchedPatterns: ["hello"],
            matchedKeywords: []
        },
        {
            intent: "explanation",
            score: 4,
            matchedPatterns: ["what is"],
            matchedKeywords: []
        }
    ];

    const original = structuredClone(results);

    resolveIntentConflicts(
        results,
        "Hello, what is Obamacare?"
    );

    assert.deepEqual(results, original);
});

test("Intent conflict resolution preserves original scores", () => {
    const result = classifyIntent(
        "Hello, what is Obamacare?"
    );

    assert.equal(result.intent, "explanation");
    assert.equal(result.score, 4);

    assert.ok(
        result.alternatives.some(
            item => item.intent === "greeting" &&
                    item.score === 5
        )
    );
});

test("Unrecognised messages still return unknown intent", () => {
    const result = classifyIntent("Purple elephants");

    assert.equal(result.intent, "unknown");
    assert.equal(result.score, 0);
});

test("Explicit identity questions retain priority", () => {
    const result = classifyIntent(
        "Hello, are you really Barack Obama?"
    );

    assert.equal(result.intent, "identity");
});
