
import test from "node:test";
import assert from "node:assert/strict";

import {
    retrieveKnowledge,
    expandRelatedRecords,
    getRecordById,
    scoreRecord
} from "../engine/knowledgeRetriever.js";

import {
    generateResponse
} from "../engine/conversationEngine.js";

const alwaysFirst = () => 0;

const primary = scoreRecord(
    "What is Obamacare?",
    "explanation",
    getRecordById("K015")
);

test("Expansion preserves the primary historical record", () => {
    const result = expandRelatedRecords([primary]);

    assert.equal(result[0].record.id, "K015");
});

test("Expansion retrieves additional related records", () => {
    const result = expandRelatedRecords(
        [primary],
        "Explain Obamacare in detail.",
        "explanation",
        3
    );

    assert.ok(result.length > 1);
});

test("Expansion remains within the original topic", () => {
    const result = expandRelatedRecords([primary]);

    assert.ok(
        result.every(item =>
            item.record.topic === "healthcare"
        )
    );
});

test("Expansion prevents duplicate records", () => {
    const result = expandRelatedRecords([primary]);

    const ids = result.map(item => item.record.id);

    assert.equal(ids.length, new Set(ids).size);
});

test("Expansion respects the record limit", () => {
    const result = expandRelatedRecords(
        [primary],
        "Obamacare",
        "explanation",
        2
    );

    assert.equal(result.length, 2);
});

test("A single record limit prevents expansion", () => {
    const result = expandRelatedRecords(
        [primary],
        "Obamacare",
        "explanation",
        1
    );

    assert.equal(result.length, 1);
});

test("Expansion does not modify the original selection", () => {
    const selected = [primary];
    const original = structuredClone(selected);

    expandRelatedRecords(selected);

    assert.deepEqual(selected, original);
});

test("Empty selections are handled safely", () => {
    assert.deepEqual(expandRelatedRecords([]), []);
});

test("Invalid selections are handled safely", () => {
    assert.deepEqual(expandRelatedRecords(null), []);
});

test("Additional records are identified as related expansion", () => {
    const result = expandRelatedRecords([primary]);

    assert.ok(result.length > 1);

    assert.ok(
        result.slice(1).every(item =>
            item.relatedExpansion === true
        )
    );
});

test("Standard retrieval retains its default record limit", () => {
    const result = retrieveKnowledge(
        "What is Obamacare?"
    );

    assert.equal(result.records.length, 1);
});

test("Detailed retrieval includes additional records", () => {
    const result = retrieveKnowledge(
        "Explain Obamacare in detail.",
        {
            limit: 3,
            expandRelated: true
        }
    );

    assert.equal(result.mode, "historical");
    assert.ok(result.records.length > 1);
});

test("Expanded retrieval preserves source attribution", () => {
    const result = retrieveKnowledge(
        "Explain Obamacare in detail.",
        {
            limit: 3,
            expandRelated: true
        }
    );

    const sourceIds = new Set(
        result.sources.map(source => source.id)
    );

    for (const item of result.records) {
        for (const id of item.record.sourceIds) {
            assert.ok(sourceIds.has(id));
        }
    }
});

test("Detailed answers contain more facts than standard answers", () => {
    const standard = generateResponse(
        "What is Obamacare?",
        { random: alwaysFirst }
    );

    const detailed = generateResponse(
        "What is Obamacare? Explain in detail.",
        { random: alwaysFirst }
    );

    assert.equal(standard.metadata.mode, "historical");
    assert.equal(detailed.metadata.mode, "historical");

    assert.ok(
        detailed.metadata.factCount >
        standard.metadata.factCount
    );
});

test("Brief responses respect the maximum fact limit", () => {
    const result = generateResponse(
        "Explain Obamacare briefly.",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");
    assert.ok(result.metadata.factCount > 0);
    assert.ok(result.metadata.factCount <= 2);
});

test("Detailed responses respect the maximum fact limit", () => {
    const result = generateResponse(
        "Explain Obamacare in detail.",
        { random: alwaysFirst }
    );

    assert.equal(result.metadata.mode, "historical");
    assert.ok(result.metadata.factCount > 0);
    assert.ok(result.metadata.factCount <= 8);
});

test("Detailed responses preserve first-person wording", () => {
    const result = generateResponse(
        "Explain Obamacare in detail.",
        { random: alwaysFirst }
    );

    assert.match(result.message, /\b(I|my|we|our)\b/i);
    assert.match(result.message, /Affordable Care Act/i);
});

test("Detailed responses preserve historical citations", () => {
    const result = generateResponse(
        "Explain Obamacare in detail.",
        { random: alwaysFirst }
    );

    assert.ok(result.sources.length > 0);
    assert.ok(result.metadata.recordIds.length > 1);
});

test("Unfamiliar detailed questions still receive responses", () => {
    const result = generateResponse(
        "Explain quantum entanglement in detail.",
        { random: alwaysFirst }
    );

    assert.ok(result.message.trim().length > 0);
    assert.equal(result.sources.length, 0);
    assert.notEqual(result.metadata.mode, "historical");
});
