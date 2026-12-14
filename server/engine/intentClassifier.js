import { findPreferencePattern } from "./preferenceEngine.js";

import { readFileSync } from "node:fs";

import {
    normaliseText,
    containsPhrase,
    processInput
} from "./inputProcessor.js";

/**
 * Load intent definitions once when the module starts.
 */
const intents = JSON.parse(
    readFileSync(
        new URL("../data/intents.json", import.meta.url),
        "utf8"
    )
);

/**
 * Scores an intent against a normalised message.
 * Longer phrases are prioritised to prevent overlapping
 * matches from being counted more than once.
 *
 * @param {string} message - Normalised user message.
 * @param {object} intent - Intent definition.
 * @returns {object} Intent scoring result.
 */
export function scoreIntent(message, intent) {
    let remaining = ` ${normaliseText(message)} `;
    let score = 0;

    const matchedPatterns = [];
    const matchedKeywords = [];

    const patterns = [...new Set(
        intent.patterns.map(normaliseText).filter(Boolean)
    )].sort((a, b) => b.length - a.length);

    for (const pattern of patterns) {
        const phrase = ` ${pattern} `;

        if (remaining.includes(phrase)) {
            score += intent.weight;
            matchedPatterns.push(pattern);

            remaining = remaining
                .split(phrase)
                .join(" ");
        }
    }

    const keywords = [...new Set(
        intent.keywords.map(normaliseText).filter(Boolean)
    )];

    for (const keyword of keywords) {
        if (containsPhrase(remaining, keyword)) {
            score += 2;
            matchedKeywords.push(keyword);
        }
    }

    return {
        intent: intent.id,
        score,
        matchedPatterns,
        matchedKeywords
    };
}


/**
 * Resolves conflicts between conversational courtesies
 * and substantive user requests.
 *
 * Preserves the original scoring information.
 */
export function resolveIntentConflicts(
    results = [],
    message = ""
) {
    if (!Array.isArray(results) || results.length === 0) {
        return [];
    }

    const ranked = [...results];

    const identity = ranked.find(
        item =>
            item.intent === "identity" &&
            item.matchedPatterns.length > 0
    );

    // Explicit identity questions must preserve
    // the educational simulation disclosure.
    if (identity) {
        return [
            identity,
            ...ranked.filter(item => item !== identity)
        ];
    }

    const substantiveIntents = [
        "historical_question",
        "achievements",
        "explanation",
        "challenges",
        "biography",
        "advice",
        "follow_up",
        "everyday_conversation"
    ];

    const substantive = ranked.find(
        item =>
            substantiveIntents.includes(item.intent) &&
            item.matchedPatterns.length > 0
    );

    const normalised = normaliseText(message);

    const containsRequest =
        /\b(what|why|when|where|who|how|explain|tell me|can you|could you)\b/
            .test(normalised);

    // A greeting or expression of gratitude should
    // not hide an accompanying substantive question.
    if (
        substantive &&
        containsRequest &&
        ["greeting", "gratitude"].includes(
            ranked[0].intent
        )
    ) {
        return [
            substantive,
            ...ranked.filter(
                item => item !== substantive
            )
        ];
    }

    return ranked;
}


/**
 * Classifies a user message using weighted intent matching.
 *
 * @param {string} message - Original user message.
 * @returns {object} Classification and ranked alternatives.
 */
export function classifyIntent(message) {
    const processed = processInput(message);

    const results = intents
        .map(intent => scoreIntent(
            processed.normalised,
            intent
        ))
        .filter(result => result.score > 0)
        .sort((a, b) =>
            b.score - a.score ||
            b.matchedPatterns.length -
            a.matchedPatterns.length ||
            Math.max(
                0,
                ...b.matchedPatterns.map(pattern => pattern.length)
            ) -
            Math.max(
                0,
                ...a.matchedPatterns.map(pattern => pattern.length)
            )
        );

    const preference = findPreferencePattern(message);
    if (preference && !results.some(item => item.intent === "identity" && item.matchedPatterns.length > 0)) {
        return { intent: "everyday_conversation", score: 6, matchedPatterns: [processed.normalised], matchedKeywords: [], alternatives: results.filter(item => item.intent !== "everyday_conversation") };
    }

    if (results.length === 0) {
        return {
            intent: "unknown",
            score: 0,
            matchedPatterns: [],
            matchedKeywords: [],
            alternatives: []
        };
    }

    const ranked = resolveIntentConflicts(
        results,
        processed.normalised
    );

    const best = ranked[0];

    return {
        ...best,
        alternatives: ranked.slice(1)
    };
}
