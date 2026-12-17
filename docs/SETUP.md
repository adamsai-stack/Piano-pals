# One-time setup (Adam, about 15 minutes)

## 1. Create the GitHub repo (3 min)

1. Open **https://github.com/new**
2. Repository name: `piano-pals`
3. **Public** (free branch protection; no kid names, photos or recordings ever go in it, see A-005).
4. Tick **Add a README file**. This creates `main`, so Claude can open the first change as a PR instead of
   pushing to `main`.
5. Leave .gitignore and license as "None". Click **Create repository**.
6. Tell Claude: "repo is `<your-github-name>/piano-pals`". Claude adds it to the session, pushes the branch
   `chore/bootstrap` and opens PR #1.

## 2. Protect `main` (2 min, after PR #1's CI has run once)

Settings → Branches → **Add classic branch protection rule** → Branch name pattern `main`:

- Require a pull request before merging
- Require status checks to pass → search for and tick **check**
- Do not allow bypassing the above settings (optional)

Settings → General → Pull Requests: tick only **Allow squash merging**.

## 3. Connect Cloudflare (5 min)

Cloudflare now creates new projects as **Workers** (the old "Pages" screen with "build output directory" and
"production branch" is gone for most accounts). The repo has a `wrangler.jsonc` that tells Cloudflare what to serve,
so the Workers flow needs no settings changes.

1. Open **https://dash.cloudflare.com** (free plan) → **Workers & Pages** → **Create application**.
2. Choose **Import a repository** (Continue with GitHub). Allow access to `piano-pals` only. Pick `piano-pals`.
3. On "Set up your application", keep the defaults:
   - Project name: `piano-pals`
   - Build command: **leave empty**
   - Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: `npx wrangler versions upload` (keep "Builds for non-production branches" on)
   - Path: `/`
4. **Create and deploy**. The production branch is the repo's default branch, `main` (Settings → Build → Branch
   control, if you ever need to check).
5. The first build of `main` **fails** until PR #1 is merged, because `main` only has the README. That's expected.
6. Every PR gets a **preview URL**: Cloudflare adds it to the PR's checks (click "Details" on the Cloudflare
   check), or find it under the project → Deployments. After PR #1 is merged, the live URL is
   `https://piano-pals.<your-subdomain>.workers.dev`.

## 4. Put Phase 0 on her iPad (2 min)

1. On the iPad, open the **live URL** (after PR #1 is merged) or PR #1's preview URL in Safari, and add `/phase0/` to the end.
2. Share → **Add to Home Screen** → Add.
3. Open it from the Home Screen icon and work through the checks (see PHASE0-FINDINGS.md).

When PR #1 is merged, re-add the icon from the live URL instead.
