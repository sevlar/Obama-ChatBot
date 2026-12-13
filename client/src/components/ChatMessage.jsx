
import obamaPortrait from "../assets/obama-portrait.jpg";
import SuggestedTopics from "./SuggestedTopics.jsx";
import SourceCitation from "./SourceCitation.jsx";

function ChatMessage({
    message,
    showSuggestions = false,
    onSuggestionSelect,
    suggestionsDisabled = false
}) {
    const isUser = message.sender === "user";

    return (
        <article
            className={`chat-message ${
                isUser ? "user-message" : "assistant-message"
            }`}
        >
            {/* Assistant portrait */}
            {!isUser && (
                <img
                    src={obamaPortrait}
                    alt=""
                    className="message-portrait"
                />
            )}

            <div className="message-content">

                {/* Sender identification */}
                <span className="message-sender">
                    {isUser ? "You" : "Barack Obama"}
                </span>

                {/* Message bubble */}
                <div className="message-bubble">
                    <p>{message.text}</p>
                </div>

                {/* Historical source references */}
                {!isUser && (
                    <SourceCitation
                        sources={message.sources}
                    />
                )}

                {/* Conversation suggestions */}
                {!isUser && showSuggestions && (
                    <SuggestedTopics
                        suggestions={message.suggestions}
                        onSelect={onSuggestionSelect}
                        disabled={suggestionsDisabled}
                    />
                )}

            </div>
        </article>
    );
}

export default ChatMessage;
