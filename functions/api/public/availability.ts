// Cloudflare Pages Function: GET /api/public/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
// Returns ONLY { event_date, slot, status } — never private notes or client PII.

export async function onRequestGet(context: { request: Request; env: Record<string, string> }) {
  const url = new URL(context.request.url);
  const from = url.searchParams.get('from') || new Date().toISOString().slice(0, 10);
  const to = url.searchParams.get('to') || '';

  const supabaseUrl = context.env.VITE_SUPABASE_URL;
  const supabaseAnon = context.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnon) {
    return Response.json({ items: [], configured: false }, { status: 200 });
  }

  const query = new URLSearchParams({
    select: 'event_date,slot,status',
    event_date: `gte.${from}`,
    order: 'event_date.asc',
    limit: '100',
  });
  if (to) query.append('event_date', `lte.${to}`);

  const res = await fetch(`${supabaseUrl}/rest/v1/public_availability?${query.toString()}`, {
    headers: {
      apikey: supabaseAnon,
      Authorization: `Bearer ${supabaseAnon}`,
    },
  });

  if (!res.ok) {
    return Response.json({ error: 'Unable to load availability' }, { status: 502 });
  }
  const items = await res.json();
  return Response.json({ items, configured: true });
}
