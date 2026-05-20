import type { TodoStatus } from './TodoStatus';

export type Todo = {
  id: string;
  text: string;
  status: TodoStatus;
  comment?: string;
  reminderTime?: Date;
};
