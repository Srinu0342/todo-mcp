import { injectable } from "inversify";
import fs from "node:fs";
import path from "node:path";
import type { OAuth2Client, Credentials } from "google-auth-library";
import { google } from "googleapis";

import type { IGoogleAuthService } from "../contracts";
import { config } from "../config";

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expiry_date?: number;
  token_type?: string;
  scope?: string;
};

@injectable()
class GoogleAuthService implements IGoogleAuthService {
  private oAuth2Client: OAuth2Client | null = null;

  async runOAuthFlow(): Promise<void> {
    const response = await fetch("https://oauth2.googleapis.com/device/code", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.GOOGLE_CLIENT_ID,
        scope: config.SCOPES.join(" "),
      }),
    });

    const deviceCode = await response.json() as {
      device_code?: string;
      user_code?: string;
      verification_url?: string;
      interval?: number;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (deviceCode.error || !deviceCode.device_code) {
      throw new Error(`Failed to get device code: ${deviceCode.error} — ${deviceCode.error_description}`);
    }

    console.error(`\nOpen this URL in your browser: ${deviceCode.verification_url}`);
    console.error(`Enter this code: ${deviceCode.user_code}\n`);

    const token = await this.pollForToken(deviceCode.device_code, deviceCode.interval ?? 5);

    fs.mkdirSync(path.dirname(config.AUTH_TOKEN_PATH), { recursive: true });
    fs.writeFileSync(config.AUTH_TOKEN_PATH, JSON.stringify(token));

    this.oAuth2Client = new google.auth.OAuth2(config.GOOGLE_CLIENT_ID, config.GOOGLE_CLIENT_SECRET);
    this.oAuth2Client.setCredentials(token);
    this.oAuth2Client.on("tokens", (tokens) => this.saveUpdatedTokens(tokens));
  }

  private async pollForToken(deviceCode: string, interval: number): Promise<TokenResponse> {
    while (true) {
      await new Promise((resolve) => setTimeout(resolve, interval * 1000));

      const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: config.GOOGLE_CLIENT_ID,
          client_secret: config.GOOGLE_CLIENT_SECRET,
          device_code: deviceCode,
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        }),
      });

      const data = await res.json() as { error?: string } & TokenResponse;

      if (data.access_token) return data;
      if (data.error === "access_denied") throw new Error("User denied access.");
      if (data.error !== "authorization_pending" && data.error !== "slow_down") {
        console.error("OAuth error:", data);

        throw new Error(`OAuth error: ${data.error}`);
      }
    }
  }

  private saveUpdatedTokens(tokens: Credentials): void {
    try {
      const existing = JSON.parse(fs.readFileSync(config.AUTH_TOKEN_PATH, "utf-8"));
      fs.writeFileSync(config.AUTH_TOKEN_PATH, JSON.stringify({ ...existing, ...tokens }));
    } catch {
      console.warn("Failed to update token file with new tokens.");
    }
  }

  getClient(): Promise<OAuth2Client> {
    if (!this.oAuth2Client) throw new Error("Not authenticated. Call authenticate() first.");
    return Promise.resolve(this.oAuth2Client);
  }

  async authenticate(): Promise<void> {
    const tokenExists = fs.existsSync(config.AUTH_TOKEN_PATH);

    if (tokenExists) {
      console.info("Token found. Loading credentials.");
      const token: TokenResponse = JSON.parse(fs.readFileSync(config.AUTH_TOKEN_PATH, "utf-8"));
      this.oAuth2Client = new google.auth.OAuth2(config.GOOGLE_CLIENT_ID, config.GOOGLE_CLIENT_SECRET);
      this.oAuth2Client.setCredentials(token);
      this.oAuth2Client.on("tokens", (tokens) => this.saveUpdatedTokens(tokens));
    } else {
      console.error("No token found. Starting authentication process.");
      await this.runOAuthFlow();
    }
  }

  getToken(): Promise<string> {
    if (!this.oAuth2Client) throw new Error("Not authenticated.");
    return Promise.resolve(this.oAuth2Client.credentials.access_token ?? "");
  }
}

export { GoogleAuthService };
