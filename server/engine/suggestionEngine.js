
import { readFileSync } from "node:fs";

import {
    normaliseText
} from "./inputProcessor.js";

/**
 * Load the approved conversation branching resource.
 */
const conversationFlows = JSON.parse(
    readFileSync(
        new URL(
            "../data/conversationFlows.json",
            import.meta.url
        ),
        "utf8"
    )
);

const flowsByTopic = new Map(
    conversationFlows.flows.map(flow => [
        flow.topic,
        flow.branches
    ])
);

const generalFlowsByTopic = new Map(
    (conversationFlows.generalFlows ?? []).map(flow => [flow.topic, flow.branches])
);

export const MAX_SUGGESTIONS = 3;

/**
 * Retrieves the default conversation suggestions.
 */
export function getDefaultSuggestions() {
    return structuredClone(
        conversationFlows.defaultSuggestions
    );
}

/**
 * Retrieves conversation branches for a historical topic.
 */
export function getTopicSuggestions(topic) {
    return structuredClone(
        (flowsByTopic.get(topic) ?? []).map(({ aliases, ...suggestion }) => suggestion)
    );
}

/**
 * Determines which topic should guide the suggestions.
 */
export function resolveSuggestionTopic(
    response,
    context = null
) {
    const metadata = response?.metadata ?? {};

    if (metadata.mode === "historical") {
        return flowsByTopic.has(metadata.topic) ? metadata.topic : null;
    }

    const social = ["greeting", "gratitude"].includes(metadata.intent);
    if (social && context?.activeMode === "historical") {
        return flowsByTopic.has(context.currentTopic) ? context.currentTopic : null;
    }
    return null;
    return null;
}

/**
 * Retrieves previously submitted questions from
 * the available conversation history.
 */
export function getExploredMessages(
    context = null
) {
    const history = Array.isArray(context?.history)
        ? context.history
        : [];

    return new Set(
        history
            .map(entry => entry?.userMessage)
            .filter(message =>
                typeof message === "string"
            )
            .map(normaliseText)
            .filter(Boolean)
    );
}

/**
 * Prioritises conversation branches that have not
 * already been explored by the user.
 */
export function rankSuggestions(
    suggestions = [],
    context = null,
    currentMessage = ""
) {
    const exploredMessages =
        getExploredMessages(context);

    if (typeof currentMessage === "string") {
        const normalised = normaliseText(
            currentMessage
        );

        if (normalised) {
            exploredMessages.add(normalised);
        }
    }

    const unexplored = [];
    const explored = [];

    const seenIds = new Set();
    const seenMessages = new Set();

    for (const suggestion of suggestions) {
        const message = normaliseText(
            suggestion.message
        );

        // Prevent duplicate branches and messages.
        if (
            seenIds.has(suggestion.id) ||
            seenMessages.has(message)
        ) {
            continue;
        }

        seenIds.add(suggestion.id);
        seenMessages.add(message);

        if (exploredMessages.has(message) ||
            (suggestion.aliases ?? []).some(alias => exploredMessages.has(normaliseText(alias)))) {
            explored.push(suggestion);
        } else {
            unexplored.push(suggestion);
        }
    }

    // Previously explored branches remain available
    // but receive lower priority.
    return structuredClone([
        ...unexplored,
        ...explored
    ]);
}

/**
 * Generates optional conversation suggestions.
 *
 * Suggestions guide the conversation without
 * restricting the user's ability to ask questions.
 */
export function generateSuggestions(
    response,
    context = null,
    options = {}
) {
    const {
        limit = MAX_SUGGESTIONS,
        currentMessage = ""
    } = options;

    const metadata = response?.metadata ?? {};

    // Do not encourage further conversation
    // when the user has said goodbye.
    if (metadata.intent === "farewell") {
        return [];
    }

    const suggestionLimit = Number.isInteger(limit)
        ? Math.max(
            0,
            Math.min(limit, MAX_SUGGESTIONS)
        )
        : MAX_SUGGESTIONS;

    if (suggestionLimit === 0) {
        return [];
    }

    const topic = resolveSuggestionTopic(
        response,
        context
    );

    const social = ["greeting", "gratitude"].includes(metadata.intent);
    const generalTopic = metadata.mode === "general" && !social
        ? metadata.generalTopic
        : social && context?.activeMode === "general"
            ? context.currentGeneralTopic
            : null;

    const topicSuggestions = generalTopic
        ? structuredClone(generalFlowsByTopic.get(generalTopic) ?? [])
        : structuredClone(flowsByTopic.get(topic) ?? []);

    const suggestions = topicSuggestions.length > 0
        ? topicSuggestions
        : getDefaultSuggestions();

    return rankSuggestions(
        suggestions,
        context,
        currentMessage
    ).slice(0, suggestionLimit).map(({ aliases, ...suggestion }) => suggestion);
}
