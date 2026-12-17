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

## 3. Connect Cloudflare Pages (7 min)

1. Open **https://dash.cloudflare.com/sign-up** (free plan) or log in.
2. **Workers & Pages** → **Create** → **Pages** tab → **Connect to Git** (or "Import an existing Git repository").
   If you only see Workers options, look for the link "Looking to deploy Pages? Get started".
3. Authorize GitHub for `piano-pals` only, pick the repo, **Begin setup**.
4. Production branch: `main`. Framework preset: **None**. Build command: leave **empty**. Build output directory:
   `/` (or leave empty).
5. **Save and Deploy**. Your live URL is `https://piano-pals-xxx.pages.dev`.
6. Every PR now gets its own preview URL, posted on the PR by Cloudflare.

## 4. Put Phase 0 on her iPad (2 min)

1. On the iPad, open the **preview link of PR #1** in Safari, add `/phase0/` if it isn't there.
2. Share → **Add to Home Screen** → Add.
3. Open it from the Home Screen icon and work through the checks (see PHASE0-FINDINGS.md).

When PR #1 is merged, re-add the icon from the live URL instead.
