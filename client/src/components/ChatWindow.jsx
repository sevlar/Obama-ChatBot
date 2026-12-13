
import { useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage.jsx";
import TypingIndicator from "./TypingIndicator.jsx";

function ChatWindow({
    messages = [],
    onSuggestionSelect,
    suggestionsDisabled = false,
    isLoading = false,
    error = null,
    onRetry
}) {
    const windowRef = useRef(null);
    const shouldScrollRef = useRef(true);

    // Determine whether the user is near the bottom
    function handleScroll() {
        const container = windowRef.current;

        if (!container) return;

        const distanceFromBottom =
            container.scrollHeight -
            container.scrollTop -
            container.clientHeight;

        shouldScrollRef.current =
            distanceFromBottom <= 80;
    }

    // Scroll when appropriate
    useEffect(() => {
        const container = windowRef.current;

        if (messages.length === 1) {
            shouldScrollRef.current = true;
        }

        if (container && shouldScrollRef.current) {
            container.scrollTop = container.scrollHeight;
        }
    }, [messages, isLoading, error]);

    return (
        <section
            ref={windowRef}
            className="chat-window"
            role="log"
            aria-label="Conversation"
            aria-live="polite"
            aria-relevant="additions"
            onScroll={handleScroll}
            tabIndex={0}
        >
            {messages.map((message, index) => (
                <ChatMessage
                    key={message.id}
                    message={message}
                    showSuggestions={
                        index === messages.length - 1 &&
                        !isLoading &&
                        !error
                    }
                    onSuggestionSelect={
                        onSuggestionSelect
                    }
                    suggestionsDisabled={
                        suggestionsDisabled
                    }
                />
            ))}

            {/* Loading state */}
            {isLoading && <TypingIndicator />}

            {/* Error recovery */}
            {error && (
                <div className="chat-error">
                    <p role="alert">{error}</p>

                    <button
                        type="button"
                        className="retry-button"
                        onClick={onRetry}
                        disabled={isLoading}
                    >
                        Retry
                    </button>
                </div>
            )}
        </section>
    );
}

export default ChatWindow;
