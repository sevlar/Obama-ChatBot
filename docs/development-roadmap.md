# Development roadmap

## Status and deadline

Planning baseline: 13 December 2026. Submission deadline: 15 December 2026, midday. The schedule below is the original planning baseline; the status update records progress separately. Prioritise a working end-to-end experience and reserve time for submission evidence.

## Implementation milestones

| Order | Work | Proposed branch | Acceptance evidence |
|---|---|---|---|
| 1 | Modular Express backend, routes and validation | feature/backend-foundation | Existing client/server communication remains working |
| 2 | Historical and general conversation JSON resources | feature/knowledge-data | Valid JSON, consistent IDs and traceable historical sources |
| 3 | Input processing, intent classification, topic matching and retrieval | feature/conversation-engine | Relevant unit tests and example queries |
| 4 | Personality rules and response construction | feature/personality-engine | General and historical responses reviewed for relevance and style |
| 5 | Context, branching and suggestions | feature/conversation-context | Follow-up, topic switching and session isolation tests |
| 6 | Modern dark centred responsive interface | feature/chat-interface | Desktop and mobile screenshots, keyboard checks |
| 7 | API integration, citations, restart and recovery | feature/integration | End-to-end conversation and error recovery tests |
| 8 | Security, automated testing and refinement | feature/testing-security | Actual test results, dependency audit and documented fixes |
| 9 | Final documentation and submission | main or documentation branch | Source ZIP, report, video and individual evaluation prepared |

## Target schedule

- 13 December: backend foundation, runtime data and core conversational engine; begin report evidence collection.
- 14 December: personality, context, interface, integration and testing; prepare report and demonstration alongside implementation.
- 15 December morning: final regression checks, documentation, packaging and submission before midday.

This schedule is ambitious. If time is limited, prioritise core conversation, historical grounding, context, usable interface and reliable integration over optional refinements.

## GitHub workflow

Create a feature branch from an up-to-date main branch. Implement a coherent change, inspect the diff, run relevant tests and commit with a descriptive natural-language title. Push the branch and open a pull request. Record genuine review and collaboration where available; do not represent self-review as independent review. Merge only after appropriate checks and update the local main branch. Use issues to track meaningful tasks and defects. Never fabricate commits, reviews or test results.

## Proposed commit milestones

1. Establish modular Express backend architecture
2. Implement structured historical knowledge resources
3. Add general conversational knowledge and response patterns
4. Implement message processing and intent classification
5. Implement weighted topic matching and knowledge retrieval
6. Implement Obama personality and response construction
7. Add contextual memory and conversational branching
8. Implement modern dark conversational interface
9. Integrate frontend with conversational API
10. Add historical citations and contextual suggestions
11. Implement application security and error handling
12. Add automated tests for conversational functionality
13. Refine conversational accuracy and user experience
14. Finalise application documentation and submission

Commit boundaries may change to reflect actual work.

## Definition of done

- Relevant requirements satisfied and code understood by its contributor.
- Significant functions and modules documented with JSDoc.
- Relevant tests executed and actual results recorded.
- Error handling and historical source accuracy reviewed.
- Evidence collected and changes committed, pushed and reviewed appropriately.
- Main branch remains working after integration.

## Design constraints

Use React, Express and structured local data; no external LLM for core conversation. Every valid conversational message receives a response, regardless of historical relevance. Historical depth depends on the question and available verified knowledge. General conversation may express approved fictional everyday preferences, but must not invent historical facts, personal experiences or political positions. Keep research separate from runtime data. No accounts or permanent conversation history. Optional extensions are outside the agreed scope.

## Submission evidence

Retain genuine test outputs, screenshots, API examples, GitHub history, design rationale and AI-use acknowledgement. Prepare the complete source ZIP, group report PDF (maximum 12 pages excluding references), demonstration MP4 (maximum six minutes), and individual peer evaluation PDF. Keep university-supplied assessment documents outside the repository. Verify submission requirements against the original brief before submitting.
## Stage 8 status update — 14 December 2026

Stages 1–7: implementation reported complete. Stage 8: conversational refinement, security safeguards and testing completed; documentation and Git merge pending. Actual branch: `feature/conversation-refinement`. The initial preference regression run reported 659 passes and one failure; the gaming pattern expectation was updated from G010 to G040 and the developer confirmed the rerun. Expected final total: 660 passes. Manual checks and frontend checks were reported successful; individual evidence is not independently inspected here.

Stage 9 remains pending: final review, revisit the deferred 30-minute session inactivity timeout, verify dependency audit and submission requirements, collect genuine evidence and prepare submission artifacts.
