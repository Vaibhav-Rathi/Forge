# Forge

**Describe a code change. Get a pull request from your own GitHub account.**

Forge is a cloud coding agent. You connect GitHub, name any public repo and say what should change. An AI agent clones the repo into a temporary cloud machine, makes the change, runs the tests and opens a pull request as you.

## Features

- **Plain-language tasks:** describe a change in your own words, or point to an issue ("Fix issue #12").
- **Asks before guessing:** if a request is unclear, Forge replies with a question instead of starting.
- **Checks the problem first:** if the issue is already solved, or the repo already does what you asked, it stops and tells you why.
- **Live progress:** watch every file the agent reads and every command it runs.
- **Works on repos you don't own:** if you can't push to a repo, Forge forks it and opens the pull request from your fork.
- **Isolated runs:** each task gets its own E2B sandbox, deleted when the task ends.

## How it works

```mermaid
flowchart LR
    Web["Web app"] --> API
    API --> DB[("Postgres")]
    API -->|adds task| Queue[("Redis queue")]
    Queue --> Worker
    Worker -->|saves progress| DB
    Worker --> Agent
    Agent <--> LLM["LLM on OpenRouter"]
    Agent --> Service["Sandbox service"] --> E2B["E2B sandbox"]
    Agent -->|opens pull request| GitHub
```

1. The API saves the task and adds it to the queue.
2. The worker picks it up and checks that the request is clear. If it isn't, the task waits for your reply.
3. The agent works in a new sandbox: it reads the code, edits files and runs commands.
4. The agent commits the changes to a new `Forge-<timestamp>` branch and opens the pull request.

## Project structure

| Folder | What it does | Port |
|---|---|---|
| `web/` | Website: React, Vite, Tailwind CSS | 5173 |
| `api/` | Accounts, GitHub connection, tasks and the queue worker: Express, Prisma, BullMQ | 4000 |
| `agent/` | The AI agent and its tools: Express, OpenRouter | 4002 |
| `sandbox/` | Creates and controls the cloud machines: Express, E2B | 4001 |

## Getting started

### You need

- Node.js 24 and pnpm
- Docker, which runs Redis
- A Postgres database, for example from [Neon](https://neon.com)
- An [OpenRouter](https://openrouter.ai) API key
- An [E2B](https://e2b.dev) API key
- A [GitHub OAuth App](https://github.com/settings/developers) with the callback URL `http://localhost:4000/auth/github/callback`
- An email account that can send over SMTP, for sign-up codes. Gmail needs an app password.

### 1. Install

```bash
git clone https://github.com/Vaibhav-Rathi/Forge.git
cd Forge
pnpm install
pnpm --dir api install
pnpm --dir sandbox install
pnpm --dir web install
npm --prefix agent install
```

### 2. Add your settings

Create these four files. They are ignored by Git, so your keys stay on your computer.

`api/.env`

```ini
DATABASE_URL=postgresql://user:password@host/database
REDIS_URL=redis://localhost:6379
API_PORT=4000
WEB_URL=http://localhost:5173
AGENT_URL=http://localhost:4002

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=http://localhost:4000/auth/github/callback

# A long random string
JWT_SECRET=
# Exactly 64 hex characters
ENCRYPTION_KEY=

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASSWORD=

OPENROUTER_API_KEY=
```

Run this once for each of the two secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`agent/.env`

```ini
OPENROUTER_API_KEY=
AGENT_PORT=4002
SANDBOX_URL=http://localhost:4001
# Optional: raises GitHub's rate limit when reading issues
GITHUB_TOKEN=
```

`sandbox/.env`

```ini
E2B_API_KEY=
```

`web/.env`

```ini
VITE_API_URL=http://localhost:4000
```

### 3. Create the database tables

```bash
cd api
pnpm prisma db migrate --config src/prisma/prisma.config.ts
cd ..
```

### 4. Build the sandbox template

You only need to do this once per E2B account.

```bash
pnpm --dir sandbox template:build
```

### 5. Start everything

With Docker running:

```bash
pnpm dev
```

Open http://localhost:5173, create an account, connect GitHub and start your first task.

The worker doesn't reload by itself. Restart `pnpm dev` after changing `api/src/worker.ts` or a file it uses.

## Security

- GitHub tokens are encrypted in the database with AES-256-GCM.
- The GitHub token is never sent to the sandbox or the AI model. The agent service uses it to commit and open the pull request through GitHub's API.
- Sessions use an httpOnly cookie, and sign-in and email codes are rate limited.
- The `agent` and `sandbox` services have no login of their own. Keep them on a private network and never expose them to the internet.

## Limits

- Public repos only
- Up to 100 changed files in a pull request
- Up to 60 agent steps and 60 minutes per task
- Two tasks run at the same time, and only one worker should be running
