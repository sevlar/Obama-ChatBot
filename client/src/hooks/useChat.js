
import { useState, useRef } from "react";

const MAX_MESSAGE_LENGTH = 2000;

// Initial conversation suggestions
const DEFAULT_SUGGESTIONS = [
    {
        id: "default_biography",
        label: "Explore my early life",
        message: "Tell me about your early life.",
        intent: "biography"
    },
    {
        id: "default_presidency",
        label: "Discuss my presidency",
        message: "Tell me about your presidency.",
        intent: "historical_question"
    },
    {
        id: "default_advice",
        label: "Ask for advice",
        message: "What advice would you give to a university student?",
        intent: "advice"
    }
];

// Temporary follow-up suggestions
const PREVIEW_SUGGESTIONS = [
    {
        id: "preview_achievements",
        label: "Explore my achievements",
        message: "What were your greatest achievements?",
        intent: "achievements"
    },
    {
        id: "preview_challenges",
        label: "Discuss my challenges",
        message: "What challenges did you face?",
        intent: "challenges"
    },
    {
        id: "preview_leadership",
        label: "Talk about leadership",
        message: "What makes a good leader?",
        intent: "advice"
    }
];

// Create the initial welcome message
function createWelcomeMessage() {
    return {
        id: "welcome",
        sender: "bot",
        text: "Hello there. It's good to have a chance to talk. We can explore my life, my presidency, leadership, or just have a conversation. What's on your mind?",
        sources: [],
        suggestions: DEFAULT_SUGGESTIONS
    };
}

// Temporary response for frontend testing

// Temporary responses for frontend testing
function createPreviewResponse(message) {
    const suggestions = PREVIEW_SUGGESTIONS.filter(
        (suggestion) =>
            suggestion.message.toLowerCase() !==
            message.toLowerCase()
    );

    const isBiographyPreview =
        message.toLowerCase() ===
            "tell me about your early life." ||
        message.toLowerCase() ===
            "where were you born?";

    // Historical response fixture
    if (isBiographyPreview) {
        return {
            id: crypto.randomUUID(),
            sender: "bot",
            text: "I, Barack Hussein Obama II, was born on 4 August 1961 in Honolulu, Hawaii.\n\nMy father, Barack Obama Sr., was Kenyan, and my mother, Stanley Ann Dunham, was American.",
            sources: [
                {
                    id: "preview_source_1",
                    title: "Obama Presidential Library",
                    publisher:
                        "National Archives and Records Administration",
                    url: "https://www.obamalibrary.gov/"
                },
                {
                    id: "preview_source_2",
                    title: "Obama White House Archive",
                    publisher: "The White House",
                    url: "https://obamawhitehouse.archives.gov/"
                }
            ],
            suggestions
        };
    }

    // General response fixture
    return {
        id: crypto.randomUUID(),
        sender: "bot",
        text: "This is a temporary frontend test response. The conversation engine will be connected during a later stage.",
        sources: [],
        suggestions
    };
}


// Temporary asynchronous request for frontend testing
function requestPreviewResponse(message) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {

            // Deliberately simulate a failed request
            if ( message.toLowerCase() === "test error" && Math.random() < 0.5) 
            {
                reject(
                    new Error("Unable to generate a response.")
                );

                return;
            }

            resolve(createPreviewResponse(message));

        }, 1000);
    });
}



export function useChat() {
    const [messages, setMessages] = useState(
        () => [createWelcomeMessage()]
    );

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [failedMessage, setFailedMessage] = useState(null);

    // Prevent simultaneous requests
    const requestPendingRef = useRef(false);

    // Identify the current request
    const requestIdRef = useRef(0);

    // Request and process an assistant response
    async function requestResponse(text) {
        if (requestPendingRef.current) {
            return false;
        }

        requestPendingRef.current = true;

        const requestId = ++requestIdRef.current;

        setIsLoading(true);
        setError(null);
        setFailedMessage(null);

        try {
            const response =
                await requestPreviewResponse(text);

            // Ignore responses from previous conversations
            if (requestId !== requestIdRef.current) {
                return false;
            }

            setMessages((previousMessages) => [
                ...previousMessages,
                response
            ]);

            return true;

        } catch {

            if (requestId !== requestIdRef.current) {
                return false;
            }

            setError(
                "Unable to generate a response. Please try again."
            );

            setFailedMessage(text);

            return false;

        } finally {

            if (requestId === requestIdRef.current) {
                requestPendingRef.current = false;
                setIsLoading(false);
            }
        }
    }

    // Validate and submit a new user message
    function sendMessage(message) {
        if (
            requestPendingRef.current ||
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

        setMessages((previousMessages) => [
            ...previousMessages,
            userMessage
        ]);

        requestResponse(text);

        return true;
    }

    // Retry without duplicating the user message
    function retryMessage() {
        if (
            !failedMessage ||
            requestPendingRef.current
        ) {
            return false;
        }

        return requestResponse(failedMessage);
    }

    // Reset the conversation
    function restartConversation() {

        // Invalidate any outstanding request
        requestIdRef.current += 1;

        requestPendingRef.current = false;

        setMessages([createWelcomeMessage()]);
        setIsLoading(false);
        setError(null);
        setFailedMessage(null);
    }

    return {
        messages,
        isLoading,
        error,
        sendMessage,
        retryMessage,
        restartConversation
    };
}
