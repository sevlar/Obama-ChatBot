
/**
 * Common English contractions and their expanded forms.
 * Expanding contractions helps preserve meaning during matching.
 */
const contractions = {
    "i'm": "i am",
    "i've": "i have",
    "i'll": "i will",
    "i'd": "i would",
    "you're": "you are",
    "you've": "you have",
    "you'll": "you will",
    "we're": "we are",
    "we've": "we have",
    "we'll": "we will",
    "they're": "they are",
    "it's": "it is",
    "that's": "that is",
    "what's": "what is",
    "who's": "who is",
    "how's": "how is",
    "there's": "there is",
    "don't": "do not",
    "doesn't": "does not",
    "didn't": "did not",
    "can't": "cannot",
    "couldn't": "could not",
    "won't": "will not",
    "wouldn't": "would not",
    "shouldn't": "should not",
    "isn't": "is not",
    "aren't": "are not",
    "wasn't": "was not",
    "weren't": "were not",
    "haven't": "have not",
    "hasn't": "has not",
    "hadn't": "had not",
    "let's": "let us"
};

/**
 * Expands supported contractions without modifying
 * unrelated words.
 *
 * @param {string} text - Lowercase input text.
 * @returns {string} Text with expanded contractions.
 */
function expandContractions(text) {
    return text.replace(
        /\b[a-z]+(?:'[a-z]+)+\b/g,
        word => contractions[word] ?? word
    );
}

/**
 * Normalises text for consistent conversational matching.
 * Preserves meaningful words, numbers and negation.
 *
 * @param {string} text - Original text.
 * @returns {string} Normalised text.
 */
export function normaliseText(text) {
    if (typeof text !== "string") {
        return "";
    }

    let normalised = text
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[‘’]/g, "'");

    normalised = expandContractions(normalised);

    return normalised
        .replace(/[^\p{L}\p{N}'\s]/gu, " ")
        .replace(/'/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Converts text into individual word tokens.
 *
 * @param {string} text - Input text.
 * @returns {string[]} Array of normalised tokens.
 */
export function tokenise(text) {
    const normalised = normaliseText(text);

    return normalised ? normalised.split(" ") : [];
}

/**
 * Checks whether text contains a complete word or phrase.
 * Prevents incorrect substring matches.
 *
 * @param {string} text - Text being searched.
 * @param {string} phrase - Word or phrase to locate.
 * @returns {boolean} Whether a complete match exists.
 */
export function containsPhrase(text, phrase) {
    const normalisedText = normaliseText(text);
    const normalisedPhrase = normaliseText(phrase);

    if (!normalisedText || !normalisedPhrase) {
        return false;
    }

    return ` ${normalisedText} `.includes(
        ` ${normalisedPhrase} `
    );
}

/**
 * Prepares a user message for conversational analysis.
 *
 * @param {string} message - Original user message.
 * @returns {object} Processed message information.
 */
export function processInput(message) {
    const original = typeof message === "string"
        ? message
        : "";

    const normalised = normaliseText(original);
    const tokens = normalised
        ? normalised.split(" ")
        : [];

    return {
        original,
        normalised,
        tokens,
        uniqueTokens: [...new Set(tokens)],
        wordCount: tokens.length,
        hasQuestionMark: original.includes("?")
    };
}
