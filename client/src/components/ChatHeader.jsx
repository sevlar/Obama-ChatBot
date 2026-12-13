
import obamaPortrait from "../assets/obama-portrait.jpg";

function ChatHeader({
    onRestart,
    restartDisabled = false
}) {
    return (
        <header className="chat-header">

            <div className="chat-identity">

                <img
                    src={obamaPortrait}
                    alt=""
                    className="header-portrait"
                />

                <div className="chat-identity-text">
                    <h1>Barack Obama</h1>

                    <p className="chat-subtitle">
                        44th President of the United States of America
                    </p>
                </div>

            </div>

            <button
                type="button"
                className="restart-button"
                onClick={onRestart}
                disabled={restartDisabled}
                aria-label="Restart conversation"
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M3 12a9 9 0 1 1 9 9" />
                    <path d="M3 4v8h8" />
                </svg>

                <span>Restart</span>
            </button>

        </header>
    );
}

export default ChatHeader;
