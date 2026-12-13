
import test from "node:test";
import assert from "node:assert/strict";
import {
    TOPIC_WEIGHTS,
    isContextualFollowUp
} from "../engine/topicMatcher.js";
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


test("Recognises requests for more information", () => {
    assert.equal(
        isContextualFollowUp("Tell me more"),
        true
    );
});

test("Recognises contextual challenge questions", () => {
    assert.equal(
        isContextualFollowUp("What were the challenges?"),
        true
    );
});

test("Recognises contextual outcome questions", () => {
    assert.equal(
        isContextualFollowUp("What were the outcomes?"),
        true
    );
});

test("Recognises questions containing contextual references", () => {
    assert.equal(
        isContextualFollowUp("How did it work?"),
        true
    );
});

test("Recognises contextual importance questions", () => {
    assert.equal(
        isContextualFollowUp("Why was that important?"),
        true
    );
});

test("Does not treat greetings as contextual follow-ups", () => {
    assert.equal(
        isContextualFollowUp("Hello, how are you?"),
        false
    );
});

test("Does not treat gratitude as a contextual follow-up", () => {
    assert.equal(
        isContextualFollowUp("Thank you"),
        false
    );
});

test("Does not treat empty messages as contextual follow-ups", () => {
    assert.equal(
        isContextualFollowUp(""),
        false
    );
});

test("Inherits healthcare context for a follow-up", () => {
    const result = matchTopics(
        "Tell me more",
        { currentTopic: "healthcare" }
    );

    assert.equal(result.topic, "healthcare");
    assert.equal(result.contextual, true);
});

test("Inherits economy context for a follow-up", () => {
    const result = matchTopics(
        "Tell me more",
        { currentTopic: "economy" }
    );

    assert.equal(result.topic, "economy");
    assert.equal(result.contextual, true);
});

test("Applies the configured contextual relevance weight", () => {
    const result = matchTopics(
        "Tell me more",
        { currentTopic: "healthcare" }
    );

    const contextMatch = result.matches.find(
        match => match.type === "context"
    );

    assert.ok(contextMatch);
    assert.equal(
        contextMatch.weight,
        TOPIC_WEIGHTS.context
    );
});

test("Explicit new topics override previous context", () => {
    const result = matchTopics(
        "Tell me about education",
        { currentTopic: "healthcare" }
    );

    assert.equal(result.topic, "education");
    assert.notEqual(result.contextual, true);
});

test("Explicit topics override contextual references", () => {
    const result = matchTopics(
        "Tell me more about Obamacare",
        { currentTopic: "economy" }
    );

    assert.equal(result.topic, "healthcare");
    assert.notEqual(result.contextual, true);
});

test("Greetings do not inherit historical context", () => {
    const result = matchTopics(
        "Hello",
        { currentTopic: "healthcare" }
    );

    assert.equal(result.topic, null);
});

test("Gratitude does not inherit historical context", () => {
    const result = matchTopics(
        "Thank you",
        { currentTopic: "healthcare" }
    );

    assert.equal(result.topic, null);
});

test("Follow-ups without context remain stateless", () => {
    const result = matchTopics("Tell me more");

    assert.equal(result.topic, null);
});

test("Invalid remembered topics are ignored", () => {
    const result = matchTopics(
        "Tell me more",
        { currentTopic: "invalid_topic" }
    );

    assert.equal(result.topic, null);
});

test("Empty context preserves existing matching behaviour", () => {
    const original = matchTopics("What is Obamacare?");

    const contextual = matchTopics(
        "What is Obamacare?",
        {}
    );

    assert.deepEqual(contextual, original);
});

test("Unrelated messages preserve stateless matching", () => {
    const original = matchTopics("Purple elephants");

    const contextual = matchTopics(
        "Purple elephants",
        { currentTopic: "healthcare" }
    );

    assert.deepEqual(contextual, original);
});

test("Contextual matching does not modify supplied context", () => {
    const context = {
        currentTopic: "healthcare",
        previousTopic: "economy"
    };

    const original = structuredClone(context);

    matchTopics("Tell me more", context);

    assert.deepEqual(context, original);
});
