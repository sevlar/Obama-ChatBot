
import test from "node:test";
import assert from "node:assert/strict";

import {
    determineFactLimit,
    collectFacts,
    formatFacts,
    renderTemplate,
    getHistoricalTemplate,
    getHistoricalFollowUp,
    buildHistoricalResponse
} from "../engine/responseBuilder.js";

import {
    retrieveKnowledge
} from "../engine/knowledgeRetriever.js";

const alwaysFirst = () => 0;
const highRandom = () => 0.99;

const sampleRecords = [
    {
        record: {
            id: "TEST001",
            facts: [
                "First historical fact.",
                "Second historical fact.",
                "Third historical fact."
            ],
            sourceIds: ["SOURCE001"]
        }
    },
    {
        record: {
            id: "TEST002",
            facts: [
                "First historical fact.",
                "Fourth historical fact."
            ],
            sourceIds: ["SOURCE002"]
        }
    }
];

const depthCases = [
    ["general", 2],
    ["thematic", 2],
    ["topic_specific", 3],
    ["detailed_historical", 5],
    ["broader_historical", 8]
];

for (const [strategy, expected] of depthCases) {
    test(`Determines fact limit for ${strategy}`, () => {
        assert.equal(
            determineFactLimit(strategy),
            expected
        );
    });
}

test("Unknown strategies use the default fact limit", () => {
    assert.equal(determineFactLimit("invalid"), 3);
});

test("Detailed requests increase response depth", () => {
    assert.equal(
        determineFactLimit(
            "topic_specific",
            "Explain this in detail"
        ),
        8
    );
});

test("Brief requests reduce response depth", () => {
    assert.equal(
        determineFactLimit(
            "broader_historical",
            "Give me a short answer"
        ),
        2
    );
});

test("Collects historical facts", () => {
    assert.equal(
        collectFacts(sampleRecords, 8).length,
        4
    );
});

test("Duplicate historical facts are removed", () => {
    const facts = collectFacts(sampleRecords, 8);

    assert.equal(
        facts.filter(
            fact => fact.text === "First historical fact."
        ).length,
        1
    );
});

test("Historical fact limits are respected", () => {
    assert.equal(
        collectFacts(sampleRecords, 2).length,
        2
    );
});

test("Selected facts retain their record IDs", () => {
    const facts = collectFacts(sampleRecords, 8);

    assert.equal(facts[0].recordId, "TEST001");
    assert.equal(facts[3].recordId, "TEST002");
});

test("Selected facts retain their source IDs", () => {
    const facts = collectFacts(sampleRecords, 8);

    assert.deepEqual(
        facts[0].sourceIds,
        ["SOURCE001"]
    );
});

test("Empty historical records are handled safely", () => {
    assert.deepEqual(collectFacts([]), []);
});

test("Invalid historical records are handled safely", () => {
    assert.deepEqual(collectFacts(null), []);
});

test("Zero fact limits return no facts", () => {
    assert.deepEqual(
        collectFacts(sampleRecords, 0),
        []
    );
});

test("Formats historical facts into readable paragraphs", () => {
    const facts = collectFacts(sampleRecords, 8);

    assert.equal(
        formatFacts(facts),
        "First historical fact. Second historical fact.\n\n" +
        "Third historical fact. Fourth historical fact."
    );
});

test("Empty fact collections produce empty text", () => {
    assert.equal(formatFacts([]), "");
});

test("Template placeholders are replaced correctly", () => {
    assert.equal(
        renderTemplate("{opening} {facts}", {
            opening: "Let me explain.",
            facts: "Historical information."
        }),
        "Let me explain. Historical information."
    );
});

test("Missing optional placeholders are removed", () => {
    assert.equal(
        renderTemplate("{opening} {facts}", {
            facts: "Historical information."
        }),
        "Historical information."
    );
});

test("Template rendering removes unnecessary spacing", () => {
    assert.equal(
        renderTemplate("  {facts}  \n\n{followUp}", {
            facts: "Historical information."
        }),
        "Historical information."
    );
});

test("Selects an explanation template", () => {
    assert.equal(
        getHistoricalTemplate("explanation", {
            random: alwaysFirst
        }),
        "{opening} {facts}"
    );
});

test("Unknown intents use default historical templates", () => {
    assert.equal(
        getHistoricalTemplate("invalid", {
            random: alwaysFirst
        }),
        "{facts}"
    );
});

test("Historical follow-ups can be selected", () => {
    assert.ok(
        getHistoricalFollowUp("explanation", {
            random: alwaysFirst
        }).length > 0
    );
});

test("Historical follow-up probability is respected", () => {
    assert.equal(
        getHistoricalFollowUp("explanation", {
            random: highRandom
        }),
        ""
    );
});

test("Constructs a historical healthcare response", () => {
    const message = "What is Obamacare?";
    const retrieval = retrieveKnowledge(message);

    const result = buildHistoricalResponse(
        message,
        retrieval,
        { random: alwaysFirst }
    );

    assert.ok(result.message.length > 0);
    assert.equal(result.metadata.mode, "historical");
    assert.equal(result.metadata.topic, "healthcare");
});

test("Constructed responses preserve selected facts", () => {
    const message = "What is Obamacare?";
    const retrieval = retrieveKnowledge(message);

    const result = buildHistoricalResponse(
        message,
        retrieval,
        { random: alwaysFirst }
    );

    const facts = collectFacts(
        retrieval.records,
        result.metadata.factCount
    );

    for (const fact of facts) {
        assert.ok(result.message.includes(fact.text));
    }
});

test("Historical responses contain source references", () => {
    const message = "What is Obamacare?";

    const result = buildHistoricalResponse(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.ok(result.sources.length > 0);

    for (const source of result.sources) {
        assert.ok(source.id);
        assert.ok(source.url);
    }
});

test("Only sources associated with selected facts are returned", () => {
    const message = "What is Obamacare?";
    const retrieval = retrieveKnowledge(message);

    const result = buildHistoricalResponse(
        message,
        retrieval,
        { random: alwaysFirst }
    );

    const facts = collectFacts(
        retrieval.records,
        result.metadata.factCount
    );

    const expectedIds = new Set(
        facts.flatMap(fact => fact.sourceIds)
    );

    assert.ok(
        result.sources.every(source =>
            expectedIds.has(source.id)
        )
    );
});

test("Historical responses contain personality metadata", () => {
    const message = "What is Obamacare?";

    const result = buildHistoricalResponse(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.ok(result.metadata.tone);
    assert.ok(result.metadata.intent);
    assert.ok(result.metadata.strategy);
});

test("Historical responses retain selected record IDs", () => {
    const message = "What is Obamacare?";

    const result = buildHistoricalResponse(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.ok(
        result.metadata.recordIds.includes("K015")
    );
});

test("Follow-up questions can be disabled", () => {
    const message = "What is Obamacare?";

    const result = buildHistoricalResponse(
        message,
        retrieveKnowledge(message),
        {
            random: highRandom,
            includeFollowUp: false
        }
    );

    assert.equal(result.metadata.followUp, "");
});

test("Constructed responses contain no unresolved placeholders", () => {
    const message = "What is Obamacare?";

    const result = buildHistoricalResponse(
        message,
        retrieveKnowledge(message),
        { random: alwaysFirst }
    );

    assert.doesNotMatch(
        result.message,
        /\{\w+\}/
    );
});

test("Missing historical facts return null for fallback handling", () => {
    assert.equal(
        buildHistoricalResponse("Unknown topic", {
            records: []
        }),
        null
    );
});

test("Missing retrieval results are handled safely", () => {
    assert.equal(
        buildHistoricalResponse("Hello", null),
        null
    );
});
