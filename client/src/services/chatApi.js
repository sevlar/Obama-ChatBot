
const API_BASE_URL = "/api";

/**
 * Represents an unsuccessful API request.
 */
export class ApiError extends Error {
    constructor(message, code, status = 0) {
        super(message);

        this.name = "ApiError";
        this.code = code;
        this.status = status;
    }
}

/**
 * Sends a request to the backend API.
 */
async function request(endpoint, options = {}) {
    const {
        method = "GET",
        body,
        signal
    } = options;

    let response;

    try {
        response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                method,
                signal,
                headers: {
                    "Content-Type": "application/json"
                },
                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {})
            }
        );
    } catch (error) {
        // Preserve intentional request cancellation
        if (error.name === "AbortError") {
            throw error;
        }

        throw new ApiError(
            "Unable to connect to the chatbot server.",
            "NETWORK_ERROR"
        );
    }

    let data;

    try {
        data = await response.json();
    } catch (error) {
        if (error.name === "AbortError") {
            throw error;
        }

        throw new ApiError(
            "The server returned an invalid response.",
            "INVALID_RESPONSE",
            response.status
        );
    }

    // Handle unsuccessful backend responses
    if (!response.ok || data?.success === false) {
        throw new ApiError(
            data?.error?.message ??
                "The request could not be completed.",

            data?.error?.code ??
                "REQUEST_FAILED",

            response.status
        );
    }

    return data;
}

/**
 * Checks backend availability.
 */
export async function checkHealth(signal) {
    return request("/health", { signal });
}

/**
 * Creates a new conversation session.
 */
export async function createSession(signal) {
    const data = await request("/session", {
        method: "POST",
        signal
    });

    if (
        typeof data?.sessionId !== "string" ||
        !data.sessionId.trim()
    ) {
        throw new ApiError(
            "The server returned an invalid session.",
            "INVALID_SESSION_RESPONSE"
        );
    }

    return data.sessionId;
}

/**
 * Sends a message to the conversation engine.
 */
export async function sendMessage(
    sessionId,
    message,
    signal
) {
    const data = await request("/message", {
        method: "POST",
        body: {
            sessionId,
            message
        },
        signal
    });

    const response = data?.response;

    // Validate the expected response structure
    if (
        data?.sessionId !== sessionId ||
        typeof response?.id !== "string" ||
        typeof response?.message !== "string" ||
        !response.message.trim() ||
        !Array.isArray(response.sources) ||
        !Array.isArray(response.suggestions)
    ) {
        throw new ApiError(
            "The server returned an invalid chat response.",
            "INVALID_CHAT_RESPONSE"
        );
    }

    return response;
}

/**
 * Retrieves initial conversation suggestions.
 */
export async function getTopics(signal) {
    const data = await request("/topics", {
        signal
    });

    if (!Array.isArray(data?.suggestions)) {
        throw new ApiError(
            "The server returned invalid suggestions.",
            "INVALID_TOPICS_RESPONSE"
        );
    }

    return data.suggestions;
}

/**
 * Deletes an existing conversation session.
 */
export async function deleteSession(
    sessionId,
    signal
) {
    return request(
        `/session/${encodeURIComponent(sessionId)}`,
        {
            method: "DELETE",
            signal
        }
    );
}
