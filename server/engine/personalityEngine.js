
import { readFileSync } from "node:fs";

import {
    normaliseText,
    containsPhrase
} from "./inputProcessor.js";

const personality = JSON.parse(
    readFileSync(
        new URL("../data/personality.json", import.meta.url),
        "utf8"
    )
);

/**
 * Returns a copy of the personality configuration.
 *
 * @returns {object} Personality configuration.
 */
export function getPersonality() {
    return structuredClone(personality);
}

/**
 * Returns the configured conversational follow-up probability.
 */
export function getFollowUpProbability() {
    return personality.variation.followUpProbability ?? 0.20;
}

/**
 * Determines the appropriate tone for an intent.
 *
 * @param {string} intent - Classified conversational intent.
 * @returns {string} Personality tone.
 */
export function getTone(intent = "unknown") {
    return Object.hasOwn(personality.intentTones, intent)
        ? personality.intentTones[intent]
        : personality.defaultTone;
}

/**
 * Selects a variation from an array of options.
 *
 * Previously used variations can optionally be excluded.
 *
 * @param {string[]} variations - Available variations.
 * @param {object} options - Selection settings.
 * @returns {string} Selected variation.
 */
export function selectVariation(variations, options = {}) {
    if (!Array.isArray(variations) || variations.length === 0) {
        return "";
    }

    const {
        random = Math.random,
        exclude = []
    } = options;

    const available = variations.filter(
        variation => !exclude.includes(variation)
    );

    const candidates = available.length > 0
        ? available
        : variations;

    const index = Math.min(
        candidates.length - 1,
        Math.max(
            0,
            Math.floor(random() * candidates.length)
        )
    );

    return candidates[index];
}


/**
 * Determines whether a question benefits from a direct
 * answer rather than a conversational introduction.
 */
export function isDirectQuestion(message = "") {
    if (typeof message !== "string") {
        return false;
    }

    const normalised = normaliseText(message);

    if (!normalised) {
        return false;
    }

    const directQuestionPatterns = [
        /^(where|when|who)\b/,
        /^how (old|many|much|long)\b/,
        /^what (is|was|are|were)\b/,
        /^(did|were|was|have|has|do|does|is|are)\b/
    ];

    const briefRequests = [
        "briefly",
        "in short",
        "quick summary",
        "short answer",
        "summarise",
        "summarize"
    ];

    return (
        directQuestionPatterns.some(pattern =>
            pattern.test(normalised)
        ) ||
        briefRequests.some(phrase =>
            containsPhrase(normalised, phrase)
        )
    );
}



/**
 * Selects an appropriate conversational opening.
 *
 * Direct questions and repeated openings are handled
 * without unnecessarily modifying the response.
 */
export function getOpening(intent, options = {}) {
    const {
        random = Math.random,
        previousOpening = "",
        force = false,
        message = ""
    } = options;

    if (
        intent === "identity" ||
        intent === "greeting" ||
        intent === "farewell" ||
        intent === "gratitude"
    ) {
        return "";
    }

    if (
        !force &&
        personality.variation.preferDirectAnswers &&
        isDirectQuestion(message)
    ) {
        return "";
    }

    if (
        !force &&
        random() >= personality.variation.openingProbability
    ) {
        return "";
    }

    const tone = getTone(intent);

    const openings = personality.tones[tone].openings
        .filter(Boolean);

    const available =
        personality.variation.avoidConsecutiveRepetition
            ? openings.filter(opening =>
                opening !== previousOpening
            )
            : openings;

    if (available.length === 0) {
        return "";
    }

    return selectVariation(available, { random });
}


/**
 * Selects an optional reflective closing.
 *
 * Closings are limited to suitable conversational intents.
 *
 * @param {string} intent - Classified intent.
 * @param {object} options - Selection settings.
 * @returns {string} Optional reflective closing.
 */
export function getReflectiveClosing(intent, options = {}) {
    const {
        random = Math.random,
        force = false,
        previousClosing = ""
    } = options;

    const suitableIntents = [
        "advice",
        "achievements",
        "challenges"
    ];

    if (!suitableIntents.includes(intent)) {
        return "";
    }

    if (
        !force &&
        random() >=
            personality.variation.reflectiveClosingProbability
    ) {
        return "";
    }

    return selectVariation(
        personality.rhetoricalTechniques.reflectiveClosings,
        {
            random,
            exclude: [previousClosing]
        }
    );
}

/**
 * Applies personality to an existing response.
 *
 * The original response content is preserved.
 *
 * @param {string} response - Constructed response.
 * @param {string} intent - Classified intent.
 * @param {object} options - Personality settings.
 * @returns {object} Styled response and metadata.
 */
export function applyPersonality(
    response,
    intent = "unknown",
    options = {}
) {
    const tone = getTone(intent);

    if (typeof response !== "string" || !response.trim()) {
        return {
            text: "",
            tone,
            opening: "",
            closing: ""
        };
    }

    const {
        random = Math.random,
        allowOpening = true,
        allowClosing = false,
        previousOpening = "",
        previousClosing = "",
        message = ""
    } = options;

    const original = response.trim();

    let opening = allowOpening
        ? getOpening(intent, {
            random,
            previousOpening,
            message
        })
        : "";

    // Avoid adding an opening when the response
    // already begins with a configured opening.
    const existingOpenings = Object.values(personality.tones)
        .flatMap(item => item.openings)
        .filter(Boolean);

    const alreadyHasOpening = existingOpenings.some(
        item => original.toLowerCase().startsWith(
            item.toLowerCase()
        )
    );

    if (
        personality.variation.avoidDuplicateOpenings &&
        alreadyHasOpening
    ) {
        opening = "";
    }

    let closing = allowClosing
        ? getReflectiveClosing(intent, {
            random,
            previousClosing
        })
        : "";

    if (
        closing &&
        original.toLowerCase().includes(closing.toLowerCase())
    ) {
        closing = "";
    }

    const parts = [];

    if (opening) {
        parts.push(opening);
    }

    parts.push(original);

    let text = parts.join(" ");

    if (closing) {
        text += `\n\n${closing}`;
    }

    return {
        text,
        tone,
        opening,
        closing
    };
}

/**
 * Returns the educational simulation disclosure.
 *
 * @returns {string} Identity disclosure.
 */
export function getIdentityDisclosure() {
    return personality.identityDisclosure;
}
