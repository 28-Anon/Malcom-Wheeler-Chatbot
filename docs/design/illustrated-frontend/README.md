# The Major’s Desk design handoff

I designed and built the Illustrated Edition preview to show how The Major’s Desk could look and feel. It includes desktop and phone layouts in light and dark mode, with sample screens for Interview, Messages, Comic Notebook, endings, Account, Settings, Appearance and Privacy.

**Status: design preview only.** It uses sample interactions and is not connected to the backend. The designs are ready for the team to use as a reference; building them into the app and connecting them to the backend are still to do.

## 1. Get the design files

If you haven't cloned the repository, run:

```bash
git clone https://github.com/28-Anon/Malcom-Wheeler-Chatbot.git
cd Malcom-Wheeler-Chatbot
```

Open the folder in VS Code. If you already have the project, save your work before switching to `main`, then use `git pull --ff-only origin main` to get the latest changes.

## 2. Open the design preview

Open [index.html](index.html) from your local checkout in a browser. There is no build or dependency install, and you do not need to start the backend. To serve it over HTTP, run this from the repository root:

```bash
python3 -m http.server 8000 --directory docs/design/illustrated-frontend
```

On Windows, if you use the Python launcher:

```powershell
py -m http.server 8000 --directory docs/design/illustrated-frontend
```

Open [http://localhost:8000](http://localhost:8000). In a VS Code Dev Container or Codespace, forward port **8000** from the **Ports** tab and choose **Open in Browser**. In plain Docker, publish port 8000 when starting the container.

## 3. Explore the designs

Start at **The Illustrated Edition** screen index. Use the screen and theme selectors, and narrow your browser to see the phone layouts. Hologram is not in this version. Account and Settings share the profile icon, and text size is under **Settings → Appearance**. The replies, account, preferences and comic interactions are examples for the preview.

## 4. Find the design code

| File | Purpose |
| --- | --- |
| [`index.html`](index.html) | Main preview page |
| [`boards.js`](boards.js) | Screen text, colours, positions and destinations. `D` and `N` prefix the light and dark states. |
| [`preview.js`](preview.js) | Renders the layouts and links the sample states |
| [`styles.css`](styles.css) | Preview styles and fonts |
| Images and fonts | Bundled illustrations and typefaces |

`boards.js` is large. Use **Ctrl+F** or **Cmd+F** to find individual elements. The preview scales fixed Penpot layouts. Use it as a visual reference when building responsive components in [`client/`](../../../client/).

## 5. Share design changes

Start from the latest `main` and make your own branch, for example `git switch -c feature/chat-interface`. After checking the preview, use `git status`, stage only the files you intended to change with `git add <file>`, and review `git diff --cached`. Commit and push your branch:

```bash
git commit -m "Update illustrated chat interface"
git push -u origin feature/chat-interface
```

On GitHub, open a pull request into `main` and describe what changed and how you checked it. Request a teammate's review so the work and individual contributions are recorded.
