# From an idea to people's phones

1. **Plan**: an issue on GitHub with "done when…" (the templates are ready).
2. **Build**: on a branch, never on `main`.
3. **Check**: GitHub runs the style check and every test on the pull request.
4. **Try**: Vercel makes a link for the branch. It shows «نسخة تجربة» and keeps everything on your device, so real people's data is never touched.
5. **Merge**: Vercel publishes the app, and Supabase runs the new database files.
6. **Server functions**: they are not published by merging. `supabase functions deploy <name> --no-verify-jwt`.
7. **Watch**: errors, bad answers and totals are on `#owner`.

## Stop merging when the tests fail (once)
GitHub → Settings → Branches → Add branch ruleset → target `main` → "Require status checks to pass" → choose **test** → Create.

## Open the owner's page (once)
Supabase → Table Editor → `app_owners` → Insert row → your user id (from Authentication → Users).

## Give the test copy a server of its own (optional)
1. Make a second free Supabase project, and run `supabase/schema.sql`, then every file in `supabase/migrations` in order.
2. Put its address and publishable key under `test` in `config.js`.

## If something breaks
- **App**: Vercel → Deployments → the last good one → Instant Rollback.
- **Database**: never edit a file that already ran; add a new number that corrects it.
