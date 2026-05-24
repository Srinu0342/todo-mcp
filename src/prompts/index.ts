import type { ITodoService } from "../contracts";

export type PromptDefinition = {
  name: string;
  description: string;
  arguments?: { name: string; description: string; required?: boolean }[];
  handler: (
    service: ITodoService,
    args: Record<string, string>,
  ) => Promise<{
    messages: {
      role: "user" | "assistant";
      content: { type: "text"; text: string };
    }[];
  }>;
};

const contextLine = (context?: string) =>
  context ? `\nAdditional context from me: ${context}\n` : "";

export const prompts: PromptDefinition[] = [
  {
    name: "plan-my-day",
    description:
      "Prioritize pending todos and build a focused plan for today. Optionally describe your day (available hours, energy, constraints) in free text.",
    arguments: [
      {
        name: "context",
        description:
          'Anything relevant to planning your day — e.g. "I have 3 hours, low energy, need to focus on client work"',
        required: false,
      },
    ],
    handler: async (_service, args) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `You are helping me plan my day. I want a clear, realistic plan based on my current todos and any constraints I mention.
${contextLine(args.context)}
Start by calling the get_todos tool to fetch my current todos, then:
1. Identify the top 3 most important todos I should focus on today and explain why.
2. Flag anything that looks like it can be deferred without consequence.
3. Suggest a rough time-block schedule (e.g. "morning: X, afternoon: Y") if I gave you available hours.
4. If any todo is vague or missing detail, note it so I can clarify.

Be direct and opinionated — I want a real recommendation, not a list of options.`,
            },
          },
        ],
      };
    },
  },
  {
    name: "weekly-review",
    description:
      "Retrospective on the week — what got done, what stalled, and what to carry forward. Optionally add context about how the week felt.",
    arguments: [
      {
        name: "context",
        description:
          'Anything relevant to the review — e.g. "busy week, had two sick days, the big project got deprioritized"',
        required: false,
      },
    ],
    handler: async (_service, args) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `You are helping me do a weekly retrospective on my todos. I want an honest, useful review — not just a summary of what I can already see.
${contextLine(args.context)}
Start by calling the get_todos tool to fetch my current todos, then:
1. Give a one-paragraph narrative of the week — what got done, what didn't, and any patterns you notice.
2. Call out anything that has been stuck in "InProgress" or "Pending" too long and might need to be broken down or dropped.
3. Recommend the top 3 todos to carry into next week with a brief reason for each.
4. If something was completed but has a likely follow-up that is missing from the list, flag it.

Be specific and direct. I want insights, not a restatement of the data.`,
            },
          },
        ],
      };
    },
  },
  {
    name: "brain-dump",
    description:
      "Turn a freeform brain dump into structured todos. Write whatever is on your mind — tasks, worries, ideas, half-formed thoughts.",
    arguments: [
      {
        name: "context",
        description:
          'Your raw brain dump — write freely, e.g. "need to call the bank, finish that report, also want to learn Rust someday, dentist appointment?"',
        required: true,
      },
    ],
    handler: async (_service, args) => {
      const dump = args.context ?? "";
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `You are helping me convert a messy brain dump into clean, actionable todos.

Here is my brain dump:
${dump}

Do the following:
1. Extract every distinct task or action item, even vague ones.
2. For each item write a concise todo title (imperative verb, under 10 words) and an optional short comment if there is useful context to preserve.
3. Flag anything that is not actionable (vague worry, someday-maybe idea) and suggest either skipping it or rephrasing it as a concrete task.
4. Show me the extracted list and wait for my confirmation before creating anything.
5. Once I confirm, call the add_todo tool for each item — one call per todo.`,
            },
          },
        ],
      };
    },
  },
  {
    name: "overdue-check",
    description:
      "Review todos that are past their reminder time and decide what to do with each one. Optionally add context about your current situation.",
    arguments: [
      {
        name: "context",
        description:
          'Anything relevant — e.g. "I know about the report one, already handled it offline"',
        required: false,
      },
    ],
    handler: async (_service, args) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `You are helping me triage todos that are past their reminder time. The goal is to leave no item in limbo — every overdue todo should be acted on, rescheduled, or removed.
${contextLine(args.context)}
Start by calling the get_todos tool to fetch my todos, then filter for ones where reminderTime is in the past and status is not Completed.

For each overdue todo recommend one of:
- Complete it now — mark it using update_todo_status
- Reschedule — update the reminderTime using update_todo
- Remove — delete it using remove_todo

Present your recommendations first and wait for my confirmation, then apply each change using the appropriate tool.`,
            },
          },
        ],
      };
    },
  },
];
