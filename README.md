# Malcolm-Wheeler-Nicholson-Chatbot

An interactive conversation with Major Malcolm Wheeler-Nicholson, founder of the company that became DC Comics. Built with a React frontend and an Express backend.

**Looking for the Illustrated Edition mockups?** See the [design preview guide](docs/design/illustrated-frontend/README.md). The preview is separate from the working chatbot.

## Get the project

```bash
git clone https://github.com/28-Anon/Malcom-Wheeler-Chatbot.git
cd Malcom-Wheeler-Chatbot
```

Open the folder in VS Code, or run `code .` if the command is installed. If you already have a clone, save your work before switching to `main`, then run `git pull --ff-only origin main`.

## How to run

Use [Node.js](https://nodejs.org/) **22.12 or later** (check with `node -v`). Open two terminals from the project root and leave both running.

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

Open [http://localhost:5173](http://localhost:5173) for the chatbot. The API runs on port **3000**. In a VS Code Dev Container or Codespace, forward port **5173** and open it from VS Code. Run `npm install` on first setup or when dependencies change.

## Running the tests

Run `npm test` separately from `server/` and `client/` after installing dependencies.

## Contributing

Work on your own branch and open a pull request into `main` for teammate review. See the [Git and pull request steps](docs/design/illustrated-frontend/README.md#5-share-changes-with-the-team).
