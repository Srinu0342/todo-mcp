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

# Development over Streamable HTTP
bun run dev:http

# Inspect MCP tools
bun run mcp:inspect
```

### HTTP transport

The server defaults to stdio so existing Claude Code and Claude Desktop setup keeps working. To expose the MCP server over Streamable HTTP instead, set:

```bash
MCP_TRANSPORT=http bun src/main.ts
```

By default the HTTP endpoint is:

```text
http://127.0.0.1:3000/mcp
```

The health check endpoint is:

```text
http://127.0.0.1:3000/health
```

HTTP mode is stateless by default, which is the simplest fit for this server because todos are stored in local JSON or Google Sheets rather than in memory per MCP client. If your client needs persistent MCP sessions, run with:

```bash
MCP_TRANSPORT=http MCP_HTTP_MODE=stateful bun src/main.ts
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
| `MCP_TRANSPORT` | `stdio` | `stdio` or `http` |
| `MCP_HOST` | `127.0.0.1` | HTTP server host |
| `MCP_PORT` | `3000` | HTTP server port |
| `MCP_PATH` | `/mcp` | HTTP MCP endpoint path |
| `MCP_HTTP_MODE` | `stateless` | `stateless` or `stateful` |
