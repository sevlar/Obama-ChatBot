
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
            a.matchedPatterns.length
        );

    if (results.length === 0) {
        return {
            intent: "unknown",
            score: 0,
            matchedPatterns: [],
            matchedKeywords: [],
            alternatives: []
        };
    }

    const best = results[0];

    return {
        ...best,
        alternatives: results.slice(1)
    };
}
