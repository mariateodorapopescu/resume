import { isExpired } from './auth.service';

function token(payload: object): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.signature`;
}

describe('isExpired', () => {
  it('accepts a token that expires in the future', () => {
    expect(isExpired(token({ exp: Date.now() / 1000 + 600 }))).toBe(false);
  });
  it('rejects expired or malformed tokens', () => {
    expect(isExpired(token({ exp: Date.now() / 1000 - 1 }))).toBe(true);
    expect(isExpired('nu-e-token')).toBe(true);
  });
});
