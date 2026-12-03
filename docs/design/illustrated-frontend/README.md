# The Major’s Desk design handoff

Open `index.html` in a browser. There is no build step or dependency install. Start with the screen index or use the screen and theme selectors. A narrow window selects the phone layout.

This browser prototype exports the Illustrated Edition screen geometry as HTML, CSS and JavaScript. It includes 27 screens and states in both themes for desktop and phone, plus the screen index. Interview, Messages, the comic and transcript, endings, Account, Settings, Appearance and Privacy are included.

Use the profile icon at the top right for Account and Settings. Text size controls live under Settings → Appearance.

## Where to edit

- `boards.js` contains each screen's text, colours, layers and action destinations, keyed by device and state. State prefixes `D` and `N` select light and dark.
- `preview.js` displays those layers and links the sample states.
- `styles.css` defines the preview styles and fonts.
- The bundled files include the images and fonts used by the prototype.

The preview scales fixed Penpot layouts. Use the boards as a visual reference when moving individual elements into the app's responsive components. The sample replies, profile, preferences and comic are design examples. Connect actual application state, forms and backend events in the client when integrating each feature.
