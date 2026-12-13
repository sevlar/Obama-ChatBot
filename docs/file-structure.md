# Proposed project file structure

This target structure extends the supplied application. Files will be introduced incrementally when their functionality is implemented; existing supporting configuration and lockfiles are retained.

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
│   ├── engine/
│   │   ├── conversationEngine.js
│   │   ├── inputProcessor.js
│   │   ├── intentClassifier.js
│   │   ├── topicMatcher.js
│   │   ├── contextManager.js
│   │   ├── knowledgeRetriever.js
│   │   ├── personalityEngine.js
│   │   ├── responseBuilder.js
│   │   └── fallbackHandler.js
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
│   │   └── chatApi.test.js
│   ├── server.js
│   └── package.json
├── research/ (existing seven research files)
├── docs/
│   ├── architecture.md
│   ├── file-structure.md
│   ├── conversation-design.md
│   ├── interface-design.md
│   ├── api-design.md
│   └── testing-strategy.md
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
| server.js | Express setup and route registration. |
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

Unit tests will cover engine behaviour, intent classification and context management. API integration tests will verify request validation and response handling. Additional tests will be introduced as needed. Module boundaries may be consolidated if implementation demonstrates unnecessary complexity.

The docs directory records project design; university assessment documents and the separate development log remain outside the repository. No empty application modules are required for this design milestone.
