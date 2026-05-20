import fs from "node:fs";
import path from "node:path";
import { inject, injectable } from "inversify";
import { google } from "googleapis";

import type { IGoogleAuthService, IGoogleDriveService, ITodoService } from "../contracts";
import { ServiceIdentifiers, TodoStatus, type Todo, type TodoInput } from "../types";
import { config } from "../config";

const HEADERS = ["id", "text", "status", "comment", "reminderTime"];
const SHEET_RANGE = "Sheet1";

@injectable()
export class TodoService implements ITodoService {
  constructor(
    @inject(ServiceIdentifiers.GoogleAuthService)
    private readonly authService: IGoogleAuthService,
    @inject(ServiceIdentifiers.GoogleDriveService)
    private readonly driveService: IGoogleDriveService,
  ) {}

  // ─── Local storage ───────────────────────────────────────────────────────────

  private readTodos(): Todo[] {
    if (!fs.existsSync(config.TODOS_FILE_PATH)) return [];
    const raw = fs.readFileSync(config.TODOS_FILE_PATH, "utf-8");
    const todos = JSON.parse(raw) as Todo[];
    return todos.map((t) => ({
      ...t,
      reminderTime: t.reminderTime ? new Date(t.reminderTime) : undefined,
    }));
  }

  private writeTodos(todos: Todo[]): void {
    fs.mkdirSync(path.dirname(config.TODOS_FILE_PATH), { recursive: true });
    fs.writeFileSync(config.TODOS_FILE_PATH, JSON.stringify(todos, null, 2));
  }

  // ─── Google Sheets ───────────────────────────────────────────────────────────

  private async readFromSheets(): Promise<Todo[]> {
    const client = await this.authService.getClient();
    const sheets = google.sheets({ version: "v4", auth: client });
    const sheetId = await this.driveService.getSheetId();

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: SHEET_RANGE,
    });

    const rows = res.data.values ?? [];
    if (rows.length <= 1) return [];

    return rows.slice(1).map((row) => ({
      id: row[0],
      text: row[1],
      status: row[2] as TodoStatus,
      comment: row[3] || undefined,
      reminderTime: row[4] ? new Date(row[4]) : undefined,
    }));
  }

  private async writeToSheets(todos: Todo[]): Promise<void> {
    const client = await this.authService.getClient();
    const sheets = google.sheets({ version: "v4", auth: client });
    const sheetId = await this.driveService.getSheetId();

    const rows = [
      HEADERS,
      ...todos.map((t) => [
        t.id,
        t.text,
        t.status,
        t.comment ?? "",
        t.reminderTime?.toISOString() ?? "",
      ]),
    ];

    await sheets.spreadsheets.values.clear({
      spreadsheetId: sheetId,
      range: SHEET_RANGE,
    });

    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: "A1",
      valueInputOption: "RAW",
      requestBody: { values: rows },
    });
  }

  // ─── ITodoService ────────────────────────────────────────────────────────────

  async getTodos(): Promise<Todo[]> {
    if (config.STORAGE_MODE === "google") return this.readFromSheets();
    return this.readTodos();
  }

  async addTodo(todo: TodoInput): Promise<boolean> {
    if (!todo.text) return false;
    const newTodo: Todo = {
      id: Date.now().toString(),
      text: todo.text,
      comment: todo.comment,
      status: TodoStatus.Pending,
      ...(todo.reminderTime ? { reminderTime: new Date(todo.reminderTime) } : {}),
    };

    if (config.STORAGE_MODE === "google") {
      const todos = await this.readFromSheets();
      todos.push(newTodo);
      await this.writeToSheets(todos);
      return true;
    }

    const todos = this.readTodos();
    todos.push(newTodo);
    this.writeTodos(todos);
    return true;
  }

  async removeTodo(id: string): Promise<boolean> {
    if (config.STORAGE_MODE === "google") {
      const todos = await this.readFromSheets();
      const index = todos.findIndex((t) => t.id === id);
      if (index === -1) return false;
      todos.splice(index, 1);
      await this.writeToSheets(todos);
      return true;
    }

    const todos = this.readTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) return false;
    todos.splice(index, 1);
    this.writeTodos(todos);
    return true;
  }

  async updateTodo(id: string, newTodo: TodoInput): Promise<boolean> {
    if (config.STORAGE_MODE === "google") {
      const todos = await this.readFromSheets();
      const todo = todos.find((t) => t.id === id);
      if (!todo) return false;
      todo.text = newTodo.text;
      todo.comment = newTodo.comment;
      todo.reminderTime = newTodo.reminderTime ? new Date(newTodo.reminderTime) : undefined;
      await this.writeToSheets(todos);
      return true;
    }

    const todos = this.readTodos();
    const todo = todos.find((t) => t.id === id);
    if (!todo) return false;
    todo.text = newTodo.text;
    todo.comment = newTodo.comment;
    todo.reminderTime = newTodo.reminderTime ? new Date(newTodo.reminderTime) : undefined;
    this.writeTodos(todos);
    return true;
  }

  async updateTodoStatus(id: string, status: TodoStatus): Promise<boolean> {
    if (config.STORAGE_MODE === "google") {
      const todos = await this.readFromSheets();
      const todo = todos.find((t) => t.id === id);
      if (!todo) return false;
      todo.status = status;
      await this.writeToSheets(todos);
      return true;
    }

    const todos = this.readTodos();
    const todo = todos.find((t) => t.id === id);
    if (!todo) return false;
    todo.status = status;
    this.writeTodos(todos);
    return true;
  }
}
