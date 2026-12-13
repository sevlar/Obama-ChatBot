# API and structured data design

## Purpose and scope

The React frontend communicates with the Express backend through JSON REST endpoints. The existing `/api/message` endpoint is retained and extended. The rule-based engine uses curated data, without a database or external LLM. This document describes proposed behaviour, not completed implementation.

## API contracts

| Method | Endpoint | Request | Successful response |
|---|---|---|---|
| POST | `/api/session` | Empty JSON object | 201: sessionId |
| POST | `/api/message` | sessionId, message | 200: sessionId, response |
| DELETE | `/api/session/:sessionId` | Session ID in path | 204: no body |
| GET | `/api/topics` | None | 200: topics array |
| GET | `/api/health` | None | 200: status |

Example message request:

```json
{"sessionId":"session-123","message":"Tell me about your presidency."}
```

Illustrative response (identifiers and content are placeholders):

```json
{
  "success": true,
  "sessionId": "session-123",
  "response": {
    "id": "response-001",
    "message": "Generated conversational response",
    "topic": "presidency",
    "intent": "historical_question",
    "sources": ["SRC-001"],
    "suggestions": ["What were your achievements?", "What challenges did you face?"]
  }
}
```

Source IDs refer to approved source records. To render citations without an additional endpoint, the implementation should resolve these IDs into source objects containing `id`, `title` and `url` in the response; the example above illustrates the internal references. General conversation may have an empty sources array and a null topic. Suggestions are strings, with up to three per response.

## Request lifecycle

```mermaid
sequenceDiagram
    participant R as React
    participant A as Express API
    participant E as Conversation engine
    participant D as JSON data
    R->>A: POST /api/message
    A->>A: Validate request and session
    A->>E: Message and context
    E->>D: Retrieve relevant patterns and knowledge
    D-->>E: Approved content and rules
    E->>E: Construct response and update context
    E-->>A: Message, sources, suggestions
    A-->>R: JSON response
```

## Runtime data

Research remains separate from runtime data. The following schemas are conceptual field definitions to be refined during implementation.

| File | Proposed fields |
|---|---|
| knowledge.json | id, topicId, subtopic, date, fact, keywords, supportedIntents, sourceIds, relatedRecordIds |
| intents.json | id, patterns, keywords |
| topics.json | id, label, aliases, primaryKeywords, relatedKeywords |
| personality.json | id, applicableIntents, rule, constraints |
| generalConversation.json | id, intentIds, patterns, responseTemplateIds |
| responseTemplates.json | id, applicableIntents, structure, requiredFields |
| conversationFlows.json | id, topicId, stage, transitions, suggestions |
| sources.json | id, title, publisher, url, date |

Topic and intent IDs connect recognition to knowledge and general conversation. Knowledge records reference sources by ID. Personality rules and templates shape both historical and everyday replies. Conversation flows provide contextual progression. Validate unique IDs, references and required fields before use. Historical content must remain traceable to reviewed research; do not invent personal experiences or quotations.

## Session state

Temporary server-side state contains sessionId, activeTopic, activeSubtopic, previousIntent, conversationStage, recentResponseIds and lastActivity. React holds the visible message history. A restart clears both and creates a new session. Server restart loses in-memory state. Explicit new topics take precedence over earlier context.

No permanent conversation history is stored. A 30-minute inactivity timeout is proposed but explicitly deferred until the end of the project tasks; it is not a current implementation requirement. Revisit cleanup and expiry handling then.

## Validation and error handling

| Condition | Proposed behaviour |
|---|---|
| Unrecognised topic or low score | 200; respond using general conversational patterns |
| Missing historical facts | 200; acknowledge knowledge limitation naturally |
| Empty, non-string or malformed message | 400; controlled validation error |
| Message exceeds 2,000 characters | 400; explain limit |
| Unknown session | 404; frontend offers a fresh session |
| Backend unavailable | Frontend preserves input and offers retry |
| Unexpected error | 500; generic public error, no stack trace |

Error example: `{"success":false,"error":{"code":"INVALID_MESSAGE","message":"Enter a valid message."}}`.

## Proposed limits and safeguards

Maximum message length: 2,000 characters. Recent response IDs: 10. Suggestions: up to 3. Use server-generated unpredictable session IDs, bounded JSON request bodies, safe text rendering and validated citation URLs. Do not expose internal errors. These safeguards and limits require implementation and testing; they are not verified results.

## Design rationale

Separating API contracts, conversational logic and structured data supports maintainability and independent testing. Matching scores guide retrieval, never rejection of valid conversation. Response depth follows the user's question and available evidence, not score alone. The consistent response contract supports both casual conversation and detailed historical discussion. The proposed endpoint status codes, field names and source resolution approach are design defaults subject to implementation review.
