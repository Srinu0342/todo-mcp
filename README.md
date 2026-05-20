# todo-mcp

A lightweight MCP (Model Context Protocol) server for managing todos, connectable to Claude Code and Claude Desktop. Supports local JSON file storage out of the box, with optional Google Sheets backend.

## Features

- Add, list, update, and remove todos
- Set todo status (Pending, InProgress, Completed)
- Optional reminder time per todo
- Local JSON storage (default) — no setup required
- Google Sheets storage (optional) — todos stored in your own Google Drive

## Tools

| Tool | Description |
|---|---|
| `get_todos` | Fetch all todos |
| `add_todo` | Add a new todo |
| `update_todo` | Update todo text, comment, or reminder time |
| `update_todo_status` | Update the status of a todo |
| `remove_todo` | Remove a todo |

## Requirements

- [Bun](https://bun.sh) v1.3.12 or later

## Installation

```bash
bun install
```

## Configuration

Copy `.env.sample` to `.env` and fill in the values:

```bash
cp .env.sample .env
```

### Local storage (default)

No configuration needed. Todos are stored at `~/.todos-mcp/todos.json` by default.

Set `STORAGE_MODE=local` in `.env` (or leave it unset).

### Google Sheets storage

Set `STORAGE_MODE=google` in `.env` and follow the steps below.

#### Google Cloud setup

1. Go to [Google Cloud Console](https://console.cloud.google.com) and create a project
2. Enable the following APIs under **APIs & Services → Library**:
   - Google Sheets API
   - Google Drive API
3. Go to **APIs & Services → OAuth consent screen**
   - Choose **External**
   - Fill in app name and email fields
   - Add your Google account as a test user
4. Go to **APIs & Services → Credentials**
   - Click **Create Credentials → OAuth 2.0 Client ID**
   - Application type: **TV and Limited Input devices**
   - Copy the **Client ID** and **Client Secret** into your `.env`

#### First run authentication

On first run with `STORAGE_MODE=google`, the server will print a URL and a short code to stderr:

```
Open this URL in your browser: https://google.com/device
Enter this code: ABCD-1234
```

After you authorize, the token is saved to `~/.todos-mcp/token.json` and you won't be prompted again.

## Running

```bash
# Development (with file watching)
bun run dev

# Inspect MCP tools
bun run mcp:inspect
```

## Connecting to Claude Code

```bash
claude mcp add todos bun /absolute/path/to/src/main.ts --scope user
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `STORAGE_MODE` | `local` | `local` or `google` |
| `GOOGLE_CLIENT_ID` | — | Required when `STORAGE_MODE=google` |
| `GOOGLE_CLIENT_SECRET` | — | Required when `STORAGE_MODE=google` |
| `TOKEN_PATH` | `~/.todos-mcp/token.json` | Override OAuth token storage path |
| `TODOS_FILE_PATH` | `~/.todos-mcp/todos.json` | Override local todos file path |
