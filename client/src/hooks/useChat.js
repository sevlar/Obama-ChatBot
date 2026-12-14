
import {
    useState,
    useRef,
    useEffect
} from "react";

import {
    createSession,
    deleteSession,
    getTopics,
    sendMessage as sendApiMessage
} from "../services/chatApi.js";

const MAX_MESSAGE_LENGTH = 2000;

/**
 * Creates the initial welcome message.
 */
function createWelcomeMessage(suggestions = []) {
    return {
        id: "welcome",
        sender: "bot",
        text: "Hello there. It's good to have a chance to talk. We can explore my life, my presidency, leadership, or just have a conversation. What's on your mind?",
        sources: [],
        suggestions
    };
}

/**
 * Removes an unused backend session.
 */
async function releaseSession(sessionId) {
    if (!sessionId) return;

    try {
        await deleteSession(sessionId);
    } catch {
        // The backend may be unavailable or the
        // session may already have been removed.
    }
}

/**
 * Converts an API response into a frontend message.
 */
function createAssistantMessage(response) {
    return {
        id: response.id,
        sender: "bot",
        text: response.message,
        sources: response.sources,
        suggestions: response.suggestions,
        topic: response.topic,
        intent: response.intent
    };
}

/**
 * Manages chatbot messages, sessions and API requests.
 */
export function useChat() {
    const [messages, setMessages] = useState(
        () => [createWelcomeMessage()]
    );

    const [isLoading, setIsLoading] = useState(false);
    const [isInitialising, setIsInitialising] = useState(true);
    const [error, setError] = useState(null);

    const sessionIdRef = useRef(null);
    const requestPendingRef = useRef(false);
    const initialisingRef = useRef(true);
    const requestIdRef = useRef(0);
    const abortControllerRef = useRef(null);
    const failedMessageRef = useRef(null);

    /**
     * Initialises a new backend conversation.
     */
    async function initialiseConversation() {
        const requestId = ++requestIdRef.current;

        initialisingRef.current = true;

        setIsInitialising(true);
        setError(null);

        let newSessionId = null;

        try {
            // Retrieve the backend's initial suggestions.
            const suggestions = await getTopics();

            if (requestId !== requestIdRef.current) {
                return false;
            }

            // Create an independent backend session.
            newSessionId = await createSession();

            // Dispose of sessions created by outdated requests.
            if (requestId !== requestIdRef.current) {
                await releaseSession(newSessionId);
                return false;
            }

            sessionIdRef.current = newSessionId;

            setMessages([
                createWelcomeMessage(suggestions)
            ]);

            return true;

        } catch {
            if (requestId !== requestIdRef.current) {
                return false;
            }

            setError(
                "Unable to start a conversation. Please try again."
            );

            return false;

        } finally {
            if (requestId === requestIdRef.current) {
                initialisingRef.current = false;
                setIsInitialising(false);
            }
        }
    }

    /**
     * Initialise the conversation when the application loads.
     */
    useEffect(() => {
        initialiseConversation();

        return () => {
            requestIdRef.current += 1;

            abortControllerRef.current?.abort();

            const sessionId = sessionIdRef.current;

            sessionIdRef.current = null;

            void releaseSession(sessionId);
        };
    }, []);

    /**
     * Requests a real response from the conversation engine.
     */
    async function requestResponse(text) {
        if (
            requestPendingRef.current ||
            initialisingRef.current ||
            !sessionIdRef.current
        ) {
            return false;
        }

        requestPendingRef.current = true;

        const requestId = ++requestIdRef.current;
        const controller = new AbortController();

        abortControllerRef.current = controller;

        setIsLoading(true);
        setError(null);

        failedMessageRef.current = null;

        try {
            const response = await sendApiMessage(
                sessionIdRef.current,
                text,
                controller.signal
            );

            // Ignore responses belonging to an old conversation.
            if (requestId !== requestIdRef.current) {
                return false;
            }

            const assistantMessage =
                createAssistantMessage(response);

            setMessages(previousMessages => [
                ...previousMessages,
                assistantMessage
            ]);

            return true;

        } catch (requestError) {
            if (
                requestId !== requestIdRef.current ||
                requestError.name === "AbortError"
            ) {
                return false;
            }

            failedMessageRef.current = text;

            if (requestError.code === "SESSION_NOT_FOUND") {
                sessionIdRef.current = null;

                setError(
                    "The conversation session is no longer available. Retry to reconnect with a new session."
                );
            } else {
                setError(
                    requestError.message ||
                    "Unable to generate a response. Please try again."
                );
            }

            return false;

        } finally {
            if (requestId === requestIdRef.current) {
                requestPendingRef.current = false;
                abortControllerRef.current = null;

                setIsLoading(false);
            }
        }
    }

    /**
     * Submits a new user message.
     */
    function sendMessage(message) {
        if (
            requestPendingRef.current ||
            initialisingRef.current ||
            failedMessageRef.current !== null ||
            !sessionIdRef.current ||
            typeof message !== "string"
        ) {
            return false;
        }

        const text = message.trim();

        if (
            !text ||
            message.length > MAX_MESSAGE_LENGTH
        ) {
            return false;
        }

        const userMessage = {
            id: crypto.randomUUID(),
            sender: "user",
            text
        };

        setMessages(previousMessages => [
            ...previousMessages,
            userMessage
        ]);

        void requestResponse(text);

        return true;
    }

    /**
     * Retries an unsuccessful request without adding
     * a duplicate user message.
     */
    async function retryMessage() {
        if (
            requestPendingRef.current ||
            initialisingRef.current
        ) {
            return false;
        }

        const failedMessage = failedMessageRef.current;

        if (!failedMessage) {
            return initialiseConversation();
        }

        // Recover from a deleted or lost backend session.
        if (!sessionIdRef.current) {
            const requestId = ++requestIdRef.current;

            requestPendingRef.current = true;

            setIsLoading(true);
            setError(null);

            try {
                const newSessionId = await createSession();

                if (requestId !== requestIdRef.current) {
                    await releaseSession(newSessionId);
                    return false;
                }

                sessionIdRef.current = newSessionId;

                setMessages(previousMessages => [
                    ...previousMessages,
                    {
                        id: crypto.randomUUID(),
                        sender: "bot",
                        text: "We've reconnected with a new conversation session. I may no longer remember our earlier discussion.",
                        sources: [],
                        suggestions: []
                    }
                ]);

            } catch {
                if (requestId === requestIdRef.current) {
                    setError(
                        "Unable to reconnect. Please try again."
                    );
                }

                return false;

            } finally {
                if (requestId === requestIdRef.current) {
                    requestPendingRef.current = false;
                    setIsLoading(false);
                }
            }
        }

        return requestResponse(failedMessage);
    }

    /**
     * Clears the current conversation and starts a new one.
     */
    async function restartConversation() {
        const restartId = ++requestIdRef.current;

        abortControllerRef.current?.abort();
        abortControllerRef.current = null;

        requestPendingRef.current = false;
        initialisingRef.current = true;

        failedMessageRef.current = null;

        const previousSessionId = sessionIdRef.current;

        sessionIdRef.current = null;

        setMessages([createWelcomeMessage()]);
        setIsLoading(false);
        setIsInitialising(true);
        setError(null);

        await releaseSession(previousSessionId);

        if (restartId !== requestIdRef.current) {
            return false;
        }

        return initialiseConversation();
    }

    return {
        messages,
        isLoading,
        isInitialising,
        error,
        sendMessage,
        retryMessage,
        restartConversation
    };
}
