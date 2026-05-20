import type { Todo, TodoInput, TodoStatus } from "../types";

export interface ITodoService {
  getTodos(): Promise<Todo[]>;
  addTodo(todo: TodoInput): Promise<boolean>;
  removeTodo(id: string): Promise<boolean>;
  updateTodo(id: string, newTodo: TodoInput): Promise<boolean>;
  updateTodoStatus(id: string, status: TodoStatus): Promise<boolean>;
}
