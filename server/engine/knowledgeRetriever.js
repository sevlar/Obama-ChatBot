
import { readFileSync } from "node:fs";

import {
    normaliseText,
    containsPhrase
} from "./inputProcessor.js";

import { classifyIntent } from "./intentClassifier.js";
import { matchTopics } from "./topicMatcher.js";

/**
 * Load approved runtime knowledge resources.
 */
function loadData(filename) {
    return JSON.parse(
        readFileSync(
            new URL(`../data/${filename}`, import.meta.url),
            "utf8"
        )
    );
}

const knowledge = loadData("knowledge.json");
const sources = loadData("sources.json");
const generalConversation = loadData(
    "generalConversation.json"
);

const knowledgeById = new Map(
    knowledge.map(record => [record.id, record])
);

const sourcesById = new Map(
    sources.map(source => [source.id, source])
);

/**
 * Intents that normally require conversational rather
 * than historical responses.
 */
const generalIntents = new Set([
    "greeting",
    "farewell",
    "gratitude",
    "advice",
    "everyday_conversation"
]);

/**
 * Retrieves a historical record by its unique ID.
 *
 * @param {string} id - Historical record ID.
 * @returns {object|null} Matching historical record.
 */
export function getRecordById(id) {
    return knowledgeById.get(id) ?? null;
}

/**
 * Resolves source IDs into their original source objects.
 *
 * @param {string[]} sourceIds - Source reference IDs.
 * @returns {object[]} Unique matching sources.
 */
export function resolveSources(sourceIds = []) {
    return [...new Set(sourceIds)]
        .map(id => sourcesById.get(id))
        .filter(Boolean);
}

/**
 * Retrieves related historical records without
 * automatically including their facts in a response.
 *
 * @param {object} record - Historical record.
 * @returns {object[]} Related historical records.
 */
export function getRelatedRecords(record) {
    return [...new Set(record?.relatedRecords ?? [])]
        .map(getRecordById)
        .filter(Boolean);
}

/**
 * Scores an individual historical record.
 *
 * @param {string} message - User message.
 * @param {string} intent - Classified intent.
 * @param {object} record - Historical knowledge record.
 * @returns {object} Record and relevance information.
 */
export function scoreRecord(message, intent, record) {
    let score = 0;

    const matchedKeywords = [];

    const keywords = [...new Set(
        record.keywords.map(normaliseText).filter(Boolean)
    )].sort((a, b) => b.length - a.length);

    let remaining = ` ${normaliseText(message)} `;

    for (const keyword of keywords) {
        const phrase = ` ${keyword} `;

        if (remaining.includes(phrase)) {
            score += 3;
            matchedKeywords.push(keyword);

            remaining = remaining
                .split(phrase)
                .join(" ");
        }
    }

    const subtopic = record.subtopic.replace(/_/g, " ");

    const subtopicMatched = containsPhrase(
        message,
        subtopic
    );

    if (subtopicMatched) {
        score += 5;
    }

    const intentMatched = record.intents.includes(intent);

    if (intentMatched) {
        score += 2;
    }

    if (
        intent === "challenges" &&
        record.subtopic.includes("challenges")
    ) {
        score += 4;
    }

    if (
        intent === "achievements" &&
        record.subtopic === "outcomes"
    ) {
        score += 4;
    }

    return {
        record,
        score,
        matchedKeywords,
        subtopicMatched,
        intentMatched
    };
}

/**
 * Matches general conversation patterns against
 * the message and classified intent.
 *
 * @param {string} message - User message.
 * @param {string} intent - Classified intent.
 * @returns {object[]} Ranked conversation patterns.
 */
export function retrieveGeneralConversation(
    message,
    intent = "unknown"
) {
    return generalConversation
        .filter(pattern => !["G022", "G023"].includes(
            pattern.id
        ))
        .map(pattern => {
            const matchedKeywords = [...new Set(
                pattern.keywords
                    .map(normaliseText)
                    .filter(Boolean)
            )].filter(keyword =>
                containsPhrase(message, keyword)
            );

            const intentMatched =
                pattern.intent === intent;

            const score =
                matchedKeywords.length * 3 +
                (intentMatched ? 2 : 0);

            return {
                pattern,
                score,
                matchedKeywords,
                intentMatched
            };
        })
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score);
}

/**
 * Retrieves relevant historical records and sources.
 *
 * This function does not generate a response.
 * Empty results indicate that another conversational
 * strategy is required.
 *
 * @param {string} message - Original user message.
 * @param {object} options - Optional retrieval settings.
 * @returns {object} Structured retrieval results.
 */
export function retrieveKnowledge(
    message,
    options = {}
) {
    const intent = classifyIntent(message);
    const topic = matchTopics(message);

    const generalMatches = retrieveGeneralConversation(
        message,
        intent.intent
    );

    const result = {
        intent,
        topic,
        mode: "general",
        records: [],
        sources: [],
        relatedRecords: [],
        generalMatches
    };

    // Everyday messages should not automatically
    // become historical discussions.
    if (generalIntents.has(intent.intent)) {
        return result;
    }

    if (!topic.topic) {
        if (
            [
                "historical_question",
                "explanation",
                "biography",
                "achievements",
                "challenges"
            ].includes(intent.intent)
        ) {
            result.mode = "unfamiliar_factual";
        }

        return result;
    }

    if (topic.ambiguous) {
        result.mode = "clarification";
        return result;
    }

    // Weak thematic matches alone do not establish
    // that historical information answers the question.
    if (topic.score < 3) {
        return result;
    }

    const rankedRecords = knowledge
        .filter(record => record.topic === topic.topic)
        .map(record =>
            scoreRecord(message, intent.intent, record)
        )
        .filter(item =>
            item.matchedKeywords.length > 0 ||
            item.subtopicMatched
        )
        .sort((a, b) => b.score - a.score);

    if (rankedRecords.length === 0) {
        result.mode = "clarification";
        return result;
    }

    const requestedLimit = options.limit ?? 1;

    const limit = Number.isInteger(requestedLimit)
        ? Math.max(1, Math.min(requestedLimit, 5))
        : 1;

    const selected = rankedRecords.slice(0, limit);

    const selectedIds = new Set(
        selected.map(item => item.record.id)
    );

    const sourceIds = selected.flatMap(
        item => item.record.sourceIds
    );

    const relatedIds = [...new Set(
        selected.flatMap(
            item => item.record.relatedRecords
        )
    )].filter(id => !selectedIds.has(id));

    return {
        ...result,
        mode: "historical",
        records: selected,
        sources: resolveSources(sourceIds),
        relatedRecords: relatedIds
            .map(getRecordById)
            .filter(Boolean)
    };
}
