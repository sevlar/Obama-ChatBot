
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
    scoreTopic,
    matchTopics,
    getResponseStrategy
} from "../engine/topicMatcher.js";

const examples = [
    ["Where were you born?", "biography"],
    ["Tell me about Michelle Obama", "family"],
    ["Tell me about Harvard Law School", "education"],
    ["What did you do before politics?", "career"],
    ["Tell me about the 2008 election", "elections"],
    ["Tell me about your presidency", "presidency"],
    ["What happened during the financial crisis?", "economy"],
    ["What is Obamacare?", "healthcare"],
    ["Tell me about civil rights", "equality"],
    ["What is DACA?", "immigration"],
    ["Tell me about the Paris Agreement", "climate"],
    ["Tell me about foreign policy", "foreign_policy"],
    ["Tell me about the Nobel Peace Prize", "achievements"],
    ["What is your leadership style?", "leadership"],
    ["Tell me about your farewell address", "speeches"],
    ["What is your legacy?", "legacy"]
];

for (const [message, expected] of examples) {
    test(`Matches "${message}" to ${expected}`, () => {
        assert.equal(
            matchTopics(message).topic,
            expected
        );
    });
}

test("Exact phrases receive five points", () => {
    assert.equal(
        matchTopics("Affordable Care Act").score,
        5
    );
});

test("Aliases receive four points", () => {
    assert.equal(
        matchTopics("Obamacare").score,
        4
    );
});

test("Primary keywords receive three points", () => {
    assert.equal(
        matchTopics("Healthcare").score,
        3
    );
});

test("Related keywords receive one point", () => {
    assert.equal(
        matchTopics("Coverage").score,
        1
    );
});

test("Distinct matches contribute to the total", () => {
    assert.equal(
        matchTopics("Obamacare insurance coverage").score,
        8
    );
});

test("Repeated keywords are counted once", () => {
    assert.equal(
        matchTopics("Obamacare Obamacare").score,
        4
    );
});

test("Overlapping phrases are not counted twice", () => {
    const result = matchTopics("Affordable Care Act");

    assert.equal(result.score, 5);
    assert.equal(result.matches.length, 1);
});

test("Repeated exact phrases do not inflate scores", () => {
    const result = matchTopics(
        "Affordable Care Act Affordable Care Act"
    );

    assert.equal(result.score, 5);
});

test("Partial word matches are prevented", () => {
    assert.equal(
        matchTopics("Scare").score,
        0
    );
});

test("Unfamiliar topics use the general strategy", () => {
    const result = matchTopics("Purple elephants");

    assert.equal(result.topic, null);
    assert.equal(result.score, 0);
    assert.equal(result.strategy, "general");
});

test("Equal topic scores are marked as ambiguous", () => {
    const result = matchTopics("Healthcare economy");

    assert.equal(result.score, 3);
    assert.equal(result.ambiguous, true);
});

test("Returns alternative matching topics", () => {
    const result = matchTopics(
        "Obamacare and climate change"
    );

    assert.equal(result.topic, "climate");

    assert.ok(
        result.alternatives.some(
            item => item.topic === "healthcare"
        )
    );
});

test("Handles empty input safely", () => {
    assert.equal(matchTopics("").topic, null);
});

test("Handles non-string input safely", () => {
    assert.equal(matchTopics(null).score, 0);
});

test("Response strategy respects all score bands", () => {
    assert.equal(getResponseStrategy(0), "general");
    assert.equal(getResponseStrategy(1), "thematic");
    assert.equal(getResponseStrategy(2), "thematic");
    assert.equal(getResponseStrategy(3), "topic_specific");
    assert.equal(getResponseStrategy(5), "topic_specific");
    assert.equal(getResponseStrategy(6), "detailed_historical");
    assert.equal(getResponseStrategy(9), "detailed_historical");
    assert.equal(getResponseStrategy(10), "broader_historical");
});

test("Identical phrases across groups are counted once", () => {
    const topic = {
        id: "example",
        label: "Example",
        exactPhrases: ["healthcare"],
        aliases: ["healthcare"],
        primaryKeywords: ["healthcare"],
        relatedKeywords: ["healthcare"]
    };

    assert.equal(
        scoreTopic("Healthcare", topic).score,
        5
    );
});

test("All historical records have a defined topic", () => {
    const knowledge = JSON.parse(
        readFileSync(
            new URL("../data/knowledge.json", import.meta.url),
            "utf8"
        )
    );

    const topics = JSON.parse(
        readFileSync(
            new URL("../data/topics.json", import.meta.url),
            "utf8"
        )
    );

    const topicIds = new Set(
        topics.map(topic => topic.id)
    );

    for (const record of knowledge) {
        assert.ok(
            topicIds.has(record.topic),
            `Missing topic for ${record.id}: ${record.topic}`
        );
    }
});

test("Topic definitions contain unique IDs", () => {
    const topics = JSON.parse(
        readFileSync(
            new URL("../data/topics.json", import.meta.url),
            "utf8"
        )
    );

    assert.equal(
        new Set(topics.map(topic => topic.id)).size,
        topics.length
    );
});
