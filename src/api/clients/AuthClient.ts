import { ApiClient } from '../ApiClient';
import { AuthFailureSchema, AuthTokenSchema } from '../schemas/booking';

export class AuthClient extends ApiClient {
  /** POST /auth → token. restful-booker answers 200 for success AND failure; the body decides. */
  async token(username: string, password: string): Promise<string> {
    const res = await this.request.post('/auth', { data: { username, password } });
    return (await this.parse(res, AuthTokenSchema)).token;
  }

  async expectBadCredentials(username: string, password: string): Promise<void> {
    const res = await this.request.post('/auth', { data: { username, password } });
    await this.parse(res, AuthFailureSchema);
  }
}
