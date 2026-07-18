import { randomUUID } from "node:crypto";

import { inject, injectable } from "inversify";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";

import type { IMCPService, ITodoService } from "../contracts";
import { ServiceIdentifiers } from "../types";
import { MCPTransport } from "../types";
import { config } from "../config";
import { tools } from "../tools";
import { prompts } from "../prompts";

@injectable()
class MCPService implements IMCPService {
  constructor(
    @inject(ServiceIdentifiers.TodoService)
    private readonly todoService: ITodoService,
  ) {}

  async start(): Promise<void> {
    if (config.MCP_TRANSPORT === MCPTransport.Http) {
      await this.startHttp();
      return;
    }

    await this.startStdio();
  }

  private createServer(): McpServer {
    const server = new McpServer({
      name: config.APP_NAME,
      version: config.APP_VERSION,
    });

    tools.forEach((tool) => {
      server.registerTool(
        tool.name,
        {
          description: tool.description,
          inputSchema: tool.inputSchema,
          outputSchema: tool.outputSchema,
        },
        (args: Record<string, unknown>) => tool.handler(this.todoService, args),
      );
    });

    prompts.forEach((prompt) => {
      server.registerPrompt(
        prompt.name,
        {
          description: prompt.description,
          ...(prompt.arguments ? { arguments: prompt.arguments } : {}),
        },
        (args: Record<string, string>) =>
          prompt.handler(this.todoService, args),
      );
    });

    return server;
  }

  private async startStdio(): Promise<void> {
    const server = this.createServer();
    const transport = new StdioServerTransport();

    await server.connect(transport);
  }

  private async startHttp(): Promise<void> {
    if (config.MCP_HTTP_MODE === "stateful") {
      await this.startStatefulHttp();
      return;
    }

    await this.startStatelessHttp();
  }

  private async startStatelessHttp(): Promise<void> {
    this.serveHttp(async (request) => {
      if (request.method !== "POST") {
        return this.jsonRpcError(
          "Method not allowed in stateless HTTP mode.",
          405,
        );
      }

      const transport = new WebStandardStreamableHTTPServerTransport({
        enableJsonResponse: true,
        sessionIdGenerator: undefined,
      });
      const server = this.createServer();

      await server.connect(transport);

      try {
        return await transport.handleRequest(request);
      } finally {
        await transport.close();
        await server.close();
      }
    });
  }

  private async startStatefulHttp(): Promise<void> {
    const transports = new Map<
      string,
      { server: McpServer; transport: WebStandardStreamableHTTPServerTransport }
    >();

    this.serveHttp(async (request) => {
      if (request.method === "GET" || request.method === "DELETE") {
        const sessionId = request.headers.get("mcp-session-id");
        const session = sessionId ? transports.get(sessionId) : undefined;

        if (!session) {
          return this.jsonRpcError("Session not found.", 404);
        }

        const response = await session.transport.handleRequest(request);

        if (request.method === "DELETE") {
          transports.delete(sessionId!);
          await session.transport.close();
          await session.server.close();
        }

        return response;
      }

      const parsedBody = await request
        .clone()
        .json()
        .catch(() => undefined);
      const sessionId = request.headers.get("mcp-session-id");

      if (sessionId) {
        const session = transports.get(sessionId);

        if (!session) {
          return this.jsonRpcError("Session not found.", 404);
        }

        return session.transport.handleRequest(request, { parsedBody });
      }

      if (!isInitializeRequest(parsedBody)) {
        return this.jsonRpcError("Missing mcp-session-id header.", 400);
      }

      let initializedSessionId: string | undefined;
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (newSessionId) => {
          initializedSessionId = newSessionId;
        },
      });
      const server = this.createServer();

      await server.connect(transport);
      const response = await transport.handleRequest(request, { parsedBody });

      if (initializedSessionId) {
        transports.set(initializedSessionId, { server, transport });
      }

      return response;
    });
  }

  private serveHttp(
    handleMcpRequest: (request: Request) => Promise<Response>,
  ): void {
    const endpoint = `http://${config.MCP_HOST}:${config.MCP_PORT}${config.MCP_PATH}`;

    Bun.serve({
      hostname: config.MCP_HOST,
      port: config.MCP_PORT,
      fetch: async (request) => {
        const url = new URL(request.url);

        if (request.method === "OPTIONS") {
          return this.withCors(new Response(null, { status: 204 }));
        }

        if (url.pathname === "/health") {
          return this.withCors(Response.json({ status: "ok" }));
        }

        if (url.pathname !== config.MCP_PATH) {
          return this.withCors(new Response("Not found", { status: 404 }));
        }

        try {
          const response = await handleMcpRequest(request);
          return this.withCors(response);
        } catch (error) {
          console.error("Error handling MCP HTTP request:", error);
          return this.withCors(
            this.jsonRpcError("Internal server error.", 500),
          );
        }
      },
    });

    console.log(`MCP HTTP server listening at ${endpoint}`);
    console.log(
      `Health check available at http://${config.MCP_HOST}:${config.MCP_PORT}/health`,
    );
  }

  private withCors(response: Response): Response {
    const headers = new Headers(response.headers);

    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Last-Event-ID, mcp-protocol-version, mcp-session-id",
    );
    headers.set(
      "Access-Control-Expose-Headers",
      "mcp-protocol-version, mcp-session-id",
    );

    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  }

  private jsonRpcError(message: string, status: number): Response {
    return Response.json(
      {
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message,
        },
        id: null,
      },
      { status },
    );
  }
}

export { MCPService };
