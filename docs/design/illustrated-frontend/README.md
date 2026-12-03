# The Major’s Desk design handoff

The Illustrated Edition is a standalone HTML, CSS and JavaScript design preview. It has 27 screens and states in both themes for desktop and phone, plus the screen index. It uses sample interactions and does not need the Express server. To run the working chatbot or its tests, see the [project README](../../../README.md).

## 1. Get the latest designs

[Open or clone the project in VS Code](../../../README.md#get-the-project). Save and commit or stash unfinished work on your branch before switching. From the repository root:

```bash
git fetch origin
git switch main
git pull --ff-only origin main
```

## 2. Open the design preview

Open [index.html](index.html) directly from your local checkout in a browser. No build step or dependencies are needed. To serve it over HTTP instead, run this from the repository root:

```bash
python3 -m http.server 8000 --directory docs/design/illustrated-frontend
```

On Windows with the Python launcher:

```powershell
py -m http.server 8000 --directory docs/design/illustrated-frontend
```

Open [http://localhost:8000](http://localhost:8000). In a VS Code Dev Container or Codespace, forward port **8000** from the **Ports** tab and choose **Open in Browser**. In plain Docker, publish port 8000 when starting the container.

## 3. Explore the designs

Start at **The Illustrated Edition** screen index. Use the screen and theme selectors to explore Interview, Messages, Comic Notebook and transcript, comic endings, Account, Settings, Appearance and Privacy in light and dark modes. Narrow your browser to see the phone layouts. There is no Hologram option. Account and Settings share the profile icon in the top right. Text size is under **Settings → Appearance**.

## 4. Find and edit the preview files

| File | Purpose |
| --- | --- |
| [`index.html`](index.html) | Main preview page |
| [`boards.js`](boards.js) | Board text, colours, layers and action destinations. State prefixes `D` and `N` select light and dark. |
| [`preview.js`](preview.js) | Displays the layers and links the sample states |
| [`styles.css`](styles.css) | Preview styles and fonts |
| Images and fonts | Bundled illustrations and typefaces |

`boards.js` is large. Use **Ctrl+F** or **Cmd+F** in VS Code to find individual elements. The preview scales fixed Penpot layouts. Use it as a reference when building responsive components in [`client/`](../../../client/). The sample replies, profile, preferences and comic are design examples; connect actual state, forms and backend events in the working app.

## 5. Share changes with the team

Start from the latest `main` and create your own branch, for example `git switch -c feature/chat-interface`. After testing, use `git status`, stage only the files you meant to change with `git add <file>`, and inspect `git diff --cached`. Commit and push your branch:

```bash
git commit -m "Update illustrated chat interface"
git push -u origin feature/chat-interface
```

On GitHub, use **Compare & pull request** to open a PR into `main`. Explain what changed and how you checked it, then request a teammate's review. Keeping work in individual branches and PRs records contributions for assessment.
