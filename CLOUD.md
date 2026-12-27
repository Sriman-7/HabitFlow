# HabitFlow Cloud setup

The optional cloud mode uses a Supabase project you control plus static hosting. The repository contains configuration templates rather than production credentials. Do not point this source export at the original production database.

1. Create your own Supabase project; apply the SQL migrations in `supabase/migrations/` in order against a fresh database. Review the username migration and provision a unique username for users at signup. Existing databases require a separate migration plan.
2. Deploy the `username-login` and `reminders` Edge Functions. Set `HABITFLOW_ORIGIN` to your actual web origin in the function environment. Supabase-provided server-side URL, service-role key and anon key must remain inside the function environment; never include service-role credentials in a frontend build.
3. Copy `.env.cloud.example` to `.env.cloud.local` and set your Supabase URL and public publishable key. Configure the Supabase authentication site URL and allowed email-confirmation/recovery redirect URL for your own web origin.
4. Run `npm run cloud` and host the resulting `cloud-dist/` directory using a static host. Do not deploy the entire source folder, SQLite database, or environment files.
5. For Web Push, inspect `supabase/schedule.sql`, replace the example project reference with your own, and review before applying. The SQL uses pg_cron/pg_net to call the reminders function. Its single-use ticks expire in two minutes; the signing keys are generated on first dispatch and the private key stays server-side. Enable notifications from the application settings on supported browsers.
6. For a Windows cloud client, run `npm run cloud-desktop`, then launch the packaged executable with the `HABITFLOW_CLOUD_URL` environment variable set to your HTTPS site origin. Do not include a path. The placeholder origin in this export is intentionally nonfunctional.

## Notes

Local and cloud accounts are independent. Cloud mode requires internet access. Revision checks prevent silently overwriting newer changes; non-conflicting edits may merge, and conflicts require review. Browser Web Push may continue after a tab closes but not necessarily if the browser or operating system is terminated. The cloud desktop app closes to the tray; quit from the tray to stop it. Double delivery can occur if both desktop and browser reminders are enabled.

Run `node cloud-test.mjs` for local PostgreSQL isolation, merge and reminder checks. Deployment, real-device login and live notification tests require a disposable test account and your own configured service. Do not test against real user accounts.
