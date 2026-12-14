# Conversational engine design

Design agreed 13 December 2026. Updated at Stage 8 to describe implemented behaviour and remaining limitations.

## Objectives

Every valid conversational message receives a response. The engine approximates Obama's public communication style using independently implemented rules and curated templates, without external AI. Historical knowledge enriches conversation rather than acting as an admission threshold. The interface identifies the experience as a simulation.

## Processing flow

```mermaid
flowchart TD
    A[Receive message] --> B[Validate input]
    B -->|Invalid| X[Return validation error]
    B -->|Valid| C[Normalise and load context]
    C --> D[Identify intent and score topics]
    D --> E{Relevant verified knowledge available?}
    E -->|Yes| F[Retrieve facts and source IDs]
    E -->|No or ambiguous| G[Select general reply or natural clarification]
    F --> H[Choose personality rules and response depth]
    G --> H
    H --> I[Assemble response and relevant follow-ups]
    I --> J[Update temporary context]
    J --> K[Return response and applicable citations]
```

## Input and intent recognition

Normalise case, whitespace, punctuation and common contractions while preserving negation and question words. Match whole tokens and phrases. Recognise greetings, identity, historical questions, achievements, explanations, challenges, biography, advice, follow-ups, farewells and everyday conversation. Unknown intent selects a general conversational strategy rather than rejecting the message.

## Topic matching

Implemented weights: exact phrase +5, alias +4, primary keyword +3, related keyword +1, relevant context +2. Count distinct matches and avoid double-counting overlapping phrases. Explicit new topics override inherited context. Ties can prompt natural clarification. Scores are relevance heuristics, not probabilities.

| Score | Response strategy |
|---|---|
| 0 | General conversational response |
| 1–2 | General response with relevant thematic connections |
| 3–5 | Topic-specific content where supported |
| 6–9 | Consider detailed historical content |
| 10+ | Consider broader historical context and related records |

These bands are heuristics. No score rejects valid input. A short exact question may warrant a detailed answer even with a low score; a greeting with a high score may need only a short reply. Depth depends on intent, requested detail and available evidence. Never retrieve unrelated facts merely to satisfy a score band.

## Knowledge and personality

Historical records contain an ID, topic, subtopic, factual content, applicable intents, keywords, related records and source IDs. The knowledge retriever selects relevant approved records; the response builder attaches their sources. Historical facts have first-person adaptations that retain the original source references. Missing historical evidence must not be replaced with invented facts, private experiences, political positions or quotations. Approved everyday preferences may be fictional within the disclosed simulation.

General conversation patterns cover greetings, education, work, hobbies, food, encouragement, humour and everyday discussion. General replies need not cite sources unless they introduce historical claims. For an unfamiliar factual question, acknowledge the knowledge limitation naturally and continue with a useful question or related discussion. The rule-based system cannot answer arbitrary factual questions accurately.

The personality engine selects applicable researched communication patterns: inclusive language, realistic optimism, balanced reasoning, reflection, structured explanation, occasional parallelism, empathy and constructive encouragement. Adapt the research rules into runtime conditions and templates. Do not apply every rule at once or alter verified facts. Use the previous opening and general response to reduce repetition. Simulated wording is not an authentic quotation.

## Context and branching

Maintain temporary session ID, current and previous historical topics, active mode, general topic and pattern, last general response, last intent, historical record IDs, last opening, recent exchanges and last activity. Explicit topic changes override prior context. Ambiguous follow-ups inherit context only when relevant; clarification preserves useful state. Restart clears session state and visible history. Sessions are not persistent.

```mermaid
flowchart TD
    A[Healthcare discussion] --> B[Objectives]
    A --> C[Outcomes]
    A --> D[Challenges]
    B --> E[Relevant objectives records]
    C --> F[Relevant outcomes records]
    D --> G[Relevant debate records]
    E --> H[Context-specific follow-ups]
    F --> H
    G --> H
    H --> I[Continue or change topic]
```

Suggested choices and free-text follow-ups use the same engine. Branch selection changes retrieved records, subtopic and subsequent suggestions.

## Pseudocode

```text
FUNCTION generateResponse(message, sessionId):
    VALIDATE message
    LOAD temporary context
    NORMALISE input
    IDENTIFY intent and score topics
    RESOLVE topic using explicit matches and context
    IF relevant verified knowledge exists AND intent calls for it:
        RETRIEVE relevant facts and sources
    ELSE:
        SELECT general conversation or clarification strategy
    DETERMINE depth from intent, requested detail and evidence
    SELECT applicable personality rules and response template
    CONSTRUCT response without inventing factual claims
    ATTACH sources for historical claims
    SELECT relevant follow-up options
    UPDATE temporary context
    RETURN structured response
END FUNCTION
```

## Requirements and verification approach

| Requirement | Implementation / verification |
|---|---|
| FR-01, FR-02 | Free text and intent classification; test paraphrases and unknown input. |
| FR-03, FR-12 | Historical retrieval and citations; verify facts against approved records. |
| FR-04, FR-13 | Personality rules and response variation; check appropriateness and repetition. |
| FR-05, FR-06, FR-11 | Context and branching; test follow-ups, topic switches and suggested choices. |
| FR-07 | Natural recovery; test zero scores, ambiguous input and missing facts. |
| FR-08, FR-09 | Restart and temporary history; verify session isolation and reset. |
| FR-10 | Visible simulation disclosure. |

Runtime general conversation patterns reside in `server/data/generalConversation.json`. Existing research remains separate from runtime data. Scoring, vocabulary and templates were refined through testing. See testing strategy for reported results.
## Simulated preferences

`preferenceEngine.js` recognises complete approved subjects in questions such as “Do you like Snickers?” and “Are you a fan of …?”. Approved subjects are defined in `generalConversation.json` using `preferenceSubjects`. The classifier and fallback handler route these to everyday responses. Fictional preferences are not historical evidence and have no citations. Unknown subjects still use ordinary fallback rules; arbitrary opinions and all possible favourite questions are not supported. Historical and identity handling remain separate. Suggestions use the active conversation mode and deprioritise explored branches.
