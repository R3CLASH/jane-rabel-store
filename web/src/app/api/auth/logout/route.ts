import { clearToken } from '@/lib/auth';

export async function POST() {
  await clearToken();
  return Response.json({ ok: true });
}
