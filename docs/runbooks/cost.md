# Cost

What runs and what it costs (`MASTERPLAN.md` 10.1 and 10.6). Each project already has a budget cap, and `infra/gcp/check.sh` verifies a budget covers it.

| Item                 | Setting                                                                                                                    | Cost driver                                                                                                                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Development, staging | `min 0`, `max 2`; gate 1 vCPU / 128 MiB + app 1 vCPU / 512 MiB                                                             | Billed only while handling requests (scale to zero)                                                                                                                                                                                                    |
| Previews             | `min 0`, `max 1`, one service per open pull request                                                                        | Same. Deleted when the pull request closes, and weekly if older than 14 days                                                                                                                                                                           |
| Production           | `min 1`, `max 3`, app only, 1 vCPU / 512 MiB                                                                               | **One instance always warm** (from the first release, Phase 7)                                                                                                                                                                                         |
| Images               | Artifact Registry, one `moliveda-web` repository per project                                                               | Storage only (pulls in `us-central1` are free). Cleanup policies keep the newest 1 image outside production and 2 in production, about 500 MB in all; the billing account's free 0.5 GiB is shared with other projects, then about $0.10 per GiB-month |
| Logs                 | Cloud Logging                                                                                                              | Within the free tier at this traffic. The gate doesn't log probes                                                                                                                                                                                      |
| Edge                 | Cloudflare free plan                                                                                                       | Free                                                                                                                                                                                                                                                   |
| Monitoring           | Production only: 2 uptime checks every 5 minutes from 3 regions, 2 SLOs, 4 alert policies, 1 log-based metric, 1 dashboard | About 52,000 uptime check runs a month, plus small metric volumes. Check the current Cloud Monitoring pricing (uptime checks, alerting conditions) before adding more; `infra/gcp/monitoring.sh` creates only what `monitoring/` lists                 |

Not used, so not paid for: Secret Manager, load balancers.

To see what the images use: `gcloud artifacts repositories list --project <id> --format='table(name.basename(),sizeBytes)'`. If one grows, check `infra/gcp/check.sh <env>` for cleanup policy drift (dry run on, or old policy names).

## Keeping it low

- Close stale pull requests: each open one keeps a preview service. It costs nothing while idle, but it still counts toward the project's service quota.
- If a budget alert fires, list the services in each project (`gcloud run services list --project <id> --region us-central1`) and look for an unexpected `min-instances` or a preview that wasn't deleted.
- Production's `min-instances 1` is a deliberate choice (D23). Changing it means editing `ENVIRONMENT_SETTINGS` in `scripts/deploy/deploy-plan.ts` and the plan.
