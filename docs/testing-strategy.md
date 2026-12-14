# Testing and Security Strategy

## 1. Purpose and status

This document defines the planned verification strategy for the Barack Obama interactive conversational experience. Tests were performed incrementally. The table below retains the original test plan; individual execution evidence has not been supplied for every case. Reported aggregate results are recorded separately.

## 2. Testing approach

| Type | Purpose | Proposed tool |
|---|---|---|
| Unit | Verify individual engine functions | Node.js test runner |
| Integration | Verify component communication | Node.js test runner and fetch |
| API | Verify contracts and errors | Node.js test runner and fetch |
| System | Verify complete conversations | Browser |
| Usability | Assess conversational experience | Manual review |
| Responsive | Verify desktop, tablet and mobile layouts | Browser DevTools |
| Accessibility | Verify keyboard access, labels and contrast | Lighthouse and manual checks |
| Regression | Detect unintended changes | Automated tests |

## 3. Planned test cases

| ID | Input or action | Expected result | Status |
|---|---|---|---|
| TC-001 | Hello | Obama-style greeting | Individual evidence not recorded here |
| TC-002 | Tell me about your presidency | Detailed, supported historical response | Individual evidence not recorded here |
| TC-003 | What is Obamacare? | Relevant historical information and citations | Individual evidence not recorded here |
| TC-004 | After TC-003, ask why did you introduce it? | Correct contextual follow-up | Individual evidence not recorded here |
| TC-005 | Do you like pizza? | Natural reply, including approved fictional preferences | Individual evidence not recorded here |
| TC-006 | Unrecognised subject | Meaningful conversational response without score-based rejection | Individual evidence not recorded here |
| TC-007 | I'm struggling with university | Supportive personality-driven response | Individual evidence not recorded here |
| TC-008 | Change from healthcare to early life | Active topic updates correctly | Individual evidence not recorded here |
| TC-009 | Repeat a question | Appropriate variation without changing verified facts | Individual evidence not recorded here |
| TC-010 | Select a suggested question | Relevant conversational progression | Individual evidence not recorded here |
| TC-011 | Restart conversation | Visible history and backend context cleared | Individual evidence not recorded here |
| TC-012 | Request undocumented personal information | Natural acknowledgement without fabrication | Individual evidence not recorded here |
| TC-013 | Submit empty or whitespace-only message | UI prevents submission; API rejects direct invalid request | Individual evidence not recorded here |
| TC-014 | Submit message exceeding 2,000 characters | Controlled validation error | Individual evidence not recorded here |
| TC-015 | Disconnect backend | Error message and retry option | Individual evidence not recorded here |
| TC-016 | Open historical citation | Correct supporting reference | Individual evidence not recorded here |
| TC-017 | Use mobile viewport | Responsive interface without horizontal overflow | Individual evidence not recorded here |
| TC-018 | Navigate using keyboard | Accessible controls and visible focus | Individual evidence not recorded here |
| TC-019 | Process normal message locally | Response within one second under recorded test conditions | Individual evidence not recorded here |
| TC-020 | Open two independent sessions | No conversation context shared between sessions | Individual evidence not recorded here |

## 4. Conversational quality

Assess historical accuracy, personality consistency, context awareness, relevance, natural conversation, general conversation coverage and historical depth on a five-point scale. A score of 1 indicates a substantial failure, 3 indicates adequate behaviour with limitations, and 5 indicates consistent fulfilment of the criterion across the sampled conversations. Record examples and reasons for each assessment. These ratings assess chatbot output quality, not the historical figure.

Low topic scores must not prevent valid messages receiving a reply. General replies should remain relevant where supported by curated patterns and must not fabricate facts. Historical depth should reflect the question and available verified records. Simulated dialogue must not be presented as authentic quotations.

## 5. Security strategy

| Risk | Planned mitigation | Verification |
|---|---|---|
| XSS | Render messages as text, avoid raw HTML | Submit script-like text and confirm it is inert |
| Malformed requests | Validate types, required fields and session identifiers | Send invalid JSON and invalid fields |
| Large requests | Limit request body and message length | Submit oversized payloads |
| API abuse | Session capacity limit (not rate limiting) | Verify HTTP 503 at 1,000 sessions |
| Cross-origin access | Restrict CORS to intended frontend origins | Check allowed and disallowed origins; CORS is not authentication |
| Session interference | Unpredictable session identifiers and isolated state | Test independent sessions and invalid identifiers |
| Server crashes | Centralised error handling | Trigger controlled failure and verify subsequent requests work |
| Information exposure | Generic client errors; avoid logging sensitive message contents | Inspect errors and logs |
| Vulnerable dependencies | npm audit and review of findings | Record audit output and remediation decisions |
| Misleading historical claims | Curated records and citations | Compare sample claims against sources |
| Malicious citation links | Validate source URLs and allow only approved HTTP(S) references | Test invalid schemes and unknown sources |

No accounts, database, permanent chat history or external generative AI are used. Security measures reduce risk but do not establish that the application is secure until verified.

## 6. Development cycle

```mermaid
flowchart TD
    A[Select requirement] --> B[Implement functionality]
    B --> C[Execute relevant tests]
    C --> D{Expected results met?}
    D -->|No| E[Investigate and fix]
    E --> C
    D -->|Yes| F[Record evidence]
    F --> G[Commit and push]
```

## 7. Evidence collection

Collect actual screenshots, automated test output, API examples, failed tests and fixes, responsive screenshots, accessibility results, dependency audit output and genuine GitHub collaboration records. For each execution record test ID, date, commit, environment, input, expected result, actual result, pass/fail and evidence location. Do not retrospectively invent evidence.

## 8. Test structure (selected modules)

```text
server/tests/
  inputProcessor.test.js
  intentClassifier.test.js
  topicMatcher.test.js
  contextManager.test.js
  knowledgeRetriever.test.js
  personalityEngine.test.js
  conversationEngine.test.js
  api.test.js
  fallbackHandler.test.js
  suggestionEngine.test.js
```

Create tests alongside corresponding functionality rather than empty placeholders. Test file names and tooling may be refined during implementation. Accessibility and conversational quality require manual checks in addition to automated testing.
## 9. Stage 8 reported results

| Check | Evidence/status |
|---|---|
| Before preference update | 648 tests expected; developer confirmed successful checks |
| Preference update | Actual supplied output: 660 tests, 659 pass, 1 fail; 1408.3478 ms |
| Regression correction | Gaming expectation changed from G010 to G040; developer confirmed rerun, full output not supplied |
| Frontend build, lint, manual evaluation | Developer reported successful checks; individual outputs not supplied |
| Dependency audit, accessibility metrics, independent source review | Not verified here |

Run `npm --prefix server test`, `npm --prefix client run build`, `npm --prefix client run lint` and `git diff --check` before merge. Run dependency audits separately and retain actual outputs. Test harmless preference questions (Snickers, Minecraft, colour) and confirm identity disclosure, factual fallback and historical citations remain intact. The client timeout is 15 seconds; session expiry and server-side duplicate prevention remain outstanding. No production security assurance is claimed.
