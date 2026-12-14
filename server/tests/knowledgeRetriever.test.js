
import test from "node:test";
import assert from "node:assert/strict";

import {
    getRecordById,
    resolveSources,
    getRelatedRecords,
    scoreRecord,
    retrieveGeneralConversation,
    retrieveKnowledge,
    resolveContextualIntent,
    scoreContextualRecord,
    matchesHistoricalDirection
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


test("Resolves contextual challenge intent", () => {
    assert.equal(
        resolveContextualIntent(
            "What were the challenges?",
            "follow_up"
        ),
        "challenges"
    );
});

test("Resolves contextual outcome intent", () => {
    assert.equal(
        resolveContextualIntent(
            "What were the outcomes?",
            "follow_up"
        ),
        "achievements"
    );
});

test("Resolves contextual objectives intent", () => {
    assert.equal(
        resolveContextualIntent(
            "What were the objectives?",
            "unknown"
        ),
        "explanation"
    );
});

test("Converts unknown contextual intent into follow-up", () => {
    assert.equal(
        resolveContextualIntent(
            "Tell me more",
            "unknown"
        ),
        "follow_up"
    );
});

test("Preserves recognised contextual intent", () => {
    assert.equal(
        resolveContextualIntent(
            "Tell me more",
            "explanation"
        ),
        "explanation"
    );
});

test("Retrieves historical knowledge using healthcare context", () => {
    const result = retrieveKnowledge(
        "Tell me more",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.topic.topic, "healthcare");
    assert.equal(result.topic.contextual, true);
    assert.ok(result.records.length > 0);
});

test("Retrieves historical knowledge using economy context", () => {
    const result = retrieveKnowledge(
        "Tell me more",
        {
            context: {
                currentTopic: "economy",
                lastRecordIds: []
            }
        }
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.topic.topic, "economy");
    assert.ok(result.records.length > 0);
});

test("Retrieves healthcare challenges from contextual questions", () => {
    const result = retrieveKnowledge(
        "What were the challenges?",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.intent.intent, "challenges");
    assert.equal(result.records[0].record.id, "K017");
});

test("Retrieves healthcare outcomes from contextual questions", () => {
    const result = retrieveKnowledge(
        "What were the outcomes?",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.intent.intent, "achievements");
    assert.equal(result.records[0].record.id, "K016");
});

test("Retrieves healthcare objectives from contextual questions", () => {
    const result = retrieveKnowledge(
        "What were the objectives?",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K016"]
            }
        }
    );

    assert.equal(result.mode, "historical");
    assert.equal(result.records[0].record.id, "K015");
});

test("Contextual retrieval includes historical sources", () => {
    const result = retrieveKnowledge(
        "Tell me more",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.ok(result.sources.length > 0);
});

test("Contextual retrieval respects the requested record limit", () => {
    const result = retrieveKnowledge(
        "Tell me more",
        {
            limit: 2,
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.records.length, 2);
});

test("Contextual retrieval remains within the remembered topic", () => {
    const result = retrieveKnowledge(
        "Tell me more",
        {
            limit: 5,
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.ok(result.records.length > 0);

    assert.ok(
        result.records.every(
            item => item.record.topic === "healthcare"
        )
    );
});

test("Explicit new topics override historical context", () => {
    const result = retrieveKnowledge(
        "Tell me about education",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.topic.topic, "education");
    assert.notEqual(result.topic.contextual, true);
});

test("Greetings remain general despite historical context", () => {
    const result = retrieveKnowledge(
        "Hello",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.mode, "general");
    assert.deepEqual(result.records, []);
});

test("Gratitude remains general despite historical context", () => {
    const result = retrieveKnowledge(
        "Thank you",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.equal(result.mode, "general");
    assert.deepEqual(result.records, []);
});

test("Unrelated messages do not inherit historical knowledge", () => {
    const result = retrieveKnowledge(
        "Purple elephants",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["K015"]
            }
        }
    );

    assert.deepEqual(result.records, []);
});

test("Missing context preserves existing retrieval behaviour", () => {
    const original = retrieveKnowledge(
        "What is Obamacare?"
    );

    const contextual = retrieveKnowledge(
        "What is Obamacare?",
        { context: null }
    );

    assert.deepEqual(contextual, original);
});

test("Contextual retrieval ignores invalid historical record IDs", () => {
    const result = retrieveKnowledge(
        "Tell me more",
        {
            context: {
                currentTopic: "healthcare",
                lastRecordIds: ["invalid-record"]
            }
        }
    );

    assert.equal(result.mode, "historical");
    assert.ok(result.records.length > 0);
});

test("Contextual scoring recognises previously discussed records", () => {
    const record = getRecordById("K015");

    const result = scoreContextualRecord(
        "Tell me more",
        "follow_up",
        record,
        {
            lastRecordIds: ["K015"]
        }
    );

    assert.equal(result.previouslyDiscussed, true);
});

test("Contextual expansion discourages unnecessary repetition", () => {
    const record = getRecordById("K015");

    const result = scoreContextualRecord(
        "Tell me more",
        "follow_up",
        record,
        {
            lastRecordIds: ["K015"]
        }
    );

    assert.equal(result.contextScore, -2);
});

test("Contextual scoring prioritises healthcare challenges", () => {
    const objectives = scoreContextualRecord(
        "What were the challenges?",
        "challenges",
        getRecordById("K015")
    );

    const challenges = scoreContextualRecord(
        "What were the challenges?",
        "challenges",
        getRecordById("K017")
    );

    assert.ok(challenges.score > objectives.score);
});

test("Contextual scoring prioritises healthcare outcomes", () => {
    const objectives = scoreContextualRecord(
        "What were the outcomes?",
        "achievements",
        getRecordById("K015")
    );

    const outcomes = scoreContextualRecord(
        "What were the outcomes?",
        "achievements",
        getRecordById("K016")
    );

    assert.ok(outcomes.score > objectives.score);
});

test("Contextual retrieval does not modify supplied context", () => {
    const context = {
        currentTopic: "healthcare",
        previousTopic: "economy",
        lastRecordIds: ["K015"]
    };

    const original = structuredClone(context);

    retrieveKnowledge(
        "Tell me more",
        { context }
    );

    assert.deepEqual(context, original);
});



/* Stage 8 — Historical retrieval refinement */

test("Recognises healthcare challenge direction", () => {
    assert.equal(
        matchesHistoricalDirection(
            "What difficulties did you face?",
            "challenges",
            getRecordById("K017")
        ),
        true
    );
});

test("Recognises presidential challenge direction", () => {
    assert.equal(
        matchesHistoricalDirection(
            "What challenges did you face?",
            "challenges",
            getRecordById("K020")
        ),
        true
    );
});

test("Recognises historical outcome direction", () => {
    assert.equal(
        matchesHistoricalDirection(
            "Was Obamacare successful?",
            "achievements",
            getRecordById("K016")
        ),
        true
    );
});

test("Recognises explicitly requested objectives", () => {
    assert.equal(
        matchesHistoricalDirection(
            "What was the purpose of Obamacare?",
            "explanation",
            getRecordById("K015")
        ),
        true
    );
});

test("General explanations do not force objectives", () => {
    assert.equal(
        matchesHistoricalDirection(
            "What is Obamacare?",
            "explanation",
            getRecordById("K015")
        ),
        false
    );
});

test("Unrelated records do not match historical direction", () => {
    assert.equal(
        matchesHistoricalDirection(
            "What challenges did you face?",
            "challenges",
            getRecordById("K010")
        ),
        false
    );
});

test("Missing records are handled safely", () => {
    assert.equal(
        matchesHistoricalDirection(
            "What challenges did you face?",
            "challenges",
            null
        ),
        false
    );
});

test("Historical direction contributes to record relevance", () => {
    const result = scoreRecord(
        "What challenges did you face as president?",
        "challenges",
        getRecordById("K020")
    );

    assert.equal(result.directionMatched, true);
    assert.ok(result.score >= 8);
});

const refinedRetrievalExamples = [
    [
        "What challenges did you face as president?",
        "K020"
    ],
    [
        "What difficulties did you face during your presidency?",
        "K020"
    ],
    [
        "What obstacles did you face as president?",
        "K020"
    ],
    [
        "Was Obamacare successful?",
        "K016"
    ],
    [
        "What were the benefits of Obamacare?",
        "K016"
    ],
    [
        "What were the limitations of Obamacare?",
        "K017"
    ],
    [
        "What difficulties did you face with Obamacare?",
        "K017"
    ],
    [
        "What was the purpose of Obamacare?",
        "K015"
    ],
    [
        "What were the objectives of Obamacare?",
        "K015"
    ],
    [
        "Tell me about your presidency",
        "K010"
    ],
    [
        "Tell me about your first term",
        "K011"
    ],
    [
        "Tell me about your second term",
        "K012"
    ],
    [
        "What is Obamacare?",
        "K015"
    ],
    [
        "Tell me about healthcare marketplaces",
        "K016"
    ]
];

for (const [message, expectedId] of refinedRetrievalExamples) {
    test(`Refined retrieval: ${message}`, () => {
        const result = retrieveKnowledge(message);

        assert.equal(result.mode, "historical");
        assert.equal(
            result.records[0].record.id,
            expectedId
        );
    });
}

test("Directional retrieval preserves source attribution", () => {
    const result = retrieveKnowledge(
        "What challenges did you face as president?"
    );

    const expectedIds = getRecordById("K020").sourceIds;

    assert.ok(result.sources.length > 0);

    assert.deepEqual(
        result.sources.map(source => source.id).sort(),
        [...expectedIds].sort()
    );
});

test("Directional retrieval remains within the selected topic", () => {
    const result = retrieveKnowledge(
        "What challenges did you face as president?",
        {
            limit: 3,
            expandRelated: true
        }
    );

    assert.ok(result.records.length > 0);

    assert.ok(
        result.records.every(item =>
            item.record.topic === "presidency"
        )
    );
});

test("Directional retrieval does not force unfamiliar topics", () => {
    const result = retrieveKnowledge(
        "What are the challenges of quantum computing?"
    );

    assert.notEqual(result.mode, "historical");
    assert.equal(result.records.length, 0);
});

test("Everyday questions remain conversational", () => {
    const result = retrieveKnowledge(
        "What is your favourite movie?"
    );

    assert.equal(result.mode, "general");
    assert.equal(result.records.length, 0);
});
