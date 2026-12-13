# System architecture

## Purpose and scope

The application is an educational simulation of Barack Obama's public communication style. It extends the supplied React and Express chatbot with free-text input, contextual follow-ups, historical citations, suggested topics and a responsive interface. The core uses structured data and application logic, without an external LLM. Accounts, persistent history, feedback, exports and voice are outside scope.

## Proposed architecture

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
    E -->|No| I[Clarify or provide fallback]
    H --> J[Update session context]
    I --> J
    J --> K[Return response and suggested topics]
```

Explicit new topics take precedence over inherited context. Ambiguous or unsupported questions receive clarification or a bounded fallback rather than invented historical claims. Stylistic templates must preserve the meaning of retrieved facts; simulated responses are not authentic quotations.

## State management

React maintains visible messages, loading state and a session identifier. Express maintains temporary per-session context: active topic, previous intent and subtopic, conversation stage, recent response IDs and last activity. Restart clears the visible history and server-side context. Inactive sessions expire; server restarts lose temporary context. Session limits and expiry settings will be defined during API and security design.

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

Free-text recognition is bounded by supported topics and patterns. Public speeches do not establish private personality. Historical claims must link to curated sources. Planned tests will cover intent matching, context isolation, fallback behaviour, source traceability and client/server integration. These are design intentions, not implemented or verified features.

AI assistance supported design drafting; the design is based on the agreed project scope. Core conversational functionality is to be implemented by the project team.
