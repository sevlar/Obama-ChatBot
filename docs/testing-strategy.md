# Testing and Security Strategy

## 1. Purpose and status

This document defines the planned verification strategy for the Barack Obama interactive conversational experience. Tests will be performed incrementally as functionality is implemented. All cases below are planned and have not yet been executed. No test result or security assurance is claimed.

## 2. Testing approach

| Type | Purpose | Proposed tool |
|---|---|---|
| Unit | Verify individual engine functions | Node.js test runner |
| Integration | Verify component communication | Supertest |
| API | Verify contracts and errors | Supertest or Postman |
| System | Verify complete conversations | Browser |
| Usability | Assess conversational experience | Manual review |
| Responsive | Verify desktop, tablet and mobile layouts | Browser DevTools |
| Accessibility | Verify keyboard access, labels and contrast | Lighthouse and manual checks |
| Regression | Detect unintended changes | Automated tests |

## 3. Planned test cases

| ID | Input or action | Expected result | Status |
|---|---|---|---|
| TC-001 | Hello | Obama-style greeting | Not executed |
| TC-002 | Tell me about your presidency | Detailed, supported historical response | Not executed |
| TC-003 | What is Obamacare? | Relevant historical information and citations | Not executed |
| TC-004 | After TC-003, ask why did you introduce it? | Correct contextual follow-up | Not executed |
| TC-005 | Do you like pizza? | Natural reply without invented personal preferences | Not executed |
| TC-006 | Unrecognised subject | Meaningful conversational response without score-based rejection | Not executed |
| TC-007 | I'm struggling with university | Supportive personality-driven response | Not executed |
| TC-008 | Change from healthcare to early life | Active topic updates correctly | Not executed |
| TC-009 | Repeat a question | Appropriate variation without changing verified facts | Not executed |
| TC-010 | Select a suggested question | Relevant conversational progression | Not executed |
| TC-011 | Restart conversation | Visible history and backend context cleared | Not executed |
| TC-012 | Request undocumented personal information | Natural acknowledgement without fabrication | Not executed |
| TC-013 | Submit empty or whitespace-only message | UI prevents submission; API rejects direct invalid request | Not executed |
| TC-014 | Submit message exceeding 2,000 characters | Controlled validation error | Not executed |
| TC-015 | Disconnect backend | Error message and retry option | Not executed |
| TC-016 | Open historical citation | Correct supporting reference | Not executed |
| TC-017 | Use mobile viewport | Responsive interface without horizontal overflow | Not executed |
| TC-018 | Navigate using keyboard | Accessible controls and visible focus | Not executed |
| TC-019 | Process normal message locally | Response within one second under recorded test conditions | Not executed |
| TC-020 | Open two independent sessions | No conversation context shared between sessions | Not executed |

## 4. Conversational quality

Assess historical accuracy, personality consistency, context awareness, relevance, natural conversation, general conversation coverage and historical depth on a five-point scale. A score of 1 indicates a substantial failure, 3 indicates adequate behaviour with limitations, and 5 indicates consistent fulfilment of the criterion across the sampled conversations. Record examples and reasons for each assessment. These ratings assess chatbot output quality, not the historical figure.

Low topic scores must not prevent valid messages receiving a reply. General replies should remain relevant where supported by curated patterns and must not fabricate facts. Historical depth should reflect the question and available verified records. Simulated dialogue must not be presented as authentic quotations.

## 5. Security strategy

| Risk | Planned mitigation | Verification |
|---|---|---|
| XSS | Render messages as text, avoid raw HTML | Submit script-like text and confirm it is inert |
| Malformed requests | Validate types, required fields and session identifiers | Send invalid JSON and invalid fields |
| Large requests | Limit request body and message length | Submit oversized payloads |
| API abuse | Basic rate limiting | Verify controlled response after configured limit |
| Cross-origin access | Restrict CORS to intended frontend origins | Check allowed and disallowed origins; CORS is not authentication |
| Session interference | Unpredictable session identifiers and isolated state | Test independent sessions and invalid identifiers |
| Server crashes | Centralised error handling | Trigger controlled failure and verify subsequent requests work |
| Information exposure | Generic client errors; avoid logging sensitive message contents | Inspect errors and logs |
| Vulnerable dependencies | npm audit and review of findings | Record audit output and remediation decisions |
| Misleading historical claims | Curated records and citations | Compare sample claims against sources |
| Malicious citation links | Validate source URLs and allow only approved HTTP(S) references | Test invalid schemes and unknown sources |

No accounts, database, permanent chat history or external generative AI are planned. Security measures reduce risk but do not establish that the application is secure until verified.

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

## 8. Proposed test structure

```text
server/tests/
  inputProcessor.test.js
  intentClassifier.test.js
  topicMatcher.test.js
  contextManager.test.js
  knowledgeRetriever.test.js
  personalityEngine.test.js
  conversationEngine.test.js
  chatApi.test.js
```

Create tests alongside corresponding functionality rather than empty placeholders. Test file names and tooling may be refined during implementation. Accessibility and conversational quality require manual checks in addition to automated testing.
