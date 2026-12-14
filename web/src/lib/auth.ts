import { cookies } from 'next/headers';

export const AUTH_COOKIE = 'jr_token';

export async function getToken() {
  return (await cookies()).get(AUTH_COOKIE)?.value ?? null;
}

export async function setToken(jwt: string) {
  (await cookies()).set(AUTH_COOKIE, jwt, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearToken() {
  (await cookies()).delete(AUTH_COOKIE);
}
