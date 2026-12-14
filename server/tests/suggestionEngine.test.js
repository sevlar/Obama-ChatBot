
import test from "node:test";
import assert from "node:assert/strict";

import {
    MAX_SUGGESTIONS,
    getDefaultSuggestions,
    getTopicSuggestions,
    resolveSuggestionTopic,
    getExploredMessages,
    rankSuggestions,
    generateSuggestions
} from "../engine/suggestionEngine.js";

const healthcareResponse = {
    metadata: {
        mode: "historical",
        topic: "healthcare",
        intent: "explanation"
    }
};

const generalResponse = {
    metadata: {
        mode: "general",
        topic: null,
        intent: "everyday_conversation"
    }
};

test("Maximum suggestion limit is three", () => {
    assert.equal(MAX_SUGGESTIONS, 3);
});

test("Returns three default suggestions", () => {
    assert.equal(
        getDefaultSuggestions().length,
        3
    );
});

test("Default suggestions contain required properties", () => {
    for (const suggestion of getDefaultSuggestions()) {
        assert.ok(suggestion.id);
        assert.ok(suggestion.label);
        assert.ok(suggestion.message);
        assert.ok(suggestion.intent);
    }
});

test("Returns healthcare conversation branches", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    assert.equal(suggestions.length, 3);

    assert.ok(
        suggestions.every(suggestion =>
            suggestion.id.startsWith("healthcare_")
        )
    );
});

test("Returns biography conversation branches", () => {
    assert.equal(
        getTopicSuggestions("biography").length,
        3
    );
});

test("Returns speech conversation branches", () => {
    const suggestions = getTopicSuggestions(
        "speeches"
    );

    assert.equal(suggestions.length, 3);

    assert.ok(
        suggestions.some(suggestion =>
            suggestion.id === "speeches_farewell"
        )
    );
});

test("Unknown topics return no topic branches", () => {
    assert.deepEqual(
        getTopicSuggestions("unknown-topic"),
        []
    );
});

test("Missing topics return no topic branches", () => {
    assert.deepEqual(
        getTopicSuggestions(null),
        []
    );
});

test("Returned default suggestions are independent copies", () => {
    const suggestions = getDefaultSuggestions();

    suggestions[0].label = "Modified";

    assert.notEqual(
        getDefaultSuggestions()[0].label,
        "Modified"
    );
});

test("Returned topic suggestions are independent copies", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    suggestions[0].label = "Modified";

    assert.notEqual(
        getTopicSuggestions("healthcare")[0].label,
        "Modified"
    );
});

test("Historical responses determine the suggestion topic", () => {
    assert.equal(
        resolveSuggestionTopic(healthcareResponse),
        "healthcare"
    );
});

test("New historical topics override previous context", () => {
    assert.equal(
        resolveSuggestionTopic(
            healthcareResponse,
            { currentTopic: "economy" }
        ),
        "healthcare"
    );
});

test("Substantive general responses do not inherit historical context", () => {
    assert.equal(
        resolveSuggestionTopic(
            generalResponse,
            { currentTopic: "healthcare", activeMode: "historical" }
        ),
        null
    );
});

test("Missing context produces no suggestion topic", () => {
    assert.equal(
        resolveSuggestionTopic(generalResponse),
        null
    );
});

test("Invalid context topics are ignored", () => {
    assert.equal(
        resolveSuggestionTopic(
            generalResponse,
            { currentTopic: "invalid-topic" }
        ),
        null
    );
});

test("Explored messages are normalised", () => {
    const messages = getExploredMessages({
        history: [
            {
                userMessage: "What is Obamacare?"
            }
        ]
    });

    assert.ok(
        messages.has("what is obamacare")
    );
});

test("Missing history produces an empty explored set", () => {
    assert.equal(
        getExploredMessages().size,
        0
    );
});

test("Duplicate historical messages are counted once", () => {
    const messages = getExploredMessages({
        history: [
            { userMessage: "Hello" },
            { userMessage: "HELLO!" }
        ]
    });

    assert.equal(messages.size, 1);
});

test("Unexplored suggestions receive higher priority", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    const ranked = rankSuggestions(
        suggestions,
        {
            history: [
                {
                    userMessage:
                        suggestions[0].message
                }
            ]
        }
    );

    assert.equal(
        ranked.at(-1).id,
        suggestions[0].id
    );
});

test("The current message affects suggestion ranking", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    const ranked = rankSuggestions(
        suggestions,
        null,
        suggestions[0].message
    );

    assert.equal(
        ranked.at(-1).id,
        suggestions[0].id
    );
});

test("Duplicate suggestions are removed", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    const ranked = rankSuggestions([
        ...suggestions,
        suggestions[0]
    ]);

    assert.equal(ranked.length, 3);
});

test("Duplicate suggestion messages are removed", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    const ranked = rankSuggestions([
        ...suggestions,
        {
            ...suggestions[0],
            id: "different-id"
        }
    ]);

    assert.equal(ranked.length, 3);
});

test("Explored suggestions remain available", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    const ranked = rankSuggestions(
        suggestions,
        {
            history: suggestions.map(suggestion => ({
                userMessage: suggestion.message
            }))
        }
    );

    assert.equal(ranked.length, 3);
});

test("Ranking does not modify the original suggestions", () => {
    const suggestions = getTopicSuggestions(
        "healthcare"
    );

    const original = structuredClone(suggestions);

    rankSuggestions(
        suggestions,
        null,
        suggestions[0].message
    );

    assert.deepEqual(suggestions, original);
});

test("Historical responses generate contextual suggestions", () => {
    const suggestions = generateSuggestions(
        healthcareResponse
    );

    assert.equal(suggestions.length, 3);

    assert.ok(
        suggestions.every(suggestion =>
            suggestion.id.startsWith("healthcare_")
        )
    );
});

test("General responses generate default suggestions", () => {
    assert.deepEqual(
        generateSuggestions(generalResponse),
        getDefaultSuggestions()
    );
});

test("Social acknowledgements retain relevant topic suggestions", () => {
    const suggestions = generateSuggestions(
        { metadata: { mode: "general", intent: "gratitude" } },
        { currentTopic: "healthcare", activeMode: "historical" }
    );

    assert.deepEqual(
        suggestions,
        getTopicSuggestions("healthcare")
    );
});

test("Farewell responses do not generate suggestions", () => {
    const suggestions = generateSuggestions(
        {
            metadata: {
                mode: "general",
                intent: "farewell"
            }
        },
        { currentTopic: "healthcare" }
    );

    assert.deepEqual(suggestions, []);
});

test("Custom suggestion limits are respected", () => {
    const suggestions = generateSuggestions(
        healthcareResponse,
        null,
        { limit: 1 }
    );

    assert.equal(suggestions.length, 1);
});

test("Suggestion limits cannot exceed the maximum", () => {
    const suggestions = generateSuggestions(
        healthcareResponse,
        null,
        { limit: 100 }
    );

    assert.equal(suggestions.length, 3);
});

test("Zero suggestion limit disables suggestions", () => {
    assert.deepEqual(
        generateSuggestions(
            healthcareResponse,
            null,
            { limit: 0 }
        ),
        []
    );
});

test("Negative suggestion limits produce no suggestions", () => {
    assert.deepEqual(
        generateSuggestions(
            healthcareResponse,
            null,
            { limit: -1 }
        ),
        []
    );
});

test("Invalid suggestion limits use the default maximum", () => {
    const suggestions = generateSuggestions(
        healthcareResponse,
        null,
        { limit: "invalid" }
    );

    assert.equal(suggestions.length, 3);
});

test("Missing responses produce default suggestions", () => {
    assert.deepEqual(
        generateSuggestions(null),
        getDefaultSuggestions()
    );
});

test("Suggestion generation does not modify context", () => {
    const context = {
        currentTopic: "healthcare",
        history: [
            {
                userMessage:
                    "What were the objectives of Obamacare?"
            }
        ]
    };

    const original = structuredClone(context);

    generateSuggestions(
        healthcareResponse,
        context
    );

    assert.deepEqual(context, original);
});


test("Pizza suggestions override stale historical context", () => {
    const result = generateSuggestions({metadata: {mode: "general", intent: "everyday_conversation", generalTopic: "pizza"}}, {activeMode: "historical", currentTopic: "healthcare"});
    assert.ok(result.length > 0);
    assert.ok(result.every(item => item.id.startsWith("general_pizza_")));
});

test("Everyday gratitude preserves active everyday suggestions", () => {
    const result = generateSuggestions({metadata: {mode: "general", intent: "gratitude"}}, {activeMode: "general", currentGeneralTopic: "music", currentTopic: "healthcare"});
    assert.ok(result.length > 0);
    assert.ok(result.every(item => item.id.startsWith("general_music_")));
});

test("Fallback does not inherit stale historical suggestions", () => {
    assert.deepEqual(generateSuggestions({metadata: {mode: "fallback", intent: "unknown"}}, {activeMode: "historical", currentTopic: "healthcare"}), getDefaultSuggestions());
});

test("Historical questions override everyday suggestions", () => {
    assert.ok(generateSuggestions(healthcareResponse, {activeMode: "general", currentGeneralTopic: "pizza"}).every(item => item.id.startsWith("healthcare_")));
});

test("Known paraphrases lower explored branch priority", () => {
    const result = generateSuggestions(healthcareResponse, null, {currentMessage: "What was the purpose of Obamacare?"});
    assert.equal(result.at(-1).id, "healthcare_objectives");
});

test("Internal paraphrases are not exposed in suggestions", () => {
    assert.ok(generateSuggestions(healthcareResponse).every(item => !Object.hasOwn(item, "aliases")));
});

test("Education suggestions are distinct from historical education", () => {
    const result = generateSuggestions({metadata: {mode: "general", intent: "advice", generalTopic: "education"}});
    assert.equal(result.length, 3);
    assert.ok(result.every(item => item.id.startsWith("general_education_")));
});
