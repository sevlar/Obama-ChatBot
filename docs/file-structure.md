# Project file structure

This implementation-oriented structure lists key modules after Stage 8; it is not an exhaustive filesystem inventory. Supporting configuration and lockfiles are retained.

```text
Obama-ChatBot/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ChatHeader.jsx
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── ChatMessage.jsx
│   │   │   ├── MessageInput.jsx
│   │   │   ├── SuggestedTopics.jsx
│   │   │   ├── SourceCitation.jsx
│   │   │   └── TypingIndicator.jsx
│   │   ├── hooks/useChat.js
│   │   ├── services/chatApi.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── server/
│   ├── routes/chatRoutes.js
│   ├── controllers/chatController.js
│   ├── controllers/sessionController.js
│   ├── app.js
│   ├── engine/
│   │   ├── conversationEngine.js
│   │   ├── inputProcessor.js
│   │   ├── intentClassifier.js
│   │   ├── topicMatcher.js
│   │   ├── contextManager.js
│   │   ├── knowledgeRetriever.js
│   │   ├── personalityEngine.js
│   │   ├── responseBuilder.js
│   │   ├── fallbackHandler.js
│   │   ├── preferenceEngine.js
│   │   └── suggestionEngine.js
│   ├── data/
│   │   ├── generalConversation.json
│   │   ├── knowledge.json
│   │   ├── intents.json
│   │   ├── topics.json
│   │   ├── personality.json
│   │   ├── responseTemplates.json
│   │   ├── conversationFlows.json
│   │   └── sources.json
│   ├── middleware/
│   │   ├── validateMessage.js
│   │   └── errorHandler.js
│   ├── tests/
│   │   ├── conversationEngine.test.js
│   │   ├── intentClassifier.test.js
│   │   ├── contextManager.test.js
│   │   ├── api.test.js
│   │   ├── fallbackHandler.test.js
│   │   ├── suggestionEngine.test.js
│   │   └── other engine tests
│   ├── server.js
│   └── package.json
├── research/ (existing seven research files)
├── docs/
│   ├── architecture.md
│   ├── file-structure.md
│   ├── conversation-design.md
│   ├── interface-design.md
│   ├── api-design.md
│   ├── testing-strategy.md
│   └── development-roadmap.md
├── .gitignore
└── README.md
```

## Frontend responsibilities

| File | Purpose |
|---|---|
| App.jsx | Compose application layout. |
| ChatHeader.jsx | Identity, simulation disclosure and restart control. |
| ChatWindow.jsx | Conversation display and scrolling. |
| ChatMessage.jsx | Individual message rendering. |
| MessageInput.jsx | Text entry and submission. |
| SuggestedTopics.jsx | Selectable topics and follow-ups. |
| SourceCitation.jsx | Historical reference links. |
| TypingIndicator.jsx | Processing status. |
| useChat.js | Messages, session ID, loading and restart state. |
| chatApi.js | HTTP requests and response handling. |
| App.css / index.css | Component and global responsive styling. |
| main.jsx | React entry point. |

## Backend responsibilities

| File | Purpose |
|---|---|
| server.js | Start the HTTP listener. |
| app.js | Configure Express, middleware and routes. |
| sessionController.js | Create and delete sessions. |
| preferenceEngine.js | Recognise approved fictional everyday preferences. |
| suggestionEngine.js | Rank relevant follow-up suggestions. |
| chatRoutes.js | Conversational endpoints. |
| chatController.js | Request coordination and response formatting. |
| conversationEngine.js | Orchestrate processing modules. |
| inputProcessor.js | Normalise and tokenise input. |
| intentClassifier.js | Score and classify user intent. |
| topicMatcher.js | Resolve explicit or contextual topics. |
| contextManager.js | Manage isolated temporary sessions. |
| knowledgeRetriever.js | Retrieve curated facts and source IDs. |
| personalityEngine.js | Select applicable communication rules. |
| responseBuilder.js | Assemble factual and stylistic content. |
| fallbackHandler.js | Provide natural clarification and general conversational recovery without rejecting low-scoring messages. |
| validateMessage.js | Validate incoming data. |
| errorHandler.js | Return consistent safe errors. |

## Runtime data

| File | Purpose |
|---|---|
| generalConversation.json | Everyday conversational patterns and general response strategies. |
| knowledge.json | Curated historical facts and events. |
| intents.json | Intent patterns and weights. |
| topics.json | Topics, aliases and relationships. |
| personality.json | Operational adaptations of researched communication rules. |
| responseTemplates.json | Reusable response structures. |
| conversationFlows.json | Branching conditions and follow-up paths. |
| sources.json | Reference IDs, titles and URLs. |

## Dependencies and testing

```mermaid
flowchart TD
    UI[React components] --> H[useChat]
    H --> API[chatApi]
    API --> R[Express routes]
    R --> V[Validation]
    V --> C[Controller]
    C --> E[Conversation engine]
    E --> M[Processing modules]
    M --> D[Runtime data]
```

Node.js tests cover engine behaviour and API integration using HTTP fetch. The developer confirmed 660 passing tests after the final preference refinement.

The docs directory records project design; university assessment documents and the separate development log remain outside the repository. No empty application modules are required for this design milestone.

