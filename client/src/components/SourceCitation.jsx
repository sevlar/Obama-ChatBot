
/**
 * Validate external source URLs.
 * Only HTTP and HTTPS links are permitted.
 */
function getSafeSourceUrl(url) {
    if (typeof url !== "string") {
        return null;
    }

    try {
        const parsedUrl = new URL(url);

        if (
            parsedUrl.protocol !== "https:" &&
            parsedUrl.protocol !== "http:"
        ) {
            return null;
        }

        return parsedUrl.href;
    } catch {
        return null;
    }
}

function SourceCitation({ sources = [] }) {
    if (!Array.isArray(sources)) {
        return null;
    }

    // Validate and remove duplicate sources
    const seenUrls = new Set();

    const validSources = sources.filter((source) => {
        const url = getSafeSourceUrl(source?.url);

        if (
            !url ||
            typeof source.title !== "string" ||
            !source.title.trim() ||
            seenUrls.has(url)
        ) {
            return false;
        }

        seenUrls.add(url);

        return true;
    });

    if (validSources.length === 0) {
        return null;
    }

    return (
        <details className="source-citations">

            <summary className="source-summary">

                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
                </svg>

                <span>
                    Historical sources ({validSources.length})
                </span>

                <svg
                    className="source-chevron"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="m6 9 6 6 6-6" />
                </svg>

            </summary>

            <ul className="source-list">

                {validSources.map((source) => (
                    <li
                        key={getSafeSourceUrl(source.url)}
                        className="source-item"
                    >
                        <a
                            href={getSafeSourceUrl(source.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="source-link"
                        >
                            <span className="source-title">
                                {source.title}
                            </span>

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
                                <path d="M13 5h6v6" />
                                <path d="m19 5-9 9" />
                                <path d="M19 13v6H5V5h6" />
                            </svg>

                            <span className="sr-only">
                                (opens in a new tab)
                            </span>
                        </a>

                        {typeof source.publisher === "string" && (
                            <p className="source-publisher">
                                {source.publisher}
                            </p>
                        )}
                    </li>
                ))}

            </ul>

        </details>
    );
}

export default SourceCitation;
