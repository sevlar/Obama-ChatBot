# Obama ChatBot

An educational historical conversational experience exploring Barack Obama's documented life, presidency, speeches and communication style. This project extends a university-supplied React and Express chatbot for Software Engineering coursework.

The application is an educational simulation, not Barack Obama himself. Constructed responses are not authentic quotations unless explicitly identified and sourced.

## Development status

Stages 1–8 implementation and refinement are complete; documentation and merge are pending. Final review and submission remain Stage 9. The developer confirmed the corrected 660-test run after an initial 659/660 result.

## Implemented functionality

- Free-text conversation using rule-based processing and structured local data.
- Personality-driven general conversation regardless of historical matching score.
- Detailed, sourced historical responses when relevant knowledge is available.
- Temporary conversational context, follow-ups, topic switching and response variation.
- Suggested topics, historical citations and restart functionality.
- Modern dark, centred responsive chat interface with Obama portraits, with portrait attribution retained in the project.

The core conversational functionality does not use an external LLM. Accounts, permanent chat history, voice and optional external AI extensions are outside the agreed scope.

## Architecture

The React client handles presentation and interaction. The Express server handles requests, validation, conversational processing and temporary context. Structured JSON resources separate historical knowledge, general conversation, personality rules, response templates, topics, intents, conversation flows and sources from application logic.

## Repository structure

```text
Obama-ChatBot/
├── client/       # React frontend
├── server/       # Express backend
├── research/     # Historical and linguistic research
├── docs/         # Design and development documentation
├── .gitignore
└── README.md
```

See [architecture](docs/architecture.md), [file structure](docs/file-structure.md), [conversation design](docs/conversation-design.md), [interface design](docs/interface-design.md), [API design](docs/api-design.md), [testing strategy](docs/testing-strategy.md) and [development roadmap](docs/development-roadmap.md).

## Running the application

Prerequisites: Git, Node.js and npm. The baseline was checked with Node.js 26.15.0 and npm 11.21.3 on Windows.

Clone the repository and open its directory:

```sh
git clone https://github.com/sevlar/Obama-ChatBot.git
cd Obama-ChatBot
```

In one terminal, install backend dependencies and start the server:

```sh
cd server
npm ci
node server.js
```

In a second terminal opened at the repository root, install frontend dependencies and start the development server:

```sh
cd client
npm ci
npm run dev
```

Open the local URL printed by the frontend development server. Keep both terminals running. On Windows, `npm.cmd` can be used if PowerShell blocks the npm script.

The development frontend proxies `/api` to port 3001. Production routing requires separate configuration.

## Research and AI acknowledgement

The research package includes historical and biographical research, 22 presidential speech records, three full-length transcripts, speech-style analysis and 36 proposed communication rules. Research and supporting documents were developed with AI assistance and manually reviewed before integration. See [research documentation](research/README.md) and [references](research/references.md).

AI assistance has also supported project planning and design documentation. AI assistance also supported code generation, refinement, tests and documentation.

## Testing and development

Testing and security measures are described in [testing-strategy.md](docs/testing-strategy.md). Development will use descriptive commits, feature branches and pull requests where appropriate.
## Verification commands

From the repository root:

```sh
npm --prefix server test
npm --prefix client run build
npm --prefix client run lint
git diff --check
```

## Limitations

Historical replies use sourced first-person adaptations, not authentic quotations. Supported everyday preferences are fictional character dialogue, not verified Obama opinions. The engine is bounded by its curated data and matching rules. Sessions are temporary (maximum 1,000 sessions and ten recent exchanges per session); automatic 30-minute inactivity expiry is deferred to final review. No permanent history is stored. Dependency audit and independent historical source verification are not claimed.
