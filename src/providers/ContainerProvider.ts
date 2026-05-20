import "reflect-metadata";

import { Container } from "inversify";

import { ServiceIdentifiers } from "../types/";
import type { IGoogleAuthService, IGoogleDriveService, IMCPService, ITodoService } from "../contracts";
import { GoogleAuthService, GoogleDriveService, MCPService, TodoService } from "../services";

const container = new Container();

container
  .bind<IGoogleAuthService>(ServiceIdentifiers.GoogleAuthService)
  .to(GoogleAuthService)
  .inSingletonScope();

container
  .bind<IGoogleDriveService>(ServiceIdentifiers.GoogleDriveService)
  .to(GoogleDriveService)
  .inSingletonScope();

container
  .bind<IMCPService>(ServiceIdentifiers.MCPService)
  .to(MCPService)
  .inSingletonScope();

container
  .bind<ITodoService>(ServiceIdentifiers.TodoService)
  .to(TodoService)
  .inSingletonScope();

export { container };
