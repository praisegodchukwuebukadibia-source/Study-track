# Connect Scholars Track to Supabase

1. Sign in to Supabase with the account that owns the project and create or select a project.
2. In **Project Settings → API**, copy the **Project URL** and **publishable key** (the `sb_publishable_...` key).
3. Put them in the root `.env` using the names from `.env.example`. Do not put a `service_role` or `sb_secret_...` key in this Vite app.
4. Open **SQL Editor** in that same project and run `supabase/schema.sql`.
5. In **Authentication → URL Configuration**, add the app URL to the allowed redirect URLs. For local desktop development use `http://localhost:5174/**`; for phone testing, add the phone-accessible dev origin that Vite prints, such as `http://<computer-lan-ip>:5175/**`.
6. Restart the Vite dev server after changing `.env`.

## Google sign-in

Social sign-in runs through Supabase Auth. Open **Authentication → Providers** in the Supabase dashboard and enable Google. Create a Google OAuth app in Google Cloud Console and copy its client ID and client secret into the Supabase Google provider settings. Do not put the Google client secret in this app's `.env` or frontend code.

Use the Supabase callback URL shown in the provider settings as the OAuth redirect/callback URL in Google Cloud Console. It has this form: `https://<project-ref>.supabase.co/auth/v1/callback`. In Supabase **Authentication → URL Configuration**, set the Site URL to your deployed app and add the local and deployed app origins to the allowed redirect URLs, for example `http://localhost:5174/**` and `https://<your-vercel-project>.vercel.app/**`.

The app sends users back to the app origin after Supabase completes OAuth.

When the two Vite variables are present, email/password authentication uses Supabase Auth and the study plan is stored in `public.student_study_plans`. Row Level Security policies restrict each plan to the signed-in Supabase user. Without those variables, the app keeps its existing browser-local demo accounts and storage.

The Supabase project URL and publishable key are project connection details, not account passwords. Never share your Supabase password, database password, `service_role` key, or `sb_secret_...` key in chat or frontend code.

## Netlify deployment

This project includes `netlify.toml`, which builds with `npm run build`, publishes `dist`, and sends app routes to the React entry page.

For a Git-connected Netlify site, import this repository; Netlify reads the build settings from `netlify.toml`. For a manual deploy, run `npm run build` locally and upload the generated `dist` folder (not the project root or source `index.html`).

To enable real Supabase accounts and cloud sync on the published site, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under the Netlify site's environment variables, then redeploy. Add the deployed `https://<your-site>.netlify.app/**` address to Supabase Authentication's allowed redirect URLs. The `VITE_` variables are included in frontend code at build time, so only use the Supabase publishable key there; never use a secret/service-role key.

## Vercel deployment

Push the repository to GitHub, GitLab, or Bitbucket, then import it in Vercel. Vercel detects Vite and uses `npm run build` with `dist` output. The included `vercel.json` sends app routes back to `index.html` for React routing.

In the Vercel project, open **Settings → Environment Variables** and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production, Preview, and Development as appropriate. Redeploy after adding or changing variables. In Supabase, add `https://<your-vercel-project>.vercel.app/**` and your custom domain if applicable under **Authentication → URL Configuration**, then set the same deployed app origin as the Site URL.
