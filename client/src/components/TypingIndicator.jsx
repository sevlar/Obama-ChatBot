
import obamaPortrait from "../assets/obama-portrait.jpg";

function TypingIndicator() {
    return (
        <div
            className="chat-message assistant-message"
            role="status"
        >
            <img
                src={obamaPortrait}
                alt=""
                className="message-portrait"
            />

            <div className="message-content">

                <span className="message-sender">
                    Barack Obama
                </span>

                <div
                    className="typing-indicator"
                    aria-hidden="true"
                >
                    <span />
                    <span />
                    <span />
                </div>

                <span className="sr-only">
                    Preparing a response
                </span>

            </div>
        </div>
    );
}

export default TypingIndicator;
