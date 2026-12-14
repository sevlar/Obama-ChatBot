import { readFileSync } from "node:fs";
import { normaliseText } from "./inputProcessor.js";

const patterns = JSON.parse(readFileSync(new URL("../data/generalConversation.json", import.meta.url), "utf8"));
const preferences = patterns.filter(pattern => Array.isArray(pattern.preferenceSubjects));

// Match complete, approved subjects, not arbitrary political or factual claims.
export function findPreferencePattern(message) {
    if (typeof message !== "string") return null;
    const text = normaliseText(message);
    const match = text.match(/^(?:do you (?:like|enjoy|love)|are you a fan of|what do you think (?:of|about)|do you play) (.+)$/);
    const favourite = text.match(/^what is your favou?rite (colour|color)$/);
    const subject = match?.[1] ?? favourite?.[1];
    if (!subject) return null;
    return preferences.find(pattern => pattern.preferenceSubjects.includes(subject)) ?? null;
}
