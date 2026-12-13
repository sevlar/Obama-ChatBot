
import { useState } from "react";

import ChatHeader from "./components/ChatHeader.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import MessageInput from "./components/MessageInput.jsx";

import { useChat } from "./hooks/useChat.js";

import "./App.css";

function App() {
    const {
        messages,
        isLoading,
        error,
        sendMessage,
        retryMessage,
        restartConversation
    } = useChat();

    const [composerVersion, setComposerVersion] =
        useState(0);

    // Confirm before clearing an existing conversation
    function handleRestart() {
        if (messages.length > 1) {
            const confirmed = window.confirm(
                "Restart this conversation? Your current conversation will be cleared."
            );

            if (!confirmed) {
                return;
            }
        }

        restartConversation();

        // Clear any unsent text in the composer
        setComposerVersion((version) => version + 1);
    }

    return (
        <main className="app">

            {/* Application header */}
            <ChatHeader
                onRestart={handleRestart}
            />

            {/* Conversation history */}
            <ChatWindow
                messages={messages}
                onSuggestionSelect={sendMessage}
                suggestionsDisabled={isLoading}
                isLoading={isLoading}
                error={error}
                onRetry={retryMessage}
            />

            {/* Message composer */}
            <footer className="chat-footer">

                <MessageInput
                    key={composerVersion}
                    onSend={sendMessage}
                    disabled={isLoading}
                />

                <p className="simulation-disclosure">
                    Educational simulation inspired by
                    Barack Obama's public communication
                    style. Responses are not authentic
                    quotations.
                </p>

            </footer>

        </main>
    );
}

export default App;
