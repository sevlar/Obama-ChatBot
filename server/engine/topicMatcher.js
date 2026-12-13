
import { readFileSync } from "node:fs";

import {
    normaliseText,
    tokenise
} from "./inputProcessor.js";

/**
 * Load historical topic definitions.
 */
const topics = JSON.parse(
    readFileSync(
        new URL("../data/topics.json", import.meta.url),
        "utf8"
    )
);

/**
 * Topic matching weights from the conversation design.
 */
export const TOPIC_WEIGHTS = Object.freeze({
    exactPhrase: 5,
    alias: 4,
    primaryKeyword: 3,
    relatedKeyword: 1,
    context: 2
});

/**
 * Finds all starting positions of a phrase in a token array.
 *
 * @param {string[]} tokens - Message tokens.
 * @param {string[]} phraseTokens - Search phrase tokens.
 * @returns {number[]} Matching starting positions.
 */
function findPhrasePositions(tokens, phraseTokens) {
    const positions = [];

    if (phraseTokens.length === 0) {
        return positions;
    }

    for (
        let i = 0;
        i <= tokens.length - phraseTokens.length;
        i++
    ) {
        const matches = phraseTokens.every(
            (token, offset) => tokens[i + offset] === token
        );

        if (matches) {
            positions.push(i);
        }
    }

    return positions;
}

/**
 * Scores a topic using distinct, non-overlapping matches.
 *
 * @param {string} message - Original user message.
 * @param {object} topic - Topic definition.
 * @returns {object} Topic score and matching evidence.
 */
export function scoreTopic(message, topic) {
    const tokens = tokenise(message);
    const usedPositions = new Set();
    const matchedPhrases = new Set();
    const matches = [];

    let score = 0;

    const groups = [
        {
            type: "exactPhrase",
            phrases: topic.exactPhrases ?? []
        },
        {
            type: "alias",
            phrases: topic.aliases ?? []
        },
        {
            type: "primaryKeyword",
            phrases: topic.primaryKeywords ?? []
        },
        {
            type: "relatedKeyword",
            phrases: topic.relatedKeywords ?? []
        }
    ];

    for (const group of groups) {
        const phrases = [...new Set(
            group.phrases.map(normaliseText).filter(Boolean)
        )].sort((a, b) =>
            b.split(" ").length - a.split(" ").length ||
            b.length - a.length
        );

        for (const phrase of phrases) {
            if (matchedPhrases.has(phrase)) {
                continue;
            }

            const phraseTokens = phrase.split(" ");

            const positions = findPhrasePositions(
                tokens,
                phraseTokens
            );

            for (const start of positions) {
                const indexes = phraseTokens.map(
                    (_, offset) => start + offset
                );

                const overlaps = indexes.some(
                    index => usedPositions.has(index)
                );

                if (overlaps) {
                    continue;
                }

                const weight = TOPIC_WEIGHTS[group.type];

                score += weight;

                matches.push({
                    phrase,
                    type: group.type,
                    weight
                });

                matchedPhrases.add(phrase);

                // Reserve every occurrence so repeated phrases
                // cannot contribute through lower-weight matches.
                for (const position of positions) {
                    for (
                        let offset = 0;
                        offset < phraseTokens.length;
                        offset++
                    ) {
                        usedPositions.add(position + offset);
                    }
                }

                break;
            }
        }
    }

    return {
        topic: topic.id,
        label: topic.label,
        score,
        matches
    };
}

/**
 * Returns the initial retrieval strategy for a topic score.
 * These strategies guide response depth, not acceptance.
 *
 * @param {number} score - Historical relevance score.
 * @returns {string} Suggested response strategy.
 */
export function getResponseStrategy(score) {
    if (score >= 10) {
        return "broader_historical";
    }

    if (score >= 6) {
        return "detailed_historical";
    }

    if (score >= 3) {
        return "topic_specific";
    }

    if (score >= 1) {
        return "thematic";
    }

    return "general";
}

/**
 * Ranks historical topics against a user message.
 *
 * @param {string} message - Original user message.
 * @returns {object} Topic matching result.
 */
export function matchTopics(message) {
    const rankedTopics = topics
        .map(topic => scoreTopic(message, topic))
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score);

    if (rankedTopics.length === 0) {
        return {
            topic: null,
            score: 0,
            strategy: "general",
            ambiguous: false,
            matches: [],
            alternatives: []
        };
    }

    const best = rankedTopics[0];

    const ambiguous =
        rankedTopics.length > 1 &&
        rankedTopics[1].score === best.score;

    return {
        ...best,
        strategy: getResponseStrategy(best.score),
        ambiguous,
        alternatives: rankedTopics.slice(1)
    };
}
