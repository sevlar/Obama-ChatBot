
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
        isInitialising,
        error,
        sendMessage,
        retryMessage,
        restartConversation
    } = useChat();

    const [composerVersion, setComposerVersion] =
        useState(0);

    const inputDisabled =
        isLoading ||
        isInitialising ||
        Boolean(error);

    function handleRestart() {
        if (messages.length > 1) {
            const confirmed = window.confirm(
                "Restart this conversation? Your current conversation will be cleared."
            );

            if (!confirmed) return;
        }

        void restartConversation();

        setComposerVersion(version => version + 1);
    }

    return (
        <main className="app">

            <ChatHeader
                onRestart={handleRestart}
                restartDisabled={isInitialising}
            />

            <ChatWindow
                messages={messages}
                onSuggestionSelect={sendMessage}
                suggestionsDisabled={inputDisabled}
                isLoading={isLoading}
                error={error}
                onRetry={retryMessage}
            />

            <footer className="chat-footer">

                {isInitialising && (
                    <p
                        className="connection-status"
                        role="status"
                    >
                        Connecting to the chatbot...
                    </p>
                )}

                <MessageInput
                    key={composerVersion}
                    onSend={sendMessage}
                    disabled={inputDisabled}
                />

                <p className="simulation-disclosure">
                    Educational simulation inspired by Barack
                    Obama's public communication style.
                    Responses are not authentic quotations.
                </p>

            </footer>

        </main>
    );
}

export default App;
