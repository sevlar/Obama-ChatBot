
function SuggestedTopics({
    suggestions = [],
    onSelect,
    disabled = false
}) {
    if (suggestions.length === 0) {
        return null;
    }

    return (
        <section
            className="suggested-topics"
            aria-label="Suggested conversation topics"
        >
            <p className="suggestions-heading">
                Suggested topics
            </p>

            <div className="suggestion-list">

                {suggestions.map((suggestion) => (
                    <button
                        key={suggestion.id}
                        type="button"
                        className="suggestion-button"
                        disabled={disabled}
                        onClick={() =>
                            onSelect(suggestion.message)
                        }
                    >
                        <span>{suggestion.label}</span>

                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7" />
                            <path d="M7 7h10v10" />
                        </svg>
                    </button>
                ))}

            </div>
        </section>
    );
}

export default SuggestedTopics;
