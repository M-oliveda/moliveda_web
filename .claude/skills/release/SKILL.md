---
name: release
description: Walk the owner through a release (release/x.y.z branch, version bump, staging, pull request to main, production, back-merge into develop) and stop before every Git write for explicit approval.
argument-hint: "<x.y.z>"
arguments: version
disable-model-invocation: true
---

Prepare release `$version` following `MASTERPLAN.md` 10.7 and `AGENTS.md` Mandatory Rule 1. **Every Git write (branch push, commit, pull request, merge) needs the owner's explicit approval for that specific action in this conversation.** Approval of one step is not approval of the next. Show what will happen (branch, files, message or PR title and body) and wait. Never create tags: `deploy-prod.yml` creates `v$version` after the production smoke test. Never force-push, skip hooks or sign off unsigned commits.

1. **Check the inputs (read-only).**
   - `$version` is `MAJOR.MINOR.PATCH`, greater than `package.json`'s version, and `git ls-remote --tags origin "refs/tags/v$version"` finds nothing.
   - `git status` is clean, and `develop` is up to date with `origin/develop` (`git fetch`, then compare).
   - For the first production release: the domain is live (`docs/runbooks/domain-and-cloudflare.md`), because the deploy smoke-tests `https://moliveda.dev`. Ask the owner to confirm, and to run `infra/gcp/check.sh all` (an owner action).
2. **Branch.** Propose `git checkout -b release/$version develop`. Creating a local branch is not a Git write, but say what you are doing.
3. **Bump.** Run `docker compose run --rm web npm version $version --no-git-tag-version` (changes `package.json` and `package-lock.json` only). Update `MASTERPLAN.md` section 12 and the README status if this release closes a phase.
4. **Verify.** Run the `verify` skill (`npm run verify` in the container) and the Chromium end-to-end projects. Stop on any failure.
5. **Commit (approval).** Show the files and the message `:bookmark: Release $version`. Wait for approval, then commit (signed; if signing fails, stop and tell the owner).
6. **Push (approval).** Show `git push -u origin release/$version`, which deploys staging. After approval, push and tell the owner to check staging, including one real contact message when the contact flow changed.
7. **Pull request to main (approval).** Draft the title `Release $version` and a body that follows `.github/PULL_REQUEST_TEMPLATE.md` and lists what was verified. Show it and wait for approval before `gh pr create --base main --head release/$version`.
8. **Production.** The owner merges and approves the `production` environment. Then follow the run (`gh run watch` is read-only): the candidate smoke test, the traffic move, the public smoke test of `https://moliveda.dev`, then the tag and GitHub Release. If the run fails after traffic moved, point the owner to `docs/runbooks/rollback.md`.
9. **Back-merge (approval).** Draft a pull request from `main` into `develop` and wait for approval before creating it.

After each step, say what happened and what the next step needs from the owner.
