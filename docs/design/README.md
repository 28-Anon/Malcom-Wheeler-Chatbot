# The Major’s Desk design

[Open the browser preview folder](illustrated-frontend/) for the current Interview, Messages and Notebook designs. Open the local copy of `index.html` to explore both themes.

[Illustrative reader journeys](journeys/) · [One-page PDF](journeys/reader-journeys.pdf)

[Original wireframes and mockups (PDF)](The_Majors_Desk_Complete_Designs.pdf) · [Original Penpot design](The_Majors_Desk.penpot)

See also the [persona](persona.md), [conversation schema](schema.md) and [system architecture diagram](architecture.png) ([SVG](architecture.svg)).

## Comic Notebook artwork

The [editor](illustrated-frontend/editor.jpg) and [reporter](illustrated-frontend/reporter.jpg) from the Illustrated Edition are the character references. Both pictures also appear in the comic.

On 13 December 2026, we used OpenAI image generation in Codex to create [22 additional panels](../../client/src/assets/notebook/). These include four views of the desk, nine shots of Malcolm and nine of the interviewer, including close-ups of their eyes. The sample comic page guided the layout only.

The [panel selection code](../../client/src/components/comicArtwork.ts) chooses from the saved images using the speaker and Malcolm’s recorded mood. The app displays the conversation as selectable text.

## Animated artwork

- [Angry clench](animations/angry-clench.gif)
- [Batman blink](animations/batman-blink.gif)
- [Excited portrait](animations/excited-portrait.gif)
- [Expressive pondering](animations/expressive-pondering.gif)
- [Greeneville place date](animations/greeneville-place-date.gif)
- [New york city place date](animations/new-york-city-place-date.gif)
- [Skeptical portrait](animations/skeptical-portrait.gif)
- [Tearful portrait](animations/tearful-portrait.gif)
- [Vintage portrait](animations/vintage-portrait.gif)
