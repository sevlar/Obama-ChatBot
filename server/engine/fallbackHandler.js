import { findPreferencePattern } from "./preferenceEngine.js";
import { normaliseText } from "./inputProcessor.js";

import { readFileSync } from "node:fs";

import {
    selectVariation,
    applyPersonality,
    getIdentityDisclosure,
    getFollowUpProbability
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
const generalConversation = JSON.parse(
    readFileSync(
        new URL(
            "../data/generalConversation.json",
            import.meta.url
        ),
        "utf8"
    )
);

const generalPatternsById = new Map(
    generalConversation.map(pattern => [
        pattern.id,
        pattern
    ])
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

    const conversationalIntents = new Set([
        "advice",
        "everyday_conversation"
    ]);

    const compatible = matches.filter(item =>
        item.pattern &&
        item.matchedKeywords?.length > 0 &&
        (
            item.pattern.intent === intent ||
            intent === "unknown" ||
            (
                conversationalIntents.has(intent) &&
                conversationalIntents.has(
                    item.pattern.intent
                )
            )
        )
    );

    const ranked = [...compatible].sort((a, b) =>
        b.score - a.score ||
        Math.max(
            0,
            ...b.matchedKeywords.map(
                keyword => keyword.length
            )
        ) -
        Math.max(
            0,
            ...a.matchedKeywords.map(
                keyword => keyword.length
            )
        )
    );

    return ranked[0]?.pattern ?? null;
}


/**
 * Recognises controlled everyday follow-up requests.
 */
export function isGeneralFollowUp(message) {
    const normalised = normaliseText(message);

    const followUps = [
        "tell me more",
        "tell me more about it",
        "tell me more about that",
        "explain further",
        "explain more",
        "elaborate",
        "go on",
        "continue",
        "what else",
        "what about that",
        "can you explain more",
        "could you elaborate",
        "give me more advice",
        "any other advice"
    ];

    return followUps.includes(normalised);
}

/**
 * Retrieves a remembered everyday conversation pattern
 * when the message explicitly continues that subject.
 */
export function getContextualGeneralPattern(
    message,
    context,
    intent = "unknown"
) {
    if (
        context?.activeMode !== "general" ||
        !context.lastGeneralPatternId
    ) {
        return null;
    }

    const protectedIntents = [
        "identity",
        "greeting",
        "gratitude",
        "farewell"
    ];

    if (protectedIntents.includes(intent)) {
        return null;
    }

    if (!isGeneralFollowUp(message)) {
        return null;
    }

    const pattern = generalPatternsById.get(
        context.lastGeneralPatternId
    );

    if (
        !pattern ||
        !["advice", "everyday_conversation"]
            .includes(pattern.intent)
    ) {
        return null;
    }

    return pattern;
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
        probability = getFollowUpProbability()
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
        includeFollowUp = true,
        previousResponse = ""
    } = options;

    const excludedResponses = previousResponse
        ? pattern.responses.filter(candidate =>
            previousResponse.includes(candidate)
        )
        : [];

    const response = selectVariation(
        pattern.responses,
        {
            random,
            exclude: excludedResponses
        }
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
        includeFollowUp = true,
        context = null
    } = options;

    const preference = findPreferencePattern(message);
    const originalIntent = retrieval?.intent?.intent ?? "unknown";
    const intent = preference && originalIntent !== "identity" ? "everyday_conversation" : originalIntent;

    const retrievalMode =
        retrieval?.mode ?? "general";

    let mode = retrievalMode;
    let response = "";
    let patternId = null;
    let generalTopic = null;
    let generalResponse = "";

    // Identity questions must always maintain
    // transparency about the educational simulation.
    if (intent === "identity") {
        response = getIdentityDisclosure();
        mode = "identity";
    }

    else if (preference) {
        response = buildGeneralResponse(preference, intent, { random, includeFollowUp: false });
        patternId = preference.id;
        generalTopic = preference.topic;
        generalResponse = response;
        mode = "general";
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
        const pattern =
            selectGeneralPattern(
                retrieval?.generalMatches,
                intent
            ) ||
            getContextualGeneralPattern(
                message,
                context,
                intent
            );

        if (pattern) {
            response = buildGeneralResponse(
                pattern,
                intent,
                {
                    random,
                    includeFollowUp,
                    previousResponse:
                        context?.lastGeneralPatternId === pattern.id
                            ? context.lastGeneralResponse
                            : ""
                }
            );

            patternId = pattern.id;
            generalTopic = pattern.topic;
            generalResponse = response;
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
            message,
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
            patternId,
            generalTopic,
            generalResponse
        }
    };
}
