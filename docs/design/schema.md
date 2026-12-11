# Dialogue Data Schema

Defines how the Wheeler-Nicholson conversation is stored (JSON) and what the server tracks for each session. This is the contract between the content (`server/src/data/`), the dialogue engine (`server/src/services/`) and the React frontend.

**Requirements covered:** 1.2–1.9, 2.1–2.4, 3.1–3.4, N5.2, N6.1

---

## 1. Overview

- The conversation is a **graph of nodes**. Each node is one thing Wheeler-Nicholson says, plus the choices the user can make in reply.
- Choices point to the **next node** and can change the **session state** (rapport, flags, topics).
- Nodes and choices can have **conditions**, so some lines only appear once the user has earned them.
- The **engine** on the server reads the JSON, applies the rules, and sends the frontend only what it needs to display.

### Button choice flow

1. The user clicks a choice.
2. React sends `POST /api/sessions/:id/choice`.
3. Express validates the request.
4. The engine checks that the choice is available on the current node.
5. The engine applies the choice's effects to the session state.
6. The engine loads the next node and checks its conditions.
7. Express returns `{ node, choices, state }`.
8. React displays the new line and choices.

### Typed question flow

```mermaid
flowchart TD
    A["User types a question"] --> B["POST /api/sessions/:id/message"]
    B --> C["Validate text"]
    C -->|Valid| D{"Eligible intent matches?"}
    C -->|Invalid| E["Return 400"]
    D -->|Yes| F["Move to target node"]
    D -->|No| G["Use fallback on current node"]
    F --> H["Display reply and choices"]
    G --> H
```

---

## 2. File layout

```text
server/src/data/
├── dialogue/
│   ├── intro.json        # opening and hub node
│   ├── military.json     # cavalry career, the open letter, court-martial
│   ├── pulps.json        # adventure writing
│   ├── founding.json     # National Allied, New Fun, Siegel & Shuster
│   ├── downfall.json     # Donenfeld, Detective Comics, losing the company
│   ├── legacy.json       # Superman, Batman, regrets, hero and villain gallery
│   └── endings.json      # ending_01 gate, ending_reconciled, ending_unfinished, ending_door_closed
├── fallbacks.json        # replies for unmatched typed questions
├── topics.json           # topic list for the "topics discovered" tracker
└── intents.json          # keywords and targets for typed questions
```

One file per topic keeps each file small and lets team members edit different topics. The loader merges the dialogue files into one graph at start-up.

---

## 3. Dialogue node

```ts
/** One line spoken by Wheeler-Nicholson and the user's possible replies. */
interface DialogueNode {
  id: string;                 // unique, descriptive ID, e.g. "intro_start" or "founding_what_started"
  topic: TopicId;             // topic this node belongs to
  type: "line" | "hub" | "ending";
  text: string;               // what he says
  mood: Mood;                 // shown in the UI (requirement 1.7)
  conditions?: Conditions;    // requirements for reaching this node (1.6)
  onEnter?: Effects;          // applied when entering the node, e.g. unlock a topic
  choices: Choice[];          // empty only when type === "ending"
}

type Mood = "neutral" | "proud" | "warm" | "bitter" | "guarded" | "amused" | "angry";

type TopicId = "intro" | "military" | "pulps" | "founding" | "downfall" | "legacy" | "ending";
```

- **Line** — a normal step in the conversation.
- **Hub** — lists the topics the user can ask about. The user returns here after finishing a topic.
- **Ending** — has no choices. The frontend shows the ending summary and a restart button (3.1, 3.4).

---

## 4. Choice

```ts
/** A reply the user can pick. */
interface Choice {
  id: string;                 // unique within the node, e.g. "a", "b", "c"
  text: string;               // what the user says
  next: string;               // ID of the node this choice leads to
  conditions?: Conditions;    // choice hidden unless these are met
  effects?: Effects;          // applied when picked (1.5)
}
```

---

## 5. Conditions

All listed conditions must be true. Missing fields are ignored.

```ts
interface Conditions {
  minRapport?: number;        // rapport >= value
  maxRapport?: number;        // rapport <= value
  requiresTopics?: TopicId[]; // all these topics have been visited
  requiresFlags?: string[];   // all these flags are set
  blockedByFlags?: string[];  // none of these flags are set
}
```

---

## 6. Effects

```ts
interface Effects {
  rapport?: number;           // added to rapport, e.g. +10 or -15 (clamped to 0–100)
  setFlags?: string[];        // flags to switch on, e.g. ["askedAboutSuperman"]
  unlockTopics?: TopicId[];   // topics that become available in the hub
}
```

---

## 7. Session state

```ts
interface SessionState {
  sessionId: string;
  currentNodeId: string;
  rapport: number;            // starts at 50, range 0–100
  flags: string[];
  topicsUnlocked: TopicId[];  // starts as ["military", "pulps", "founding"]
  topicsVisited: TopicId[];   // used by the tracker (3.2) and conditions
  ended: boolean;
}
```

The server holds the session state. The client keeps the conversation history across refreshes (requirement 3.3, issue #110). See §12 for the public response fields.

### Rapport bands

| Rapport | Behaviour |
|---|---|
| 0–24 | The conversation ends immediately at `ending_door_closed`. |
| 25–59 | Polite but formal. He shares public facts. |
| 60–100 | Warm. He can share personal stories about the shooting, the locked office and his regrets. |

### Flags referenced in this guide

| Flag | Meaning |
|---|---|
| `introDone` | The introduction is complete. |
| `heardLockout` | The user heard the locked-office story. The ending gate checks this flag. |
| `challengedBusiness` | The user challenged the business deal in the §8 example. |
| `askedAboutSuperman` | Example flag for asking about Superman (§6). |

### Topics explored

Nodes in the `intro` and `ending` topics are not added to `topicsVisited`, so they don't count towards the topics tracker (`UNTRACKED_TOPICS` in `dialogueEngine.ts`).

### Unlocking topics in the hub

`intro_hub` choices use `requiresTopics`. Downfall appears after the user visits founding, and legacy appears after downfall. Typed questions skip the hub, so a typed question about a later topic, such as "Who is the Joker?", works from the start.

---

## 8. Example of two connected nodes

These illustrative IDs show how choices link nodes.

```json
[
  {
    "id": "downfall_partnership",
    "topic": "downfall",
    "type": "line",
    "text": "Donenfeld printed my books and carried my debts. When I needed money for Detective Comics, he offered it, at the price of a partnership. I signed. A man with creditors at the door does not haggle long.",
    "mood": "guarded",
    "choices": [
      {
        "id": "a",
        "text": "That sounds like you had no real choice.",
        "next": "downfall_explains_deal",
        "effects": { "rapport": 10 }
      },
      {
        "id": "b",
        "text": "So you made a bad business deal?",
        "next": "downfall_defends_deal",
        "effects": { "rapport": -10, "setFlags": ["challengedBusiness"] }
      },
      {
        "id": "c",
        "text": "What happened when you came back from Cuba?",
        "next": "downfall_locked_office",
        "conditions": { "minRapport": 60 }
      }
    ]
  },
  {
    "id": "downfall_locked_office",
    "topic": "downfall",
    "type": "line",
    "text": "Donenfeld paid for a cruise. A rest, he said. I came home tanned and found my office door locked and the lawyers already at work. I have had bullets fired at me, and that still stung worse.",
    "mood": "bitter",
    "conditions": { "minRapport": 60 },
    "onEnter": { "unlockTopics": ["legacy"], "setFlags": ["heardLockout"] },
    "choices": [
      { "id": "a", "text": "Did you ever see Superman's success coming?", "next": "characters_superman" },
      { "id": "b", "text": "Let's talk about something else.", "next": "intro_hub" }
    ]
  }
]
```

Choice `c` appears once rapport reaches 60. Selecting it opens the locked-office story, unlocks the `legacy` topic and sets `heardLockout`.

---

## 9. Typed questions (`intents.json`)

The keyword matcher considers intents from any node in an active conversation. For example, `ask_army` uses keywords such as `army`, `cavalry`, `military`, `soldier` and `war`. Character names use the same mechanism. See `intents.json` for the current names and their target nodes.

### Matching rules

1. Lowercase the question, remove apostrophes and turn other punctuation into spaces.
2. Match whole words or whole phrases. For example, `war` matches “war?” and skips “warm”.
3. Check the conditions on **both the intent and its target node**. Score each eligible intent by the number of its keywords found in the question.
4. A positive score moves the conversation to the highest-scoring eligible target. The first intent in file order wins a tie, so put general intents such as greetings at the bottom.
5. If no eligible intent scores above zero, stay on the current node. Replace the displayed text with a random line from `fallbacks.json` and set the displayed mood to `neutral`.

Typed messages never change rapport, including when a question matches.

### 9.1 Free-text input

React sends `POST /api/sessions/:id/message` with a JSON body such as:

```json
{ "text": "Tell me about the army." }
```

The server validates the body with `messageSchema`. The `text` field must be a string. Trim surrounding whitespace, then reject a blank question or one longer than 200 characters (requirement 2.4). The client and server values of `MAX_QUESTION_LENGTH` must match.

A valid question goes through the matcher. A match moves the conversation to its target node. An unmatched question returns a fallback on the current node.


### 9.2 Fallback lines

`fallbacks.json` holds an array called `fallbackLines`. When no intent matches, the server picks one at random, and the conversation stays on the current node.

---

## 10. Endings

`ending_01` is a gate. Its hidden choices route the session according to rapport and flags. The user sees the selected ending without choosing a route.

| When | Destination | Result |
|---|---|---|
| Rapport falls below 25 after any choice | `ending_door_closed` | He ends the interview immediately. |
| At the gate with rapport 70–100 and `heardLockout` set | `ending_reconciled` | He reflects on what he started. |
| At the gate with rapport 25–69, or 70–100 without `heardLockout` | `ending_unfinished` | He says goodbye with more left to tell. |

---

## 11. Validation rules

The loader uses Zod for the data it loads. Run `npm run validate:dialogue` to check the dialogue graph locally. CI runs the same command (requirement N6.1).

1. Every node `id` is unique.
2. Every `choice.next` and `intent.target` points to a node that exists.
3. Every node except `type: "ending"` has at least one choice.
4. Every node and choice includes all required fields with the correct types.
5. Every node is reachable from `intro_start` or an intent target.
6. Every non-ending node has at least one choice with no conditions, so the user can never get stuck.
7. Rapport effects stay within −25 to +25 per choice.
8. Every topic ID must belong to the `topicIdSchema` enum. The loader skips `topics.json`, and `topicsFileSchema` is unused.
9. Every node has a route to an ending.
10. Choice IDs are unique within each node.
11. Intent keywords use lowercase text without punctuation.

---

## 12. API responses that use this schema

| Endpoint | JSON request body | Successful response |
|---|---|---|
| `POST /api/sessions` | No fields required | HTTP 201 with `sessionId`, `node`, `choices` and `state`. |
| `POST /api/sessions/:id/choice` | `{ "choiceId": "a" }` | Current node, available choices and updated public state. |
| `POST /api/sessions/:id/message` | `{ "text": "Tell me about the army." }` | Matched node or fallback reply, available choices and public state (§9.1). |

### Example response after a choice

```json
{
  "node": {
    "id": "downfall_partnership",
    "text": "...",
    "mood": "guarded",
    "type": "line"
  },
  "choices": [
    { "id": "a", "text": "..." },
    { "id": "b", "text": "..." }
  ],
  "state": {
    "rapport": 55,
    "topicsVisited": ["military"],
    "topicsUnlocked": ["military", "pulps", "founding", "downfall"],
    "ended": false
  }
}
```

The server keeps `next`, `effects` and `conditions` private and sends the frontend only the choices available in the current session.

### Error responses

Error responses use `{ "error": "..." }`.

| HTTP status | Meaning |
|---|---|
| 400 Bad Request | The request is invalid, for example a blank typed question. |
| 404 Not Found | The server could not find the requested session. |
| 409 Conflict | The action conflicts with the session state, for example a message sent after the conversation has ended. |
| 500 Internal Server Error | The server encountered an unexpected failure while handling the request. |

### API and session limits

- **Rate limit:** 100 requests per minute per IP on `/api` (N5.2).
- **JSON body limit:** `10kb`.
- **Session capacity:** The server holds up to 1,000 sessions in memory. When adding a session would exceed that limit, it drops the oldest session first.