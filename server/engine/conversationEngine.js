
import {
    retrieveKnowledge
} from "./knowledgeRetriever.js";

import {
    determineFactLimit,
    buildHistoricalResponse
} from "./responseBuilder.js";

import {
    handleFallback
} from "./fallbackHandler.js";

/**
 * Determines how many historical records should be
 * retrieved to support the requested response depth.
 */
export function determineRecordLimit(
    strategy,
    message = ""
) {
    const factLimit = determineFactLimit(
        strategy,
        message
    );

    if (factLimit >= 8) {
        return 3;
    }

    if (factLimit >= 5) {
        return 2;
    }

    return 1;
}

/**
 * Validates the structure of a constructed response.
 */
export function isValidResponse(response) {
    return Boolean(
        response &&
        typeof response.message === "string" &&
        response.message.trim().length > 0 &&
        Array.isArray(response.sources) &&
        response.metadata &&
        typeof response.metadata === "object" &&
        typeof response.metadata.mode === "string"
    );
}

/**
 * Coordinates the complete conversational process.
 *
 * Historical relevance determines the response pathway,
 * not whether the user receives a response.
 *
 * @param {string} message - User message.
 * @param {object} options - Response settings.
 * @returns {object} Constructed chatbot response.
 */
export function generateResponse(
    message,
    options = {}
) {
    const {
        random = Math.random,
        includeFollowUp = true,
        previousOpening = ""
    } = options;

    const text = typeof message === "string"
        ? message.trim()
        : "";

    const responseOptions = {
        random,
        includeFollowUp,
        previousOpening
    };

    // Retrieve the initial conversational analysis.
    let retrieval = retrieveKnowledge(text);

    // Identity questions must always disclose that
    // the chatbot is an educational simulation.
    if (retrieval.intent.intent === "identity") {
        return handleFallback(
            text,
            retrieval,
            responseOptions
        );
    }

    // Historical questions use retrieved knowledge.
    if (retrieval.mode === "historical") {
        const recordLimit = determineRecordLimit(
            retrieval.topic.strategy,
            text
        );

        // Retrieve additional relevant records when
        // a more detailed response is requested.
        if (recordLimit > 1) {
            retrieval = retrieveKnowledge(text, {
                limit: recordLimit
            });
        }

        const historicalResponse =
            buildHistoricalResponse(
                text,
                retrieval,
                responseOptions
            );

        if (isValidResponse(historicalResponse)) {
            return historicalResponse;
        }

        // Missing historical information should not
        // prevent a conversational response.
        return handleFallback(
            text,
            {
                ...retrieval,
                mode: "clarification"
            },
            responseOptions
        );
    }

    // General conversation, unfamiliar questions
    // and ambiguous topics use fallback handling.
    return handleFallback(
        text,
        retrieval,
        responseOptions
    );
}
