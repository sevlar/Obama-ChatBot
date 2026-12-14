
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

import {
    getContext,
    updateContext
} from "./contextManager.js";

import {
    generateSuggestions
} from "./suggestionEngine.js";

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
 * Constructs a response using the available knowledge
 * and optional conversational context.
 */
function constructResponse(
    text,
    context,
    responseOptions
) {
    // Retrieve the initial conversational analysis.
    let retrieval = retrieveKnowledge(text, {
        context
    });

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

        // Preserve context when retrieving additional
        // records for more detailed responses.
        if (recordLimit > 1) {
            retrieval = retrieveKnowledge(text, {
                limit: recordLimit,
                context,
                expandRelated: true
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

/**
 * Coordinates the complete conversational process.
 *
 * Historical relevance determines the response pathway,
 * not whether the user receives a response.
 *
 * Supports independent messages and session-based
 * conversations.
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
        previousOpening = "",
        sessionId = null,
        includeSuggestions = true,
        suggestionLimit = 3
    } = options;

    const text = typeof message === "string"
        ? message.trim()
        : "";

    // Retrieve existing session context when available.
    const context =
        typeof sessionId === "string"
            ? getContext(sessionId)
            : null;

    const responseOptions = {
        random,
        includeFollowUp,
        context,
        previousOpening:
            context?.lastOpening || previousOpening
    };

    // Generate the response using the available context.
    const response = constructResponse(
        text,
        context,
        responseOptions
    );

    // Store completed interactions in valid sessions.
    // Stateless requests do not create session data.
    if (
        context &&
        text.length > 0 &&
        isValidResponse(response)
    ) {
        updateContext(
            sessionId,
            text,
            response
        );
    }

        // Generate optional conversational branches.
    const suggestions = includeSuggestions
        ? generateSuggestions(
            response,
            context,
            {
                limit: suggestionLimit,
                currentMessage: text
            }
        )
        : [];

    return {
        ...response,
        suggestions
    };
}
