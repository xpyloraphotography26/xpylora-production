# Security Checklist — XPYLORA PRODUCTION

Before opening the live Admin Studio or Private Client Albums to real clients:

- [ ] Run `supabase/migrations/001_initial_schema.sql` and confirm **RLS is enabled** on every table.
- [ ] Verify `anon` cannot read `bookings`, `payments`, `quotes`, `albums`, `team_access`, or `audit_log`.
- [ ] Verify `portfolio-public` contains public media only; `inquiry-files` and `client-albums` remain strictly **Private**.
- [ ] Never commit `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or plaintext client PINs to GitHub.
- [ ] Configure Cloudflare Turnstile keys and rate limits before enabling public anonymous uploads.
- [ ] Complete PBKDF2/Argon2id verification in `functions/api/album/session.ts` and test negative cases (wrong PIN, expired album, revoked album, cross-album access) before launching private client albums.
- [ ] Because Supabase Free includes **1 GB Storage** and **5 GB egress**, keep client albums at **7–14 days** and manually delete expired album objects to reclaim storage.
