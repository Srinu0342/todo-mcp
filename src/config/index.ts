import path from "node:path";
import os from "node:os";

import pkg from "../../package.json";
import { MCPTransport } from "../types";

const {
  GOOGLE_CLIENT_ID = "",
  GOOGLE_CLIENT_SECRET = "",
  MCP_HOST = "127.0.0.1",
  MCP_HTTP_MODE = "stateless",
  MCP_PATH = "/mcp",
  MCP_PORT = "3000",
  MCP_TRANSPORT = MCPTransport.Stdio,
  STORAGE_MODE = "local",
} = process.env;

const AUTH_TOKEN_PATH =
  process.env.TOKEN_PATH ?? path.join(os.homedir(), ".todos-mcp", "token.json");

const TODOS_FILE_PATH =
  process.env.TODOS_FILE_PATH ?? path.join(os.homedir(), '.todos-mcp', 'todos.json');

const parseMcpTransport = (transport: string): MCPTransport => {
  if (Object.values(MCPTransport).includes(transport as MCPTransport)) {
    return transport as MCPTransport;
  }

  throw new Error(
    `Invalid MCP_TRANSPORT "${transport}". Expected one of: ${Object.values(MCPTransport).join(", ")}`,
  );
};

const parseMcpPort = (port: string): number => {
  const parsed = Number.parseInt(port, 10);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(
      `Invalid MCP_PORT "${port}". Expected a port between 1 and 65535.`,
    );
  }

  return parsed;
};

const parseMcpPath = (mcpPath: string): string => {
  if (!mcpPath.startsWith("/")) {
    throw new Error(
      `Invalid MCP_PATH "${mcpPath}". Expected a path starting with "/".`,
    );
  }

  return mcpPath;
};

const parseHttpMode = (mode: string): "stateless" | "stateful" => {
  if (mode === "stateless" || mode === "stateful") {
    return mode;
  }

  throw new Error(
    'Invalid MCP_HTTP_MODE "' + mode + '". Expected "stateless" or "stateful".',
  );
};

export const config = {
  AUTH_TOKEN_PATH,
  TODOS_FILE_PATH,
  SCOPES: [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.file",
  ],
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  APP_NAME: pkg.name,
  APP_VERSION: pkg.version,
  MCP_HOST,
  MCP_HTTP_MODE: parseHttpMode(MCP_HTTP_MODE),
  MCP_PATH: parseMcpPath(MCP_PATH),
  MCP_PORT: parseMcpPort(MCP_PORT),
  MCP_TRANSPORT: parseMcpTransport(MCP_TRANSPORT),
  STORAGE_MODE,
};
