export interface IGoogleAuthService {
  authenticate(): Promise<void>;
  runOAuthFlow(): Promise<void>;
  getClient(): Promise<any>;
}
