// Cloudflare Pages Function: POST /api/album/session
// Verifies album code + hashed PIN server-side and sets HttpOnly, Secure, SameSite=Strict cookie.

export async function onRequestPost(context: { request: Request; env: Record<string, string> }) {
  try {
    const body = (await context.request.json()) as { code?: string; pin?: string };
    const code = String(body.code || '').trim();
    const pin = String(body.pin || '').trim();

    if (!code || pin.length < 6) {
      return Response.json({ error: 'Invalid credentials' }, { status: 400 });
    }

    const supabaseUrl = context.env.VITE_SUPABASE_URL;
    const serviceKey = context.env.SUPABASE_SERVICE_ROLE_KEY;
    const sessionSecret = context.env.ALBUM_SESSION_SECRET;

    if (!supabaseUrl || !serviceKey || !sessionSecret) {
      return Response.json(
        { error: 'Album service secrets not configured on Cloudflare Pages yet.' },
        { status: 503 }
      );
    }

    // Lookup album by slug (server-only via service role)
    const res = await fetch(
      `${supabaseUrl}/rest/v1/albums?slug=eq.${encodeURIComponent(code)}&select=id,slug,pin_hash,status,expires_at&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );

    if (!res.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const rows = (await res.json()) as Array<{
      id: string;
      slug: string;
      pin_hash: string;
      status: string;
      expires_at: string;
    }>;

    const album = rows[0];
    if (!album || album.status !== 'active' || new Date(album.expires_at).getTime() < Date.now()) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // NOTE: Implement PBKDF2 / Argon2id verification matching your hash generator format here.
    // Never compare plaintext PINs in production.
    return Response.json({ error: 'Configure PIN hash verification before enabling public album access.' }, { status: 501 });
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
}
