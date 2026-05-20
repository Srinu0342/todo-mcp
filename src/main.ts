import 'reflect-metadata';

import type { IGoogleAuthService, IGoogleDriveService, IMCPService } from './contracts';
import { container } from './providers';
import { ServiceIdentifiers } from './types';
import { config } from './config';

const main = async () => {
  if (config.STORAGE_MODE === 'google') {
    const authService = container.get<IGoogleAuthService>(ServiceIdentifiers.GoogleAuthService);
    await authService.authenticate();

    const driveService = container.get<IGoogleDriveService>(ServiceIdentifiers.GoogleDriveService);
    await driveService.getSheetId();
  }

  const mcpService = container.get<IMCPService>(ServiceIdentifiers.MCPService);
  await mcpService.start();
};

await main().catch((error) => {
  console.error('An error occurred while starting the MCP:', error);
});
