import { z } from "zod";
import type { ZodRawShape } from "zod";

export type ToolDefinition<T extends ZodRawShape, K extends ZodRawShape> = {
  name: string;
  description: string;
  inputSchema: T;
  outputSchema: K;
  handler: (
    service: any,
    args: z.infer<z.ZodObject<T>>,
  ) => Promise<{ structuredContent: z.infer<z.ZodObject<K>>, content: { type: "text"; text: string }[] }>;
};
