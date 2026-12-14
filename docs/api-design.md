
# API and Structured Data Design

## Purpose and scope

The React frontend communicates with the Express backend
through JSON REST endpoints.

The chatbot uses a rule-based conversation engine supported
by curated historical knowledge, general conversation
patterns, personality rules and contextual branching.

No external language model or database is required.

## Implemented API endpoints

| Method | Endpoint | Successful response |
|---|---|---|
| POST | `/api/session` | 201: Session identifier |
| POST | `/api/message` | 200: Conversational response |
| DELETE | `/api/session/:sessionId` | 200: Deletion confirmation |
| GET | `/api/topics` | 200: Initial suggestions |
| GET | `/api/health` | 200: Operational status |

## Session creation

POST /api/session

Response:

```json
{
    "success": true,
    "sessionId": "generated-uuid"
}
```

Each session receives an independent server-generated UUID.

## Message processing

POST /api/message

Request:

```json
{
    "sessionId": "generated-uuid",
    "message": "Tell me about your presidency."
}
```

Illustrative response:

```json
{
    "success": true,
    "sessionId": "generated-uuid",
    "response": {
        "id": "response-uuid",
        "message": "Generated conversational response",
        "topic": "presidency",
        "intent": "historical_question",
        "sources": [
            {
                "id": "SRC-001",
                "title": "Historical source title",
                "publisher": "Source publisher",
                "url": "https://example.com"
            }
        ],
        "suggestions": [
            {
                "id": "suggestion-001",
                "label": "Explore achievements",
                "message": "What were your achievements?",
                "intent": "achievements"
            }
        ]
    }
}
```

Identifiers and historical source details in this example
are illustrative.

Historical source references are resolved into structured
source objects before being returned to the frontend.

General conversation may contain an empty sources array
and a null historical topic.

Historical relevance determines the response pathway,
not whether a valid message receives a response.

## Session deletion

DELETE /api/session/:sessionId

Response:

```json
{
    "success": true,
    "message": "Conversation session deleted."
}
```

Deleting an unknown session returns HTTP 404.

## Initial conversation suggestions

GET /api/topics

Returns a success indicator and a suggestions array
retrieved from conversationFlows.json.

Each suggestion contains an identifier, display label,
submitted message and associated intent.

## Backend health

GET /api/health

Response:

```json
{
    "status": "ok"
}
```

## Request lifecycle

```mermaid
sequenceDiagram
    participant R as React
    participant S as API Service
    participant A as Express API
    participant E as Conversation Engine
    participant D as JSON Data

    R->>S: Submit message
    S->>A: POST /api/message
    A->>A: Validate message and session
    A->>E: Generate session-aware response
    E->>D: Retrieve relevant knowledge
    D-->>E: Historical facts and patterns
    E->>E: Construct response and update context
    E-->>A: Message, sources and suggestions
    A-->>S: Structured JSON response
    S-->>R: Validated response
    R->>R: Update conversation interface
```

## Runtime data

Research resources remain separate from runtime data.

| File | Responsibility |
|---|---|
| knowledge.json | Historical facts and source references |
| sources.json | Historical source information |
| intents.json | Intent classification rules |
| topics.json | Topic recognition and matching |
| personality.json | Personality traits and tone configuration |
| generalConversation.json | Everyday conversational patterns |
| responseTemplates.json | Response construction templates |
| conversationFlows.json | Initial suggestions and contextual branches |

Knowledge records reference sources through unique identifiers.

Personality rules and response templates shape historical
and general conversational responses.

Historical information must remain traceable to reviewed
research. Personal experiences, political opinions and authentic
quotations must not be invented. Approved everyday preferences are fictional simulation dialogue.

## Session state

Conversation sessions are stored temporarily in server memory.

The context manager maintains:

- Session identifier
- Current and previous historical topics
- Last recognised intent
- Previously retrieved historical record identifiers
- Last response opening
- Recent conversation history
- Message count
- Creation timestamp
- Last activity timestamp
- Active historical/general mode, general topic, last general pattern and response

Each session retains a maximum of ten recent exchanges.

The React frontend maintains the visible conversation history.

Restarting a conversation clears the visible history,
attempts to delete the previous backend session and
creates a new session.

Restarting the backend removes existing in-memory sessions.

No permanent conversation history is stored.

A 30-minute inactivity timeout remains proposed and is
explicitly deferred until the end of the project tasks.

## Validation and error handling

| Condition | HTTP status | Error code |
|---|---|---|
| Empty, missing or non-string message | 400 | INVALID_MESSAGE |
| Message exceeds 2000 characters | 400 | MESSAGE_TOO_LONG |
| Missing or invalid session identifier | 400 | INVALID_SESSION |
| Unknown or deleted session | 404 | SESSION_NOT_FOUND |
| Malformed JSON | 400 | INVALID_JSON |
| Oversized request body | 413 | REQUEST_TOO_LARGE |
| Unsupported media | 415 | UNSUPPORTED_MEDIA |
| Unknown endpoint | 404 | NOT_FOUND |
| Session capacity reached | 503 | SESSION_CAPACITY |
| Unexpected server error | 500 | INTERNAL_SERVER_ERROR |

Error response example:

```json
{
    "success": false,
    "error": {
        "code": "INVALID_MESSAGE",
        "message": "Enter a valid message."
    }
}
```

Unrecognised topics and low historical relevance do not
cause valid requests to be rejected.

## Frontend API integration

The chatApi.js service centralises HTTP communication,
response validation and structured error handling.

The useChat.js hook manages conversation initialisation,
session identifiers, message submission, loading states,
retry behaviour and conversation restart.

During development, Vite proxies requests beginning with
/api to the Express backend on port 3001.

Production hosting requires equivalent API routing.

## Network recovery

Failed requests preserve the visible conversation.

Retry resubmits the failed message without creating a
duplicate visible user message.

When a backend session is lost, a replacement session
can be created. The user is informed that earlier
conversation context may no longer be available.

Pending message requests can be cancelled during restart.

Outdated responses are prevented from appearing in a
new conversation through request identifier checks.

## Implemented limits and safeguards

- Maximum message length: 2000 characters.
- Maximum JSON request body: 32 KB.
- Maximum stored exchanges per session: 10.
- Maximum suggestions per response: 3.
- Maximum active sessions: 1,000.
- Browser CORS allowlist configured through `CORS_ORIGINS` (default localhost and 127.0.0.1 on port 5173).
- `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, disabled Express powered-by header.
- Client request timeout: 15 seconds, including response parsing.
- Server-generated UUID session identifiers.
- Structured request validation.
- Generic public responses for unexpected server errors.
- Safe text rendering and citation URL validation.

## Remaining considerations

- Automatic session expiry and cleanup.
- Broader API security protections.
- Production deployment configuration.
- Server-side request timeouts (client timeout is implemented).
- Server-side duplicate request prevention.
- Further historical source verification and conversational coverage.

These considerations remain subject to later project review.

## Design rationale

Separating the API, conversation engine, session management,
structured data and frontend interface improves maintainability
and supports independent testing.

The consistent API response structure allows historical
discussion and everyday conversation to use the same
communication pathway.

The conversation engine can be refined without requiring
changes to the frontend communication architecture.
CORS does not authenticate callers. Session capacity is not rate limiting. Retry can duplicate backend processing if a response is lost. Abandoned sessions may accumulate until deletion or server restart.
