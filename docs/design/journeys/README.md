# Illustrative reader journeys for The Major’s Desk

[View both maps on one report page](reader-journeys.pdf) · [Issue #101 and the brief](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/101#issuecomment-7284600044)

| Reader | Image for Word | Editable diagram |
| --- | --- | --- |
| First-time reader aged 60+ | [First interview](first-interview.png) | [First interview SVG](first-interview.svg) |
| Returning reader | [Finding a past reply](returning-reader.png) | [Returning reader SVG](returning-reader.svg) |

The first two columns describe a walkthrough of the React app and its Express server on [main at d45de22](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/tree/d45de224c18e079d87c59d9b03ebae61887ed73e) on 13 December 2026. These are example scenarios. The thoughts, feelings and possible barriers are assumptions. Each footer separates a difficulty observed during the walkthrough from a suggested improvement.

## Placement in the report

Under **Design → User experience and interface design**, put **Illustrative reader journeys** on a new page after Figure 1 and before **Implementation**. If a user stories section is added there, put both maps immediately after it. Use the full text width of 7 inches (17.78 cm), keep the aspect ratio and place each caption below its image. Use Word’s automatic figure numbering. The PDF shows the numbering at that position in this draft.

| Map | Caption | Suggested alt text |
| --- | --- | --- |
| First interview | Suggested questions about publishing lead to the “Unfinished business” ending. | A reader aged 60+ starts Interview, chooses a question, follows the publishing topic and confirms the end. The opening choices may make the comics topic hard to find. |
| Returning reader | The reader finds Malcolm’s company name in the transcript after a refresh. | The reader reloads an unfinished interview, opens Notebook, switches to Transcript and pairs question 08 with reply 09 to find National Allied Publications. |

The SVGs contain editable text and grouped steps. Edit them in a vector editor with Georgia and Arial available. Export each map at 300 dpi for Word. The PDF and SVGs link to GitHub. The PNGs are static.

## Feature and requirement links

The reader roles illustrate two tasks for the audience described in the report. The numbers on the maps link to GitHub feature issues. The two requirement columns use separate numbering schemes in the repository and the report.

| Journey and steps | GitHub work | [Repository requirements](../requirements.md) | Report requirements |
| --- | --- | --- | --- |
| First interview, 1–2 | [#159 Frontend: Build the Illustrated Edition cover screen](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/159) and [#161 Frontend: Build the live Interview screen](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/161) | 1.1, 1.2 | FR 1.2 |
| First interview, 3–4 | [#161 Frontend: Build the live Interview screen](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/161) and [#106 Comic ending screen for the previous conversation summary](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/106) | 1.3, 1.8, 3.4 | FR 2.1, FR 4.1 |
| Returning reader, 1 | [#110 Let users see their message history after refreshing](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/110) and [#187 Save and restore the conversation with localStorage](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/187) | 3.5 | FR 5.1 |
| Returning reader, 2–4 | [#162 Frontend: Build the Comic Notebook view](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/162) and [#163 Frontend: Build the plain transcript view](https://github.com/28-Anon/Malcom-Wheeler-Chatbot/issues/163) | 3.3 | FR 5.1 |

## Walkthrough notes

1. **First interview.** From the Cover, select **Begin the interview**. Choose “Can you tell me about yourself?”, then “Can I ask some questions about your life?” and “How did you start publishing comics?” Malcolm explains that the newspaper strips he wanted were already taken. Select **End conversation**. The reader can ask more or choose “Thank you for your time, Major.” This path reached **Unfinished business** and listed **Founding National Allied**. Other choices can lead to other endings.
2. **Returning reader.** In a separate interview, follow the same questions and ask “What did you call your company?” and “What was your first comic?” Refresh Interview while the chat is unfinished. The same *New Fun* reply and two follow-ups returned. Open **Notebook** and select **Transcript**. Both views contained 11 messages. Question 08 and reply 09 gave the company name. **Return to interview** restored the same point in the conversation.

Resuming depends on the [browser’s saved conversation](../../../client/src/conversationStorage.ts) and an [active session on the server](../../../client/src/components/ChatWindow.tsx). The [Notebook](../../../client/src/components/Notebook.tsx) showed a continuous list in this build. The numbers 08 and 09 identify messages in this example.
