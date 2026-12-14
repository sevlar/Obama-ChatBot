
import { readFileSync } from "node:fs";

import { containsPhrase } from "./inputProcessor.js";

import { resolveSources } from "./knowledgeRetriever.js";

import {
    selectVariation,
    applyPersonality,
    getFollowUpProbability
} from "./personalityEngine.js";

const templates = JSON.parse(
    readFileSync(
        new URL("../data/responseTemplates.json", import.meta.url),
        "utf8"
    )
);

/**
 * Determines how many historical facts should be included.
 *
 * Explicit requests for detail can override the default
 * depth associated with the relevance strategy.
 */
export function determineFactLimit(
    strategy,
    message = ""
) {
    const depthLimits = {
        general: 2,
        thematic: 2,
        topic_specific: 3,
        detailed_historical: 5,
        broader_historical: 8
    };

    const detailedRequests = [
        "in detail",
        "more detail",
        "detailed explanation",
        "explain fully",
        "tell me everything",
        "elaborate"
    ];

    const briefRequests = [
        "briefly",
        "in short",
        "quick summary",
        "short answer",
        "summarise",
        "summarize"
    ];

    if (
        briefRequests.some(phrase =>
            containsPhrase(message, phrase)
        )
    ) {
        return 2;
    }

    const defaultLimit = Object.hasOwn(
        depthLimits,
        strategy
    )
        ? depthLimits[strategy]
        : 3;

    if (
        detailedRequests.some(phrase =>
            containsPhrase(message, phrase)
        )
    ) {
        return Math.max(defaultLimit, 8);
    }

    return defaultLimit;
}


/**
 * Retrieves the authored first-person version of a fact.
 *
 * Falls back to the original historical wording when
 * a valid conversational version is unavailable.
 */
export function getConversationalFact(record, index) {
    const originalFact = record?.facts?.[index];

    if (
        typeof originalFact !== "string" ||
        !originalFact.trim()
    ) {
        return "";
    }

    const firstPersonFact =
        record?.firstPersonFacts?.[index];

    if (
        typeof firstPersonFact === "string" &&
        firstPersonFact.trim()
    ) {
        return firstPersonFact.trim();
    }

    return originalFact.trim();
}


/**
 * Collects unique historical facts while retaining
 * their associated record and source references.
 */

/**
 * Collects unique historical facts using their authored
 * conversational wording while preserving source attribution.
 */
export function collectFacts(records = [], limit = 3) {
    const facts = [];
    const seen = new Set();

    if (!Array.isArray(records) || limit <= 0) {
        return facts;
    }

    for (const item of records) {
        const record = item?.record;

        if (!record || !Array.isArray(record.facts)) {
            continue;
        }

        for (
            let index = 0;
            index < record.facts.length;
            index++
        ) {
            const originalFact = record.facts[index];

            const conversationalFact =
                getConversationalFact(record, index);

            if (!conversationalFact) {
                continue;
            }

            // Deduplicate using the original historical fact.
            const key = originalFact.trim().toLowerCase();

            if (seen.has(key)) {
                continue;
            }

            seen.add(key);

            facts.push({
                text: conversationalFact,
                recordId: record.id,
                sourceIds: [...(record.sourceIds ?? [])]
            });

            if (facts.length >= limit) {
                return facts;
            }
        }
    }

    return facts;
}


/**
 * Formats historical facts into readable text.
 *
 * The factual wording is preserved.
 */
export function formatFacts(facts = []) {
    if (!Array.isArray(facts)) {
        return "";
    }

    const paragraphs = [];

    for (let index = 0; index < facts.length; index += 2) {
        const paragraph = facts
            .slice(index, index + 2)
            .map(fact => fact.text)
            .join(" ");

        paragraphs.push(paragraph);
    }

    return paragraphs.join("\n\n");
}

/**
 * Replaces template placeholders with supplied values.
 */
export function renderTemplate(template, values = {}) {
    if (typeof template !== "string") {
        return "";
    }

    return template
        .replace(
            /\{(\w+)\}/g,
            (_, key) => String(values[key] ?? "")
        )
        .replace(/[ \t]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

/**
 * Selects an appropriate historical response template.
 */
export function getHistoricalTemplate(
    intent,
    options = {}
) {
    const variations =
        templates.historical[intent] ??
        templates.historical.default;

    return selectVariation(variations, options);
}

/**
 * Selects an optional historical follow-up question.
 */
export function getHistoricalFollowUp(
    intent,
    options = {}
) {
    const {
        random = Math.random,
        probability = getFollowUpProbability()
    } = options;

    if (random() >= probability) {
        return "";
    }

    const variations =
        templates.historicalFollowUps[intent] ??
        templates.historicalFollowUps.default;

    return selectVariation(variations, { random });
}

/**
 * Constructs a historical conversational response.
 *
 * Only retrieved historical facts are used.
 */
export function buildHistoricalResponse(
    message,
    retrieval,
    options = {}
) {
    const {
        random = Math.random,
        previousOpening = "",
        includeFollowUp = true
    } = options;

    const intent = retrieval?.intent?.intent ?? "unknown";

    const strategy =
        retrieval?.topic?.strategy ?? "general";

    const factLimit = determineFactLimit(
        strategy,
        message
    );

    const facts = collectFacts(
        retrieval?.records ?? [],
        factLimit
    );

    if (facts.length === 0) {
        return null;
    }

    const template = getHistoricalTemplate(intent, {
        random
    });

    const followUp =
        includeFollowUp && template.includes("{followUp}")
            ? getHistoricalFollowUp(intent, { random })
            : "";

    const body = renderTemplate(template, {
        opening: "",
        facts: formatFacts(facts),
        followUp
    });

    const styled = applyPersonality(body, intent, {
        random,
        previousOpening,
        message,
        allowOpening: template.includes("{opening}"),
        allowClosing: false
    });

    const sourceIds = facts.flatMap(
        fact => fact.sourceIds
    );

    const recordIds = [...new Set(
        facts.map(fact => fact.recordId)
    )];

    return {
        message: styled.text,
        sources: resolveSources(sourceIds),
        metadata: {
            mode: "historical",
            intent,
            topic: retrieval?.topic?.topic ?? null,
            relevanceScore: retrieval?.topic?.score ?? 0,
            strategy,
            tone: styled.tone,
            opening: styled.opening,
            factCount: facts.length,
            recordIds,
            followUp
        }
    };
}
