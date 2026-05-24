import { inject, injectable } from "inversify";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import type { IMCPService, ITodoService } from "../contracts";
import { ServiceIdentifiers } from "../types";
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
    console.log("MCP Service started.");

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
        (args: Record<string, string>) => prompt.handler(this.todoService, args),
      );
    });

    const transport = new StdioServerTransport();

    await server.connect(transport);
  }
}

export { MCPService };
