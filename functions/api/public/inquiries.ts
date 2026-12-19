// Cloudflare Pages Function: POST /api/public/inquiries
// Validates payload, verifies Turnstile (when configured), and inserts with service-role server secret.

export async function onRequestPost(context: { request: Request; env: Record<string, string> }) {
  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    const name = String(body.client_name || '').trim();
    const phone = String(body.phone || '').trim();
    const eventDate = String(body.event_date || '').trim();
    const location = String(body.location || '').trim();

    if (!name || !phone || !eventDate || !location) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Optional Turnstile verification
    const turnstileSecret = context.env.TURNSTILE_SECRET_KEY;
    if (turnstileSecret) {
      const token = String(body.turnstile_token || '');
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: turnstileSecret, response: token }),
      });
      const verify = (await verifyRes.json()) as { success?: boolean };
      if (!verify.success) {
        return Response.json({ error: 'Anti-abuse verification failed' }, { status: 403 });
      }
    }

    const supabaseUrl = context.env.VITE_SUPABASE_URL;
    const serviceKey = context.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      return Response.json({ error: 'Backend secrets not configured' }, { status: 503 });
    }

    const refCode = `XPY-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const insertRes = await fetch(`${supabaseUrl}/rest/v1/bookings`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        reference_code: refCode,
        client_name: name,
        phone,
        email: body.email || null,
        event_type: String(body.event_type || 'General Event'),
        event_date: eventDate,
        start_time: String(body.start_time || 'TBD'),
        duration: String(body.duration || 'Full Day'),
        location,
        venue_type: String(body.venue_type || ''),
        guest_count: String(body.guest_count || ''),
        services: Array.isArray(body.services) ? body.services : [],
        notes: String(body.notes || ''),
        status: 'new',
      }),
    });

    if (!insertRes.ok) {
      return Response.json({ error: 'Could not save inquiry' }, { status: 502 });
    }

    return Response.json({ ok: true, reference_code: refCode }, { status: 201 });
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
}
