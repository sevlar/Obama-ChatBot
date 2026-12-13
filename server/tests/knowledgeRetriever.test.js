
import test from "node:test";
import assert from "node:assert/strict";

import {
    getRecordById,
    resolveSources,
    getRelatedRecords,
    scoreRecord,
    retrieveGeneralConversation,
    retrieveKnowledge
} from "../engine/knowledgeRetriever.js";

test("Retrieves a historical record by ID", () => {
    const record = getRecordById("K015");

    assert.equal(record.id, "K015");
    assert.equal(record.topic, "healthcare");
});

test("Unknown record IDs return null", () => {
    assert.equal(getRecordById("INVALID"), null);
});

test("Resolves historical source references", () => {
    const record = getRecordById("K015");
    const sources = resolveSources(record.sourceIds);

    assert.equal(
        sources.length,
        record.sourceIds.length
    );
});

test("Source objects contain required fields", () => {
    const record = getRecordById("K015");

    for (const source of resolveSources(record.sourceIds)) {
        assert.ok(source.id);
        assert.ok(source.title);
        assert.ok(source.url);
    }
});

test("Duplicate source references are removed", () => {
    const record = getRecordById("K015");
    const id = record.sourceIds[0];

    assert.equal(resolveSources([id, id]).length, 1);
});

test("Unknown source references are handled safely", () => {
    assert.deepEqual(
        resolveSources(["INVALID"]),
        []
    );
});

test("Retrieves related historical records", () => {
    const record = getRecordById("K015");
    const related = getRelatedRecords(record);

    assert.ok(related.length > 0);

    assert.ok(
        related.every(item =>
            record.relatedRecords.includes(item.id)
        )
    );
});

test("Record keywords contribute to relevance", () => {
    const result = scoreRecord(
        "Obamacare",
        "explanation",
        getRecordById("K015")
    );

    assert.ok(result.score > 0);
    assert.ok(result.matchedKeywords.includes("obamacare"));
});

test("Compatible intent contributes to relevance", () => {
    const result = scoreRecord(
        "Obamacare",
        "explanation",
        getRecordById("K015")
    );

    assert.equal(result.intentMatched, true);
});

test("Retrieves healthcare objectives", () => {
    const result = retrieveKnowledge(
        "What is Obamacare?"
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.records[0].record.id, "K015");
});

test("Retrieves healthcare outcomes", () => {
    const result = retrieveKnowledge(
        "What were the outcomes of Obamacare?"
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.records[0].record.id, "K016");
});

test("Retrieves healthcare challenges", () => {
    const result = retrieveKnowledge(
        "What challenges did you face with Obamacare?"
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.records[0].record.id, "K017");
});

test("Retrieves early life information", () => {
    const result = retrieveKnowledge(
        "Where were you born?"
    );

    assert.equal(result.records[0].record.id, "K001");
});

test("Retrieves election information", () => {
    const result = retrieveKnowledge(
        "Tell me about the 2008 election"
    );

    assert.equal(result.records[0].record.id, "K008");
});

test("Retrieves climate information", () => {
    const result = retrieveKnowledge(
        "Tell me about the Paris Agreement"
    );

    assert.equal(result.records[0].record.id, "K021");
});

test("Historical results contain factual information", () => {
    const result = retrieveKnowledge(
        "What is Obamacare?"
    );

    assert.ok(result.records[0].record.facts.length > 0);
});

test("Historical results include relevant sources", () => {
    const result = retrieveKnowledge(
        "What is Obamacare?"
    );

    assert.ok(result.sources.length > 0);

    const expectedIds =
        result.records[0].record.sourceIds;

    assert.ok(
        result.sources.every(source =>
            expectedIds.includes(source.id)
        )
    );
});

test("Greetings remain general conversation", () => {
    const result = retrieveKnowledge("Hello Obama");

    assert.equal(result.mode, "general");
    assert.equal(result.records.length, 0);
});

test("Food preferences remain general conversation", () => {
    const result = retrieveKnowledge(
        "Do you like pizza?"
    );

    assert.equal(result.mode, "general");
    assert.equal(result.sources.length, 0);
});

test("University advice does not retrieve biography", () => {
    const result = retrieveKnowledge(
        "I'm struggling with university"
    );

    assert.equal(result.mode, "general");
    assert.equal(result.records.length, 0);
});

test("Unknown messages retain general conversation", () => {
    const result = retrieveKnowledge(
        "Purple elephants"
    );

    assert.equal(result.mode, "general");
    assert.equal(result.records.length, 0);
});

test("Unfamiliar factual questions are identified", () => {
    const result = retrieveKnowledge(
        "What is quantum entanglement?"
    );

    assert.equal(result.mode, "unfamiliar_factual");
    assert.equal(result.records.length, 0);
});

test("Ambiguous historical topics require clarification", () => {
    const result = retrieveKnowledge(
        "Healthcare economy"
    );

    assert.equal(result.mode, "clarification");
    assert.equal(result.records.length, 0);
});

test("Weak thematic matches do not force historical facts", () => {
    const result = retrieveKnowledge("Coverage");

    assert.equal(result.mode, "general");
});

test("General conversation patterns can be retrieved", () => {
    const results = retrieveGeneralConversation(
        "Hello",
        "greeting"
    );

    assert.ok(results.length > 0);
});

test("Related records remain separate from selected facts", () => {
    const result = retrieveKnowledge(
        "What is Obamacare?"
    );

    const selectedIds = result.records.map(
        item => item.record.id
    );

    assert.ok(
        result.relatedRecords.every(
            record => !selectedIds.includes(record.id)
        )
    );
});

test("Historical retrieval defaults to one record", () => {
    const result = retrieveKnowledge(
        "Tell me about Obamacare insurance coverage"
    );

    assert.equal(result.records.length, 1);
});

test("Supports retrieving multiple relevant records", () => {
    const result = retrieveKnowledge(
        "Tell me about Obamacare insurance coverage",
        { limit: 2 }
    );

    assert.equal(result.records.length, 2);
});

test("Empty input is handled safely", () => {
    const result = retrieveKnowledge("");

    assert.equal(result.mode, "general");
});

test("Non-string input is handled safely", () => {
    const result = retrieveKnowledge(null);

    assert.equal(result.mode, "general");
});
