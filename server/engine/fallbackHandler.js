
import { readFileSync } from "node:fs";

import {
    selectVariation,
    applyPersonality,
    getIdentityDisclosure
} from "./personalityEngine.js";

import {
    renderTemplate
} from "./responseBuilder.js";

const templates = JSON.parse(
    readFileSync(
        new URL("../data/responseTemplates.json", import.meta.url),
        "utf8"
    )
);

/**
 * Selects a relevant general conversation pattern.
 *
 * Keyword evidence is prioritised to prevent unrelated
 * responses being selected solely because of intent.
 */
export function selectGeneralPattern(
    matches = [],
    intent = "unknown"
) {
    if (!Array.isArray(matches)) {
        return null;
    }

    const compatible = matches.filter(item =>
        item.pattern &&
        item.matchedKeywords?.length > 0 &&
        (
            item.pattern.intent === intent ||
            intent === "unknown" ||
            intent === "everyday_conversation"
        )
    );

    const ranked = [...compatible].sort(
        (a, b) => b.score - a.score
    );

    return ranked[0]?.pattern ?? null;
}

/**
 * Converts internal topic identifiers into readable labels.
 */
export function formatTopicLabel(topic) {
    if (typeof topic !== "string" || !topic.trim()) {
        return "that subject";
    }

    return topic.replace(/_/g, " ").trim();
}

/**
 * Selects a follow-up question when appropriate.
 */
export function selectGeneralFollowUp(
    pattern,
    response,
    options = {}
) {
    const {
        random = Math.random,
        probability = 0.35
    } = options;

    if (!pattern?.followUps?.length) {
        return "";
    }

    // Avoid adding another question when the response
    // already contains one.
    if (response.includes("?")) {
        return "";
    }

    if (random() >= probability) {
        return "";
    }

    return selectVariation(pattern.followUps, {
        random
    });
}

/**
 * Constructs a response using general conversation data.
 */
export function buildGeneralResponse(
    pattern,
    intent,
    options = {}
) {
    if (!pattern?.responses?.length) {
        return "";
    }

    const {
        random = Math.random,
        includeFollowUp = true
    } = options;

    const response = selectVariation(
        pattern.responses,
        { random }
    );

    const variations = Object.hasOwn(
        templates.general,
        intent
    )
        ? templates.general[intent]
        : templates.general.default;

    const template = selectVariation(
        variations,
        { random }
    );

    const followUp =
        includeFollowUp && template.includes("{followUp}")
            ? selectGeneralFollowUp(
                pattern,
                response,
                { random }
            )
            : "";

    return renderTemplate(template, {
        response,
        followUp
    });
}

/**
 * Constructs a clarification response for an ambiguous
 * or insufficiently specific historical question.
 */
export function buildClarificationResponse(
    topicResult,
    options = {}
) {
    const { random = Math.random } = options;

    const primaryTopic = topicResult?.topic;

    const alternative = topicResult?.alternatives?.find(
        item => item.topic && item.topic !== primaryTopic
    );

    if (topicResult?.ambiguous && alternative) {
        const template = selectVariation(
            templates.clarification.multipleTopics,
            { random }
        );

        return renderTemplate(template, {
            topicOne: formatTopicLabel(primaryTopic),
            topicTwo: formatTopicLabel(alternative.topic)
        });
    }

    const template = selectVariation(
        templates.clarification.singleTopic,
        { random }
    );

    return renderTemplate(template, {
        topic: formatTopicLabel(primaryTopic)
    });
}

/**
 * Responds honestly to factual questions outside the
 * available historical knowledge.
 */
export function buildUnfamiliarResponse(options = {}) {
    return selectVariation(
        templates.unfamiliarFactual,
        options
    );
}

/**
 * Provides a conversational response when no specific
 * knowledge or conversation pattern is available.
 */
export function buildDefaultResponse(options = {}) {
    return selectVariation(
        templates.fallback,
        options
    );
}

/**
 * Coordinates non-historical response construction.
 *
 * Every retrieval outcome produces a conversational
 * response rather than rejecting the user's message.
 */
export function handleFallback(
    message,
    retrieval = {},
    options = {}
) {
    const {
        random = Math.random,
        previousOpening = "",
        includeFollowUp = true
    } = options;

    const intent =
        retrieval?.intent?.intent ?? "unknown";

    const retrievalMode =
        retrieval?.mode ?? "general";

    let mode = retrievalMode;
    let response = "";
    let patternId = null;

    // Identity questions must always maintain
    // transparency about the educational simulation.
    if (intent === "identity") {
        response = getIdentityDisclosure();
        mode = "identity";
    }

    else if (retrievalMode === "clarification") {
        response = buildClarificationResponse(
            retrieval.topic,
            { random }
        );
    }

    else if (retrievalMode === "unfamiliar_factual") {
        response = buildUnfamiliarResponse({ random });
    }

    else {
        const pattern = selectGeneralPattern(
            retrieval?.generalMatches,
            intent
        );

        if (pattern) {
            response = buildGeneralResponse(
                pattern,
                intent,
                {
                    random,
                    includeFollowUp
                }
            );

            patternId = pattern.id;
            mode = "general";
        }
    }

    // Ensure a usable response is always available.
    if (!response.trim()) {
        response = buildDefaultResponse({ random });
        mode = "fallback";
    }

    const styled = applyPersonality(
        response,
        intent,
        {
            random,
            previousOpening,
            allowOpening: mode === "general",
            allowClosing: false
        }
    );

    return {
        message: styled.text,
        sources: [],
        metadata: {
            mode,
            intent,
            topic: retrieval?.topic?.topic ?? null,
            relevanceScore: retrieval?.topic?.score ?? 0,
            strategy: retrieval?.topic?.strategy ?? "general",
            tone: styled.tone,
            opening: styled.opening,
            factCount: 0,
            recordIds: [],
            patternId
        }
    };
}
