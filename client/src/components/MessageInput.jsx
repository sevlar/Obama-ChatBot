
import { useState } from "react";

const MAX_MESSAGE_LENGTH = 2000;

function MessageInput({
    onSend,
    disabled = false
}) {
    const [input, setInput] = useState("");

    const trimmedInput = input.trim();

    const canSend =
        !disabled &&
        trimmedInput.length > 0 &&
        input.length <= MAX_MESSAGE_LENGTH;

    // Submit a valid message
    function handleSubmit(event) {
        event.preventDefault();

        if (!canSend) return;
        const accepted = onSend(trimmedInput);

        if (accepted) {
            setInput("");
        }
    }

    // Enter submits, Shift + Enter creates a new line
    function handleKeyDown(event) {
        if (event.nativeEvent.isComposing) return;

        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();

            if (canSend) {
                event.currentTarget.form.requestSubmit();
            }
        }
    }

    return (
        <form
            className="message-form"
            onSubmit={handleSubmit}
        >
            <div className="message-input-row">

                <label
                    htmlFor="message-input"
                    className="sr-only"
                >
                    Type your message
                </label>

                <textarea
                    id="message-input"
                    className="message-input"
                    placeholder="Type your message..."
                    value={input}
                    onChange={(event) =>
                        setInput(event.target.value)
                    }
                    onKeyDown={handleKeyDown}
                    maxLength={MAX_MESSAGE_LENGTH}
                    rows={2}
                    disabled={disabled}
                    aria-describedby="input-instructions"
                />

                <button
                    type="submit"
                    className="send-button"
                    disabled={!canSend}
                    aria-label="Send message"
                >
                    <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="m22 2-7 20-4-9-9-4Z" />
                        <path d="M22 2 11 13" />
                    </svg>
                </button>

            </div>

            <div className="input-information">

                <span id="input-instructions">
                    Enter to send · Shift + Enter
                    for a new line
                </span>

                <span
                    className={
                        input.length === MAX_MESSAGE_LENGTH
                            ? "character-count limit-reached"
                            : "character-count"
                    }
                >
                    {input.length}/{MAX_MESSAGE_LENGTH}
                </span>

            </div>
        </form>
    );
}

export default MessageInput;
