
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
 */
export function getRecordById(id) {
    return knowledgeById.get(id) ?? null;
}

/**
 * Resolves source IDs into their original source objects.
 */
export function resolveSources(sourceIds = []) {
    return [...new Set(sourceIds)]
        .map(id => sourcesById.get(id))
        .filter(Boolean);
}

/**
 * Retrieves related historical records without
 * automatically including their facts in a response.
 */
export function getRelatedRecords(record) {
    return [...new Set(record?.relatedRecords ?? [])]
        .map(getRecordById)
        .filter(Boolean);
}


/**
 * Determines whether a historical record directly
 * addresses the requested conversational direction.
 */
export function matchesHistoricalDirection(
    message,
    intent,
    record
) {
    const subtopic = record?.subtopic ?? "";

    if (intent === "challenges") {
        return subtopic.includes("challenges");
    }

    if (intent === "achievements") {
        return subtopic === "outcomes";
    }

    if (intent === "explanation") {
        const objectivePhrases = [
            "objective",
            "objectives",
            "purpose",
            "goal",
            "goals",
            "aim",
            "aims"
        ];

        return (
            subtopic === "objectives" &&
            objectivePhrases.some(phrase =>
                containsPhrase(message, phrase)
            )
        );
    }

    return false;
}


/**
 * Scores an individual historical record.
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
            const wordCount = keyword.split(/\s+/).length;

            const specificityBonus = Math.min(
                wordCount - 1,
                2
            );

            score += 3 + specificityBonus;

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

    const directionMatched = matchesHistoricalDirection(
        message,
        intent,
        record
    );

    if (directionMatched) {
        score += 8;
    }

    return {
        record,
        score,
        matchedKeywords,
        subtopicMatched,
        intentMatched,
        directionMatched
    };
}

/**
 * Matches general conversation patterns against
 * the message and classified intent.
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
 * Determines the intended direction of a
 * contextual follow-up question.
 */
export function resolveContextualIntent(
    message,
    originalIntent
) {
    const challengePhrases = [
        "challenge",
        "challenges",
        "difficulties",
        "obstacles",
        "problems"
    ];

    const outcomePhrases = [
        "outcome",
        "outcomes",
        "results",
        "achievements",
        "impact",
        "benefits",
        "successful",
        "success",
        "was it effective",
        "did it work",
        "did it help",
        "did it succeed",
        "did it make a difference",
        "what did it achieve"
    ];

    const explanationPhrases = [
        "objective",
        "objectives",
        "purpose",
        "goals",
        "how did it work",
        "why was it important"
    ];

    if (
        challengePhrases.some(phrase =>
            containsPhrase(message, phrase)
        )
    ) {
        return "challenges";
    }

    if (
        outcomePhrases.some(phrase =>
            containsPhrase(message, phrase)
        )
    ) {
        return "achievements";
    }

    if (
        explanationPhrases.some(phrase =>
            containsPhrase(message, phrase)
        )
    ) {
        return "explanation";
    }

    if (
        [
            "unknown",
            "everyday_conversation"
        ].includes(originalIntent)
    ) {
        return "follow_up";
    }

    return originalIntent;
}

/**
 * Scores historical records using conversational
 * context in addition to existing relevance evidence.
 */
export function scoreContextualRecord(
    message,
    intent,
    record,
    context = {}
) {
    const result = scoreRecord(
        message,
        intent,
        record
    );

    const previousIds = new Set(
        Array.isArray(context?.lastRecordIds)
            ? context.lastRecordIds
            : []
    );

    const relatedIds = new Set(
        [...previousIds]
            .map(getRecordById)
            .filter(Boolean)
            .flatMap(previousRecord =>
                previousRecord.relatedRecords ?? []
            )
    );

    let contextScore = 0;

    const previouslyDiscussed =
        previousIds.has(record.id);

    const relatedToPrevious =
        relatedIds.has(record.id);

    const expansionPhrases = [
        "tell me more",
        "more detail",
        "explain further",
        "explain more",
        "elaborate",
        "more about it",
        "more about that"
    ];

    const isExpansion = expansionPhrases.some(
        phrase => containsPhrase(message, phrase)
    );

    // Prefer related information when expanding
    // an existing historical discussion.
    if (relatedToPrevious && !previouslyDiscussed) {
        contextScore += isExpansion ? 4 : 1;
    }

    // Avoid unnecessary repetition during expansion.
    if (isExpansion && previouslyDiscussed) {
        contextScore -= 2;
    }

    // Prioritise the requested historical direction.
    if (
        intent === "challenges" &&
        record.subtopic.includes("challenges")
    ) {
        contextScore += 5;
    }

    if (
        intent === "achievements" &&
        record.subtopic === "outcomes"
    ) {
        contextScore += 5;
    }

    if (
        intent === "explanation" &&
        record.subtopic === "objectives"
    ) {
        contextScore += 5;
    }

    return {
        ...result,
        score: result.score + contextScore,
        contextScore,
        previouslyDiscussed,
        relatedToPrevious
    };
}


/**
 * Expands selected historical records using explicitly
 * related records within the same historical topic.
 *
 * Primary records retain priority. Expansion respects
 * the requested record limit and avoids duplicates.
 */
export function expandRelatedRecords(
    selected = [],
    message = "",
    intent = "unknown",
    limit = 3
) {
    if (!Array.isArray(selected) || selected.length === 0) {
        return [];
    }

    const maximum = Number.isInteger(limit)
        ? Math.max(1, Math.min(limit, 5))
        : 1;

    const expanded = selected.slice(0, maximum);

    if (expanded.length >= maximum) {
        return expanded;
    }

    const primaryTopic = expanded[0].record.topic;

    const selectedIds = new Set(
        expanded.map(item => item.record.id)
    );

    const relatedRecords = expanded.flatMap(
        item => getRelatedRecords(item.record)
    );

    const uniqueRelatedRecords = [
        ...new Map(
            relatedRecords.map(record => [
                record.id,
                record
            ])
        ).values()
    ];

    const candidates = uniqueRelatedRecords
        .filter(record =>
            record.topic === primaryTopic &&
            !selectedIds.has(record.id)
        )
        .map(record => ({
            ...scoreRecord(message, intent, record),
            relatedExpansion: true
        }))
        .sort((a, b) => b.score - a.score);

    for (const candidate of candidates) {
        if (expanded.length >= maximum) {
            break;
        }

        expanded.push(candidate);
        selectedIds.add(candidate.record.id);
    }

    return expanded;
}


/**
 * Retrieves relevant historical records and sources.
 *
 * Supports both independent messages and
 * contextual conversational follow-ups.
 */
export function retrieveKnowledge(
    message,
    options = {}
) {
    const context = options.context ?? null;

    const classifiedIntent = classifyIntent(message);

    const topic = matchTopics(message, context);

    const isContextual = topic.contextual === true;

    const protectedIntents = [
        "greeting",
        "farewell",
        "gratitude",
        "advice",
        "identity"
    ];

    const effectiveIntent =
        isContextual &&
        !protectedIntents.includes(classifiedIntent.intent)
            ? resolveContextualIntent(
                message,
                classifiedIntent.intent
            )
            : classifiedIntent.intent;

    const intent =
        effectiveIntent === classifiedIntent.intent
            ? classifiedIntent
            : {
                ...classifiedIntent,
                intent: effectiveIntent,
                originalIntent: classifiedIntent.intent,
                contextual: true
            };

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

    if (intent.intent === "identity") {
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

    // Weak explicit matches retain existing behaviour.
    // Recognised contextual matches can retrieve knowledge.
    if (topic.score < 3 && !isContextual) {
        return result;
    }

    const rankedRecords = knowledge
        .filter(record => record.topic === topic.topic)
        .map(record =>
            isContextual
                ? scoreContextualRecord(
                    message,
                    intent.intent,
                    record,
                    context
                )
                : scoreRecord(
                    message,
                    intent.intent,
                    record
                )
        )
        .filter(item =>
            isContextual ||
            item.matchedKeywords.length > 0 ||
            item.subtopicMatched ||
            item.directionMatched
        )
        .sort((a, b) =>
            Number(b.directionMatched) -
            Number(a.directionMatched) ||
            b.score - a.score
        );

    if (rankedRecords.length === 0) {
        result.mode = "clarification";
        return result;
    }

    const requestedLimit = options.limit ?? 1;

    const limit = Number.isInteger(requestedLimit)
        ? Math.max(1, Math.min(requestedLimit, 5))
        : 1;

    const initialSelection = rankedRecords.slice(0, limit);

    const selected = options.expandRelated === true
        ? expandRelatedRecords(
            initialSelection,
            message,
            intent.intent,
            limit
        )
        : initialSelection;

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
