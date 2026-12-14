# System architecture

## Purpose and scope

The application is an educational simulation of Barack Obama's public communication style. It extends the supplied React and Express chatbot with free-text input, contextual follow-ups, historical citations, suggested topics and a responsive interface. The core uses structured data and application logic, without an external LLM. Accounts, persistent history, feedback, exports and voice are outside scope.

## Implemented architecture

```mermaid
flowchart TD
    U[User] <--> C[React interface and session state]
    C <-->|HTTP JSON| A[Express routes and validation]
    A <--> E[Conversation engine]
    E <--> S[Temporary session context]
    E <--> D[Runtime JSON data]
    R[Research package] -. Manual extraction and adaptation .-> D
```

The presentation layer renders messages, citations and suggested topics. Express validates requests and delegates conversational processing. The data layer contains curated historical facts, source references, intent definitions, response templates, conversation flows and operational personality rules. Research documents remain separate from runtime data.

## Request lifecycle

```mermaid
flowchart TD
    A[Receive message] --> B[Validate input]
    B --> C[Normalise and tokenise]
    C --> D[Classify intent and resolve topic using context]
    D --> E{Supported and sufficiently clear?}
    E -->|Yes| F[Retrieve facts and sources]
    F --> G[Select personality rules and response template]
    G --> H[Build response]
    E -->|No| I[General patterns, simulated preferences or fallback]
    H --> J[Update session context]
    I --> J
    J --> K[Return response and suggested topics]
```

Explicit new topics take precedence over inherited context. Ambiguous or unsupported questions receive clarification or a bounded fallback rather than invented historical claims. Stylistic templates must preserve the meaning of retrieved facts; simulated responses are not authentic quotations.

## State management

React maintains visible messages, loading state and a session identifier. Express maintains isolated in-memory sessions with historical and general topic state, last intent, record IDs, last opening, general pattern and response, active mode, recent exchanges and timestamps. Restart clears visible history and attempts backend deletion. Server restart removes sessions. The limit is 1,000 sessions and ten recent exchanges per session. Automatic inactivity expiry is not yet implemented.

## Design rationale

| Decision | Rationale |
|---|---|
| Retain React and Express | Extend the working baseline and preserve a clear client/server boundary. |
| REST-style JSON API | Separate presentation from conversational processing. |
| Modular JavaScript engine | Support independent testing and maintainability. |
| Weighted intent and topic matching | Provide explainable free-text recognition without external AI. |
| Curated JSON data | Keep knowledge and rules readable and version-controlled. |
| Temporary server-side sessions | Enable follow-ups without accounts or permanent storage. |
| Separate factual and stylistic processing | Preserve historical accuracy while adapting public rhetorical patterns. |
| Separate research from runtime | Maintain provenance without loading entire research documents into the engine. |

## Limitations and verification

Free-text recognition is bounded by supported topics and patterns. Public speeches do not establish private personality. Historical claims must link to curated sources. Automated tests cover engine behaviour, context isolation, fallback and API integration. The developer confirmed 660 passing tests after correcting a changed gaming preference expectation. This does not independently verify every historical claim or establish production security.

AI assistance supported design drafting; the design is based on the agreed project scope. AI assistance also contributed implementation and tests; the team remains responsible for reviewing and understanding the code.
## Stage 8 refinements

Historical records include first-person adaptations; the response builder retains source IDs and selects depth according to intent, relevance and requested detail. The preference engine recognises complete approved everyday subjects from JSON and uses fictional dialogue without inventing historical facts or political positions. Suggestions distinguish historical and everyday context. The API restricts browser CORS origins, limits payloads and sessions, returns generic errors and sets no-store and nosniff headers. The client uses a 15-second request timeout and retry handling. CORS is not authentication; abandoned sessions and duplicate server processing on retry remain limitations.
