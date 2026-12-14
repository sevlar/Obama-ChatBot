
import test from "node:test";
import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import {
    getConversationalFact,
    collectFacts
} from "../engine/responseBuilder.js";

import {
    generateResponse
} from "../engine/conversationEngine.js";

const knowledge = JSON.parse(
    readFileSync(
        new URL("../data/knowledge.json", import.meta.url),
        "utf8"
    )
);

const alwaysFirst = () => 0;

const sampleRecord = {
    id: "TEST001",
    facts: [
        "Obama attended university.",
        "Obama studied law."
    ],
    firstPersonFacts: [
        "I attended university.",
        "I studied law."
    ],
    sourceIds: ["SOURCE001"]
};

// Knowledge structure

test("All historical records contain first-person facts", () => {
    for (const record of knowledge) {
        assert.ok(
            Array.isArray(record.firstPersonFacts),
            `${record.id} has no first-person facts`
        );
    }
});

test("First-person facts correspond to original facts", () => {
    for (const record of knowledge) {
        assert.equal(
            record.firstPersonFacts.length,
            record.facts.length,
            `${record.id} has mismatched fact counts`
        );
    }
});

test("All first-person facts contain valid text", () => {
    for (const record of knowledge) {
        for (const fact of record.firstPersonFacts) {
            assert.equal(typeof fact, "string");
            assert.ok(fact.trim().length > 0);
        }
    }
});

test("Historical records retain their source references", () => {
    for (const record of knowledge) {
        assert.ok(Array.isArray(record.sourceIds));
        assert.ok(record.sourceIds.length > 0);
    }
});

// Conversational fact selection

test("Selects the authored first-person fact", () => {
    assert.equal(
        getConversationalFact(sampleRecord, 0),
        "I attended university."
    );
});

test("Selects the corresponding first-person fact index", () => {
    assert.equal(
        getConversationalFact(sampleRecord, 1),
        "I studied law."
    );
});

test("Falls back to original facts when necessary", () => {
    assert.equal(
        getConversationalFact({
            facts: ["Historical information."]
        }, 0),
        "Historical information."
    );
});

test("Empty first-person facts use the original wording", () => {
    assert.equal(
        getConversationalFact({
            facts: ["Historical information."],
            firstPersonFacts: ["   "]
        }, 0),
        "Historical information."
    );
});

test("Missing historical facts are handled safely", () => {
    assert.equal(
        getConversationalFact(null, 0),
        ""
    );
});

test("Invalid fact indexes are handled safely", () => {
    assert.equal(
        getConversationalFact(sampleRecord, 10),
        ""
    );
});

test("Invalid first-person facts use original wording", () => {
    assert.equal(
        getConversationalFact({
            facts: ["Historical information."],
            firstPersonFacts: [123]
        }, 0),
        "Historical information."
    );
});

// Fact collection

test("Collected facts use first-person wording", () => {
    const facts = collectFacts([
        { record: sampleRecord }
    ]);

    assert.equal(
        facts[0].text,
        "I attended university."
    );
});

test("First-person facts retain historical record IDs", () => {
    const facts = collectFacts([
        { record: sampleRecord }
    ]);

    assert.equal(facts[0].recordId, "TEST001");
});

test("First-person facts retain source references", () => {
    const facts = collectFacts([
        { record: sampleRecord }
    ]);

    assert.deepEqual(
        facts[0].sourceIds,
        ["SOURCE001"]
    );
});

test("First-person fact collection respects depth limits", () => {
    const facts = collectFacts([
        { record: sampleRecord }
    ], 1);

    assert.equal(facts.length, 1);
});

test("Original historical facts are not modified", () => {
    const original = structuredClone(sampleRecord);

    collectFacts([{ record: sampleRecord }]);

    assert.deepEqual(sampleRecord, original);
});

test("Duplicate original facts are removed", () => {
    const facts = collectFacts([
        { record: sampleRecord },
        { record: sampleRecord }
    ], 8);

    assert.equal(facts.length, 2);
});

// Complete conversation engine

test("Birth responses use first-person language", () => {
    const result = generateResponse(
        "Where were you born?",
        { random: alwaysFirst }
    );

    assert.match(
        result.message,
        /\bI\b.*was born/i
    );

    assert.match(result.message, /Honolulu/i);
});

test("Presidency responses use first-person language", () => {
    const result = generateResponse(
        "Tell me about your presidency",
        { random: alwaysFirst }
    );

    assert.match(
        result.message,
        /\b(I|my)\b/i
    );

    assert.equal(
        result.metadata.mode,
        "historical"
    );
});

test("Healthcare responses use conversational perspective", () => {
    const result = generateResponse(
        "What is Obamacare?",
        { random: alwaysFirst }
    );

    assert.match(
        result.message,
        /my presidency/i
    );

    assert.match(
        result.message,
        /Affordable Care Act/i
    );
});

test("First-person historical responses retain citations", () => {
    const result = generateResponse(
        "Where were you born?",
        { random: alwaysFirst }
    );

    assert.ok(result.sources.length > 0);

    assert.ok(
        result.metadata.recordIds.includes("K001")
    );
});

test("First-person responses preserve simulation disclosure", () => {
    const result = generateResponse(
        "Are you really Barack Obama?",
        { random: alwaysFirst }
    );

    assert.match(
        result.message,
        /educational|simulation/i
    );
});

test("First-person conversion does not affect unknown messages", () => {
    const result = generateResponse(
        "Purple elephants",
        { random: alwaysFirst }
    );

    assert.ok(result.message.trim().length > 0);
    assert.equal(result.sources.length, 0);
});
