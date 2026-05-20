import path from "node:path";
import os from "node:os";

import pkg from "../../package.json";

const { GOOGLE_CLIENT_ID = "", GOOGLE_CLIENT_SECRET = "", STORAGE_MODE = "local" } = process.env;

const AUTH_TOKEN_PATH =
  process.env.TOKEN_PATH ?? path.join(os.homedir(), ".todos-mcp", "token.json");

const TODOS_FILE_PATH =
  process.env.TODOS_FILE_PATH ?? path.join(os.homedir(), '.todos-mcp', 'todos.json');

export const config = {
  AUTH_TOKEN_PATH,
  TODOS_FILE_PATH,
  SCOPES: [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.file"
  ],
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  APP_NAME: pkg.name,
  APP_VERSION: pkg.version,
  STORAGE_MODE
};
