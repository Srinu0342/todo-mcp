import z from "zod";
import { TodoStatus, type Todo, type ToolDefinition } from "../types";

export const tools: ToolDefinition<any, any>[] = [
  {
    name: "get_todos",
    description: "Fetch all todos",
    inputSchema: z.object({}),
    outputSchema: z.object({
      todos: z.array(
        z.object({
          id: z.string(),
          text: z.string(),
          status: z.enum(TodoStatus),
          comment: z.string().optional(),
          reminderTime: z.string().optional(),
        }),
      ),
    }),
    handler: async (service, _args) => {
      const todos = await service.getTodos();

      const serialized = todos.map((t: Todo) => ({
        ...t,
        reminderTime: t.reminderTime?.toISOString(),
      }));
      return {
        structuredContent: { todos: serialized },
        content: [{ type: "text" as const, text: JSON.stringify(serialized) }],
      };
    },
  },
  {
    name: "add_todo",
    description: "Add a new todo",
    inputSchema: z.object({
      text: z.string(),
      comment: z.string().optional(),
      reminderTime: z.string().optional(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
    }),
    handler: async (service, args) => {
      const success = await service.addTodo(args);
      return {
        structuredContent: { success },
        content: [
          {
            type: "text" as const,
            text: success ? "Todo added successfully." : "Failed to add todo.",
          },
        ],
      };
    },
  },
  {
    name: "update_todo_status",
    description: "Update the status of a todo",
    inputSchema: z.object({
      id: z.string(),
      status: z.enum(TodoStatus),
    }),
    outputSchema: z.object({
      success: z.boolean(),
    }),
    handler: async (service, args) => {
      const success = await service.updateTodoStatus(args.id, args.status);
      return {
        structuredContent: { success },
        content: [
          {
            type: "text" as const,
            text: success
              ? "Todo status updated successfully."
              : "Failed to update todo status.",
          },
        ],
      };
    },
  },
  {
    name: "remove_todo",
    description: "Remove a todo",
    inputSchema: z.object({
      id: z.string(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
    }),
    handler: async (service, args) => {
      const success = await service.removeTodo(args.id);
      return {
        structuredContent: { success },
        content: [
          {
            type: "text" as const,
            text: success
              ? "Todo removed successfully."
              : "Failed to remove todo.",
          },
        ],
      };
    },
  },
  {
    name: "update_todo",
    description: "Update a todo",
    inputSchema: z.object({
      id: z.string(),
      text: z.string(),
      comment: z.string().optional(),
      reminderTime: z.string().optional(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
    }),
    handler: async (service, args) => {
      const success = await service.updateTodo(args.id, {
        text: args.text,
        comment: args.comment,
        reminderTime: args.reminderTime,
      });
      return {
        structuredContent: { success },
        content: [
          {
            type: "text" as const,
            text: success
              ? "Todo updated successfully."
              : "Failed to update todo.",
          },
        ],
      };
    },
  },
];
