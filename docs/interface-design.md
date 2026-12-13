# Interface and user experience design

Status: approved design, 13 December 2026. Implementation and testing are pending.

## Objectives

Provide a responsive, accessible, centred chat experience for an educational simulation of Barack Obama's public communication style. Support everyday conversation as well as detailed, sourced historical discussion. Clearly distinguish simulated responses from authentic quotations.

## Visual identity

| Element | Design |
| --- | --- |
| Background | #111827 |
| Assistant message surface | #1F2937 |
| User message surface | #29466C |
| Accent | #6095DC |
| Primary text | #E5E7EB |
| Layout | Centred chat, no sidebar |
| Portrait | Header and assistant messages |

Use a readable sans-serif typeface, consistent spacing and visible keyboard focus. Portrait licensing and attribution must be verified before inclusion. The user message colour is a proposed supporting colour.

## Desktop wireframe

```text
+----------------------------------------------------------+
|             [Portrait] Barack Obama          [Restart]   |
|                Educational simulation                    |
|                                                          |
|          +------------------------------------+          |
|          | [BO] Welcome message               |          |
|          | [Early life] [Speeches] [Leadership]|          |
|          |                  User message      |          |
|          | [BO] Assistant response            |          |
|          |      [Expand historical sources]   |          |
|          | [Follow-up A] [Follow-up B]         |          |
|          |                                    |          |
|          | [Type your message...]      [Send] |          |
|          +------------------------------------+          |
+----------------------------------------------------------+
```

## Mobile wireframe

```text
+------------------------------+
| [BO] Barack Obama  [Restart] |
| Educational simulation       |
|                              |
| [BO] Welcome message         |
| [Early life] [Speeches]       |
|                 User message |
| [BO] Assistant response      |
|      [Expand sources]        |
| [Follow-up A]                |
| [Follow-up B]                |
|                              |
| [Type message...]     [Send] |
+------------------------------+
```

The conversation is centred with a proposed maximum width of 800px on desktop and fluid width on smaller screens. Suggestions wrap naturally. Long messages and URLs must wrap without horizontal scrolling. Keep the composer accessible when the mobile keyboard opens.

## User journey

```mermaid
flowchart TD
    A[Open application] --> B[Read welcome and simulation disclosure]
    B --> C{Choose interaction}
    C --> D[Type free-text message]
    C --> E[Select suggested topic]
    D --> F[Submit message]
    E --> F
    F --> G[Display pending state]
    G --> H{Request successful?}
    H -->|Yes| I[Display response and relevant follow-ups]
    H -->|No| J[Show error and retry option]
    J --> F
    I --> K[Inspect sources if available]
    K --> C
    I --> C
    I --> L[Restart conversation]
    L --> B
```

## Components

| Component | Responsibility |
| --- | --- |
| App.jsx | Centred layout and integration |
| ChatHeader.jsx | Identity, portrait, disclosure and restart |
| ChatWindow.jsx | Scrollable conversation and message announcements |
| ChatMessage.jsx | Distinguish user and assistant messages; assistant portrait |
| MessageInput.jsx | Labelled text input, submit and validation |
| SuggestedTopics.jsx | Initial topics and contextual follow-ups inline |
| SourceCitation.jsx | Expandable source references for historical claims |
| TypingIndicator.jsx | Pending request indicator |
| useChat.js | Temporary message state, loading, retry and restart coordination |
| chatApi.js | Backend communication |

## Interaction states

- Initial: welcome, disclosure and suggested topics.
- Active: free-text and suggestions use the same conversational pipeline.
- Pending: show progress; prevent accidental duplicate submissions.
- Success: show response, relevant citations and follow-ups. Do not force scrolling when the user is reading older messages.
- Failure: preserve conversation and offer retry without duplicating the user message.
- Restart: confirm before clearing a non-empty conversation; reset both client history and backend context. Ignore stale responses from the previous session.
- General conversation: respond naturally even when no historical topic matches; do not display irrelevant citations.

## Accessibility and responsive targets

Aim for WCAG 2.2 AA principles: keyboard-operable controls, visible focus, accessible labels, meaningful link text, 4.5:1 contrast for normal text, 3:1 for large text and relevant control boundaries, and polite announcements for new responses. Use decorative portrait alt text appropriately when identity is already labelled. Verify reflow at 320 CSS pixels, keyboard navigation, contrast and mobile behaviour during testing. These are targets, not verified results.

## Requirements traceability

| Requirement | Interface provision |
| --- | --- |
| FR-01 | Free-text input |
| FR-05 | Continuous conversation |
| FR-06 | Contextual choices |
| FR-07 | Natural clarification and recovery |
| FR-08 | Restart |
| FR-09 | Temporary message history |
| FR-10 | Persistent simulation disclosure |
| FR-11 | Inline suggestions |
| FR-12 | Expandable historical citations |
| NFR-02 | Responsive layout |
| NFR-03 | Accessibility targets |

## Rationale and limitations

The centred layout removes navigation clutter and prioritises conversation. Dark surfaces and a restrained blue accent establish a consistent identity. Inline suggestions preserve meaningful choices without a sidebar. Portraits reinforce character recognition but do not imply endorsement or authenticity. Citations support historical exploration while keeping everyday conversation uncluttered. No login, persistent history, export, feedback, voice or external AI is planned. Exact spacing, breakpoints and interaction details may be refined through implementation and testing.

Design developed with AI assistance and visual direction selected by me.
