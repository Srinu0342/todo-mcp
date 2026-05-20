import { inject, injectable } from "inversify";
import { google } from "googleapis";

import type { IGoogleAuthService, IGoogleDriveService } from "../contracts";
import { ServiceIdentifiers } from "../types";

const SHEET_NAME = "Todos MCP";

@injectable()
class GoogleDriveService implements IGoogleDriveService {
  private sheetId: string | null = null;

  constructor(
    @inject(ServiceIdentifiers.GoogleAuthService)
    private readonly authService: IGoogleAuthService,
  ) {}

  async getSheetId(): Promise<string> {
    if (this.sheetId) return this.sheetId;

    const client = await this.authService.getClient();
    const drive = google.drive({ version: "v3", auth: client });

    const res = await drive.files.list({
      q: `name='${SHEET_NAME}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
      fields: "files(id, name)",
    });

    const files = res.data.files ?? [];

    if (files.length > 0) {
      this.sheetId = files[0]?.id!;
    } else {
      const created = await drive.files.create({
        requestBody: {
          name: SHEET_NAME,
          mimeType: "application/vnd.google-apps.spreadsheet",
        },
        fields: "id",
      });
      this.sheetId = created.data.id!;
    }

    return this.sheetId;
  }
}

export { GoogleDriveService };
