# Malcolm-Wheeler-Nicholson-Chatbot

An interactive conversation with Major Malcolm Wheeler-Nicholson, founder of the company that became DC Comics. Built with a React frontend and an Express backend.

## Team setup guide

### 1. Open the project in VS Code

If you haven't cloned the repo yet, run:

```bash
git clone https://github.com/28-Anon/Malcom-Wheeler-Chatbot.git
cd Malcom-Wheeler-Chatbot
code .
```

If `code` isn't recognised, open the folder from VS Code with **File → Open Folder**. If you've already cloned the repo, open it and select **Terminal → New Terminal**.

### 2. Get the latest changes

Save and commit or stash unfinished changes on your own branch before switching. Run these commands from the repository root:

```bash
git fetch origin
git switch main
git pull --ff-only origin main
```

### 3. Run the Illustrated Edition design preview

From the repository root, use Python 3:

```bash
python3 -m http.server 8000 --directory docs/design/illustrated-frontend
```

On Windows, if you use the Python launcher, run:

```powershell
py -m http.server 8000 --directory docs/design/illustrated-frontend
```

Open [http://localhost:8000](http://localhost:8000). In a VS Code Dev Container or Codespace, forward port **8000** in the **Ports** tab and select **Open in Browser**. For plain Docker, publish port 8000 when starting the container. If you don't need a server, open `docs/design/illustrated-frontend/index.html` directly in your browser.

### 4. Explore the designs

Start from **The Illustrated Edition** homepage. Use the screen and theme selectors to explore Interview, Messages, Comic Notebook, comic endings, Account, Settings, Appearance and Privacy in light and dark modes. Narrow your browser window to see the phone layouts. There is no Hologram option. Account and Settings share the profile icon; text size is in **Settings → Appearance**.

### 5. Find and edit the preview files

The preview lives in [`docs/design/illustrated-frontend/`](docs/design/illustrated-frontend/). It is a standalone prototype with sample interactions, separate from the working React app. Use the boards as a reference when implementing the designs in `client/`.

| File | Purpose |
| --- | --- |
| `index.html` | Main preview page |
| `boards.js` | Screen layouts, colours, text and positions |
| `preview.js` | Navigation and sample interactions |
| `styles.css` | Styling and fonts |
| Image and font files | Illustrations and typefaces |
| [Design README](docs/design/illustrated-frontend/README.md) | Design handoff notes |

`boards.js` is large. Use **Ctrl+F** or **Cmd+F** in VS Code to find the part you want.

### 6. Run the working chatbot

Use [Node.js](https://nodejs.org/) **22.12 or later** and check it with `node -v`. Open two separate terminals from the repository root and leave both running.

**Terminal 1: Express backend**

```bash
cd server
npm install
npm run dev
```

**Terminal 2: React frontend**

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and check that the chatbot shows its opening line. The React app forwards API requests to the backend on port 3000. Keep the default ports unless you are also updating the local configuration. If you use a Dev Container or Codespace, forward port **5173** and open it from VS Code. Run `npm install` in each folder on first setup and again when its dependencies change.

| Address | What you'll see |
| --- | --- |
| [localhost:8000](http://localhost:8000) | Illustrated design preview (optional third terminal, step 3) |
| [localhost:5173](http://localhost:5173) | Working React chatbot |
| [localhost:3000](http://localhost:3000) | Express API, not the chatbot page |

### 7. Make changes and open a pull request

Start from the latest `main` and make your own branch. For example:

```bash
git switch -c feature/chat-interface
```

After checking your changes, run `git status`. Stage only the files you meant to change, then review the staged diff:

```bash
git add path/to/changed-file
git diff --cached --stat
git diff --cached
```

Replace `path/to/changed-file` with the actual path. If the diff looks right:

```bash
git commit -m "Implement illustrated chat interface"
git push -u origin feature/chat-interface
```

On GitHub, click **Compare & pull request**, target `main`, describe what changed and how you tested it, and request a teammate's review. Use individual branches and pull requests so contributions and project progress are recorded for assessment.

## Running the tests

Run `npm test` from `server/` and `client/` separately. From the repository root:

```bash
(cd server && npm test)
(cd client && npm test)
```

On PowerShell, use separate terminals instead: run `cd server` and `npm test` in one, and `cd client` and `npm test` in the other.
