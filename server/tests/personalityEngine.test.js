
import test from "node:test";
import assert from "node:assert/strict";

import {
    getPersonality,
    getTone,
    selectVariation,
    getOpening,
    getReflectiveClosing,
    applyPersonality,
    getIdentityDisclosure
} from "../engine/personalityEngine.js";

const alwaysFirst = () => 0;
const highRandom = () => 0.99;

test("Loads the personality configuration", () => {
    const personality = getPersonality();

    assert.equal(personality.name, "Barack Obama");
    assert.equal(personality.traits.length, 9);
});

test("Personality configuration cannot be modified externally", () => {
    const personality = getPersonality();

    personality.name = "Modified";

    assert.equal(
        getPersonality().name,
        "Barack Obama"
    );
});

const toneCases = [
    ["greeting", "welcoming"],
    ["identity", "informative"],
    ["historical_question", "reflective"],
    ["achievements", "reflective"],
    ["explanation", "informative"],
    ["challenges", "balanced"],
    ["biography", "reflective"],
    ["advice", "encouraging"],
    ["follow_up", "conversational"],
    ["farewell", "respectful"],
    ["gratitude", "respectful"],
    ["everyday_conversation", "conversational"],
    ["unknown", "conversational"]
];

for (const [intent, tone] of toneCases) {
    test(`Maps ${intent} to ${tone}`, () => {
        assert.equal(getTone(intent), tone);
    });
}

test("Unrecognised intents use the default tone", () => {
    assert.equal(
        getTone("invalid_intent"),
        "conversational"
    );
});

test("Selects the first available variation", () => {
    assert.equal(
        selectVariation(["First", "Second"], {
            random: alwaysFirst
        }),
        "First"
    );
});

test("Can select a different variation", () => {
    assert.equal(
        selectVariation(["First", "Second"], {
            random: highRandom
        }),
        "Second"
    );
});

test("Excluded variations are avoided", () => {
    assert.equal(
        selectVariation(["First", "Second"], {
            random: alwaysFirst,
            exclude: ["First"]
        }),
        "Second"
    );
});

test("Empty variation arrays are handled safely", () => {
    assert.equal(selectVariation([]), "");
});

test("Invalid variation inputs are handled safely", () => {
    assert.equal(selectVariation(null), "");
});

test("Variation selection remains available if all are excluded", () => {
    assert.equal(
        selectVariation(["First"], {
            random: alwaysFirst,
            exclude: ["First"]
        }),
        "First"
    );
});

test("Selects an informative opening", () => {
    assert.equal(
        getOpening("explanation", {
            random: alwaysFirst
        }),
        "Let me explain."
    );
});

test("Opening probability is respected", () => {
    assert.equal(
        getOpening("explanation", {
            random: highRandom
        }),
        ""
    );
});

test("Previous openings can be avoided", () => {
    const opening = getOpening("explanation", {
        random: alwaysFirst,
        previousOpening: "Let me explain."
    });

    assert.notEqual(opening, "Let me explain.");
    assert.ok(opening.length > 0);
});

test("Greetings do not receive unnecessary openings", () => {
    assert.equal(
        getOpening("greeting", {
            random: alwaysFirst
        }),
        ""
    );
});

test("Reflective closings are available for advice", () => {
    assert.ok(
        getReflectiveClosing("advice", {
            random: alwaysFirst
        }).length > 0
    );
});

test("Reflective closing probability is respected", () => {
    assert.equal(
        getReflectiveClosing("advice", {
            random: highRandom
        }),
        ""
    );
});

test("Greetings do not receive reflective closings", () => {
    assert.equal(
        getReflectiveClosing("greeting", {
            random: alwaysFirst
        }),
        ""
    );
});

test("Personality preserves the original historical content", () => {
    const original =
        "The Affordable Care Act was signed in 2010.";

    const result = applyPersonality(
        original,
        "explanation",
        { random: alwaysFirst }
    );

    assert.ok(result.text.includes(original));
});

test("Personality adds an appropriate opening", () => {
    const result = applyPersonality(
        "Healthcare reform expanded insurance access.",
        "explanation",
        { random: alwaysFirst }
    );

    assert.equal(result.opening, "Let me explain.");

    assert.ok(
        result.text.startsWith("Let me explain.")
    );
});

test("Duplicate openings are prevented", () => {
    const original =
        "Let me explain. Healthcare reform was important.";

    const result = applyPersonality(
        original,
        "explanation",
        { random: alwaysFirst }
    );

    assert.equal(result.opening, "");
    assert.equal(result.text, original);
});

test("Personality openings can be disabled", () => {
    const original = "Healthcare reform was important.";

    const result = applyPersonality(
        original,
        "explanation",
        {
            random: alwaysFirst,
            allowOpening: false
        }
    );

    assert.equal(result.text, original);
});

test("Reflective closings are disabled by default", () => {
    const result = applyPersonality(
        "Keep working towards your goals.",
        "advice",
        { random: alwaysFirst }
    );

    assert.equal(result.closing, "");
});

test("Reflective closings can be enabled", () => {
    const result = applyPersonality(
        "Keep working towards your goals.",
        "advice",
        {
            random: alwaysFirst,
            allowClosing: true
        }
    );

    assert.ok(result.closing.length > 0);
    assert.ok(result.text.endsWith(result.closing));
});

test("Returns the selected personality tone", () => {
    const result = applyPersonality(
        "Keep working towards your goals.",
        "advice"
    );

    assert.equal(result.tone, "encouraging");
});

test("Empty responses are handled safely", () => {
    const result = applyPersonality("");

    assert.equal(result.text, "");
    assert.equal(result.opening, "");
});

test("Non-string responses are handled safely", () => {
    const result = applyPersonality(null);

    assert.equal(result.text, "");
});

test("Identity disclosure identifies the educational simulation", () => {
    const disclosure = getIdentityDisclosure();

    assert.ok(disclosure.includes("educational chatbot"));
    assert.ok(disclosure.includes("not Barack Obama himself"));
});
