// @vitest-environment node
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  chmodSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

// bootstrap.sh and check.sh run under `sh` against a fake gcloud (test/gcloud) that keeps its
// state in files, so the tests see what a second run, or a check after a bootstrap, would see.

const GCP_DIR = import.meta.dirname;
const STUB_DIR = join(GCP_DIR, "test");
const NUMBER = "123456789012";
const REPOSITORY = "M-oliveda/moliveda_web";
const DEV_PROJECT = "moliveda-gcloudprojects-dev";
const PROD_PROJECT = "moliveda-gcloudprojects-prod";
const SHARED_DEPLOYER = `deployer@${DEV_PROJECT}.iam.gserviceaccount.com`;
const PROD_DEPLOYER = `moliveda-web-deployer@${PROD_PROJECT}.iam.gserviceaccount.com`;
const PROVIDER_JSON = JSON.stringify({
  attributeMapping: {
    "google.subject": "assertion.sub",
    "attribute.repository": "assertion.repository",
    "attribute.repository_owner": "assertion.repository_owner",
  },
  attributeCondition: "assertion.repository_owner == 'M-oliveda'",
});
// Matches gcloud subcommands, and Monitoring API calls (`curl <METHOD>`), that change something.
// `services list --enabled` must not match.
const MUTATING =
  /(^| )(create|enable|update|delete|add-iam-policy-binding|remove-iam-policy-binding|set-iam-policy|set-cleanup-policies|delete-cleanup-policies|deploy|replace|POST|PATCH|DELETE)( |$)/;
const ALERT_EMAIL = "owner-alerts@example.com";
const READY_MAPPING =
  "Ready\tTrue\nCertificateProvisioned\tTrue\nDomainRoutable\tTrue\n";

interface IRunResult {
  readonly status: number | null;
  readonly output: string;
}

let state: string;
let log: string;

function seed(file: string, content: string): void {
  writeFileSync(join(state, file), content);
}

/** The project before any bootstrap: billing, a budget and the shared identity resources. */
function seedProject(): void {
  seed("number", `${NUMBER}\n`);
  seed("billing", "True\tbillingAccounts/000000-000000-000000\n");
  seed("budgets", `projects/${NUMBER};projects/999\n`);
  seed("provider.json", PROVIDER_JSON);
  seed("pools", "github\n");
  seed("providers", "github-actions\n");
  seed("apis", "run.googleapis.com\n");
  seed("sas", `${SHARED_DEPLOYER}\n`);
  seed(
    "policy-project",
    `roles/run.admin\tserviceAccount:${SHARED_DEPLOYER}\n` +
      `roles/artifactregistry.writer\tserviceAccount:${SHARED_DEPLOYER}\n`
  );
}

function run(
  script: string,
  args: readonly string[],
  env: Record<string, string> = {},
  dir: string = GCP_DIR
): IRunResult {
  const result = spawnSync("sh", [join(dir, script), ...args], {
    encoding: "utf8",
    env: {
      NODE_ENV: "test",
      PATH: `${STUB_DIR}:${process.env.PATH ?? ""}`,
      STUB_STATE: state,
      STUB_LOG: log,
      WIF_POOL: "github",
      WIF_PROVIDER: "github-actions",
      SHARED_DEPLOYER_SA: SHARED_DEPLOYER,
      ...env,
    },
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

/**
 * Runs a copy of the scripts whose config.sh has no default names, as before the owner filled
 * them in, so the "names not configured" paths stay tested.
 */
function runUnconfigured(
  script: string,
  args: readonly string[],
  env: Record<string, string> = {}
): IRunResult {
  const dir = join(state, "unconfigured");
  cpSync(GCP_DIR, dir, {
    recursive: true,
    filter: (source) => !source.endsWith(".test.ts"),
  });
  const config = join(dir, "config.sh");
  writeFileSync(
    config,
    readFileSync(config, "utf8").replace(
      /\$\{(OVERRIDE_\w+):-[^}]+\}/g,
      "${$1:-}"
    )
  );
  return run(script, args, env, dir);
}

function calls(): string[] {
  return readFileSync(log, "utf8").split("\n").filter(Boolean);
}

function mutatingCalls(): string[] {
  return calls().filter((call) => MUTATING.test(call));
}

function resetLog(): void {
  writeFileSync(log, "");
}

beforeEach(() => {
  state = mkdtempSync(join(tmpdir(), "gcp-stub-"));
  log = join(state, "calls.log");
  resetLog();
  chmodSync(join(STUB_DIR, "gcloud"), 0o755);
  chmodSync(join(STUB_DIR, "curl"), 0o755);
  seedProject();
});

afterEach(() => {
  rmSync(state, { recursive: true, force: true });
});

describe("bootstrap.sh", () => {
  it("sets up a development project, then a second run changes nothing", () => {
    const first = run("bootstrap.sh", ["dev"]);

    expect(first.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual(
      expect.arrayContaining([
        `services enable iamcredentials.googleapis.com --project ${DEV_PROJECT}`,
        expect.stringContaining(
          "iam service-accounts create moliveda-web-runtime"
        ),
        expect.stringContaining(
          `--member serviceAccount:${SHARED_DEPLOYER} --role roles/iam.serviceAccountUser`
        ),
        expect.stringContaining(
          `--member principalSet://iam.googleapis.com/projects/${NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository/${REPOSITORY} --role roles/iam.workloadIdentityUser`
        ),
        `services enable artifactregistry.googleapis.com --project ${DEV_PROJECT}`,
        expect.stringMatching(
          new RegExp(
            `^artifacts repositories create moliveda-web --repository-format docker --location us-central1 --project ${DEV_PROJECT} `
          )
        ),
        expect.stringMatching(
          /^artifacts repositories set-cleanup-policies moliveda-web --policy \S+\/cleanup\/non-production\.json --no-dry-run /
        ),
      ])
    );
    // The shared deployer already pushes through its project role.
    expect(mutatingCalls().join("\n")).not.toContain(
      "artifacts repositories add-iam-policy-binding"
    );
    expect(mutatingCalls().join("\n")).not.toContain(
      "run.googleapis.com --project"
    );

    resetLog();
    const second = run("bootstrap.sh", ["dev"]);

    expect(second.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual([]);
    expect(run("check.sh", ["dev"]).status).toBe(0);
  });

  it("creates the production deployer and its role, and never touches the shared deployer", () => {
    const result = run("bootstrap.sh", ["prod"], { SHARED_DEPLOYER_SA: "" });

    expect(result.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual(
      expect.arrayContaining([
        expect.stringContaining("iam roles create molivedaWebDeployer"),
        expect.stringContaining(
          "iam service-accounts create moliveda-web-deployer"
        ),
        expect.stringContaining(
          `projects add-iam-policy-binding ${PROD_PROJECT} --member serviceAccount:${PROD_DEPLOYER} --role projects/${PROD_PROJECT}/roles/molivedaWebDeployer --condition None`
        ),
        expect.stringMatching(
          /^artifacts repositories set-cleanup-policies moliveda-web --policy \S+\/cleanup\/production\.json --no-dry-run /
        ),
        `artifacts repositories add-iam-policy-binding moliveda-web --location us-central1 --project ${PROD_PROJECT} --member serviceAccount:${PROD_DEPLOYER} --role roles/artifactregistry.writer`,
      ])
    );
    expect(mutatingCalls().join("\n")).not.toContain(SHARED_DEPLOYER);
    expect(readFileSync(join(state, "role-perms"), "utf8")).not.toContain(
      "run.services.delete"
    );
    // Production also needs its monitoring and the domain mapping (Phase 7).
    run("monitoring.sh", [], { ALERT_EMAIL });
    seed("domain-mapping", READY_MAPPING);
    expect(run("check.sh", ["prod"]).status).toBe(0);
  });

  it("updates the production role when its permissions drift", () => {
    run("bootstrap.sh", ["prod"]);
    appendFileSync(join(state, "role-perms"), "run.services.delete\n");
    resetLog();

    const result = run("bootstrap.sh", ["prod"]);

    expect(result.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual([
      expect.stringContaining("iam roles update molivedaWebDeployer"),
    ]);
  });

  it("only prints the commands with --dry-run", () => {
    const result = run("bootstrap.sh", ["dev", "--dry-run"]);

    expect(result.status).toBe(0);
    expect(result.output).toContain("would  gcloud services enable");
    expect(result.output).toContain(
      "would  gcloud artifacts repositories create moliveda-web"
    );
    expect(result.output).toMatch(/would {2}apply \S+non-production\.json/);
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("replaces stale cleanup policies and turns off dry run", () => {
    run("bootstrap.sh", ["dev"]);
    seed("policies", "delete-after-1d-v0\nkeep-newest-1-v1\n");
    seed("dry-run", "True\n");
    resetLog();

    const result = run("bootstrap.sh", ["dev"]);

    expect(result.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual([
      `artifacts repositories delete-cleanup-policies moliveda-web --policynames delete-after-1d-v0 --location us-central1 --project ${DEV_PROJECT}`,
      expect.stringMatching(
        /^artifacts repositories set-cleanup-policies moliveda-web .*--no-dry-run/
      ),
    ]);
    expect(readFileSync(join(state, "policies"), "utf8")).toBe(
      "delete-after-1d-v1\nkeep-newest-1-v1\n"
    );
    expect(run("check.sh", ["dev"]).status).toBe(0);
  });

  it("reapplies the policies when only dry run is on", () => {
    run("bootstrap.sh", ["dev"]);
    seed("dry-run", "True\n");
    resetLog();

    run("bootstrap.sh", ["dev"]);

    expect(mutatingCalls()).toStrictEqual([
      expect.stringContaining("artifacts repositories set-cleanup-policies"),
    ]);
  });

  it("refuses to change a provider that does not map the repository", () => {
    // `attribute.repository_owner` alone must not pass for `attribute.repository`.
    seed(
      "provider.json",
      JSON.stringify({
        attributeMapping: {
          "google.subject": "assertion.sub",
          "attribute.repository_owner": "assertion.repository_owner",
        },
      })
    );

    const result = run("bootstrap.sh", ["dev"]);

    expect(result.status).toBe(2);
    expect(result.output).toContain("does not map attribute.repository");
    expect(mutatingCalls().join("\n")).not.toContain("workloadIdentityUser");
  });

  it.each([
    [["staging"], "usage"],
    [[], "usage"],
    [["dev", "--force"], "usage"],
  ])("rejects the arguments %j", (args, message) => {
    const result = run("bootstrap.sh", args);

    expect(result.status).toBe(2);
    expect(result.output).toContain(message);
    expect(calls()).toStrictEqual([]);
  });

  it.each(["WIF_POOL", "WIF_PROVIDER", "SHARED_DEPLOYER_SA"])(
    "stops before any call when %s is not set",
    (name) => {
      const result = runUnconfigured("bootstrap.sh", ["dev"], { [name]: "" });

      expect(result.status).toBe(2);
      expect(result.output).toContain(`${name} is not set`);
      expect(calls()).toStrictEqual([]);
    }
  );
});

describe("check.sh", () => {
  it("reports every gap of a fresh project without changing anything", () => {
    const result = run("check.sh", ["dev"]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "DRIFT  API iamcredentials.googleapis.com is not enabled"
    );
    expect(result.output).toContain("DRIFT  runtime service account");
    expect(result.output).toContain(
      "DRIFT  Workload Identity binding for M-oliveda/moliveda_web is missing"
    );
    expect(result.output).toContain(`project number ${NUMBER}`);
    expect(result.output).toContain(
      "DRIFT  Artifact Registry repository moliveda-web is missing in us-central1"
    );
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("reports the repository's format, policies and dry run", () => {
    run("bootstrap.sh", ["dev"]);
    resetLog();
    seed("repo", "NPM\n");
    seed("policies", "keep-everything\n");
    seed("dry-run", "True\n");

    const result = run("check.sh", ["dev"]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "repository moliveda-web has format 'NPM', expected DOCKER"
    );
    expect(result.output).toContain(
      "cleanup policies are 'keep-everything ' (dry run: True), expected 'delete-after-1d-v1 keep-newest-1-v1 ' applied"
    );
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("requires the production deployer to push to the repository", () => {
    run("bootstrap.sh", ["prod"]);
    seed("policy-repo", "");

    const result = run("check.sh", ["prod"]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "production deployer lacks roles/artifactregistry.writer on moliveda-web"
    );
  });

  it("accepts a repository binding and warns without any writer role for a shared deployer", () => {
    run("bootstrap.sh", ["dev"]);
    seed(
      "policy-project",
      `roles/run.admin\tserviceAccount:${SHARED_DEPLOYER}\n`
    );

    const warned = run("check.sh", ["dev"]);
    expect(warned.status).toBe(0);
    expect(warned.output).toContain(
      "warn   shared deployer holds no Artifact Registry writer role directly"
    );

    seed(
      "policy-repo",
      `roles/artifactregistry.writer\tserviceAccount:${SHARED_DEPLOYER}\n`
    );
    expect(run("check.sh", ["dev"]).output).toContain(
      "ok     deployer may push to moliveda-web"
    );
  });

  it("never calls a mutating command, for every environment", () => {
    const result = run("check.sh", ["all"]);

    expect(result.status).toBe(1);
    for (const key of ["dev", "prev", "stg", "prod"]) {
      expect(result.output).toContain(`== ${key}:`);
    }
    expect(calls().length).toBeGreaterThan(0);
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("checks each environment's own deployer when checking all of them", () => {
    run("check.sh", ["all"], { SHARED_DEPLOYER_SA: "" });

    for (const key of ["dev", "prev", "stg"]) {
      expect(calls()).toContain(
        `iam service-accounts describe cicd-deployer-${key}@moliveda-gcloudprojects-${key}.iam.gserviceaccount.com --project moliveda-gcloudprojects-${key} --format=value(email)`
      );
    }
  });

  it("lists the pools and providers when the identity names are not configured", () => {
    const result = runUnconfigured("check.sh", ["dev"], { WIF_POOL: "" });

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "found pool 'github', providers: github-actions"
    );
  });

  it("lists the service accounts when the shared deployer is not configured", () => {
    const result = runUnconfigured("check.sh", ["dev"], {
      SHARED_DEPLOYER_SA: "",
    });

    expect(result.status).toBe(1);
    expect(result.output).toContain(`found service account ${SHARED_DEPLOYER}`);
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("never lets gcloud prompt, even when the caller enabled prompts", () => {
    const result = run("check.sh", ["dev"], {
      CLOUDSDK_CORE_DISABLE_PROMPTS: "0",
    });

    expect(result.output).not.toContain("prompts enabled");
    expect(calls().length).toBeGreaterThan(0);
  });

  it("flags project roles on the runtime account and extra roles on the production deployer", () => {
    run("bootstrap.sh", ["prod"]);
    appendFileSync(
      join(state, "policy-project"),
      `roles/editor\tserviceAccount:moliveda-web-runtime@${PROD_PROJECT}.iam.gserviceaccount.com\n` +
        `roles/run.admin\tserviceAccount:${PROD_DEPLOYER}\n`
    );

    const result = run("check.sh", ["prod"]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "runtime service account has project roles: roles/editor"
    );
    expect(result.output).toContain("production deployer roles are");
  });

  it("reports billing, budget and project access problems", () => {
    seed("budgets", "projects/999\n");
    expect(run("check.sh", ["dev"]).output).toContain("no budget is scoped");

    rmSync(join(state, "budgets"));
    expect(run("check.sh", ["dev"]).output).toContain(
      "warn   cannot read the budgets"
    );

    seed("billing", "False\t\n");
    expect(run("check.sh", ["dev"]).output).toContain("billing is not enabled");

    rmSync(join(state, "number"));
    const missing = run("check.sh", ["dev"]);
    expect(missing.status).toBe(1);
    expect(missing.output).toContain(`cannot read project ${DEV_PROJECT}`);
  });

  it("warns when the shared provider does not restrict the owner", () => {
    run("bootstrap.sh", ["dev"]);
    seed(
      "provider.json",
      JSON.stringify({
        attributeMapping: {
          "attribute.repository": "assertion.repository",
        },
      })
    );

    const result = run("check.sh", ["dev"]);

    expect(result.status).toBe(0);
    expect(result.output).toContain(
      "provider condition does not restrict the owner"
    );
  });

  it("rejects unknown arguments", () => {
    expect(run("check.sh", ["staging"]).status).toBe(2);
    expect(run("check.sh", []).status).toBe(2);
  });
});

// One alert policy, created with the owner's notification channel.
const POLICY_CREATE: unknown = expect.stringMatching(
  /^monitoring policies create --policy-from-file \S+ --notification-channels projects\/x\/notificationChannels\/1 /
);

describe("monitoring.sh", () => {
  it("creates the production monitoring, then a second run changes nothing", () => {
    const result = run("monitoring.sh", [], { ALERT_EMAIL });

    expect(result.status).toBe(0);
    expect(result.output).not.toContain(ALERT_EMAIL);
    expect(mutatingCalls()).toStrictEqual([
      expect.stringMatching(
        /^beta monitoring channels create --display-name moliveda-web owner email --type email /
      ),
      expect.stringMatching(
        /^logging metrics create contact_submissions --config-from-file \S+\/monitoring\/log-metric-contact\.json /
      ),
      expect.stringContaining(
        `monitoring uptime create moliveda-web uptime /en v1 --resource-type uptime-url --resource-labels host=moliveda.dev,project_id=${PROD_PROJECT} --protocol https --path /en `
      ),
      expect.stringContaining(
        "monitoring uptime create moliveda-web uptime /ready v1"
      ),
      `curl POST https://monitoring.googleapis.com/v3/projects/${PROD_PROJECT}/services?serviceId=moliveda-web`,
      `curl POST https://monitoring.googleapis.com/v3/projects/${PROD_PROJECT}/services/moliveda-web/serviceLevelObjectives?serviceLevelObjectiveId=availability-v1`,
      `curl POST https://monitoring.googleapis.com/v3/projects/${PROD_PROJECT}/services/moliveda-web/serviceLevelObjectives?serviceLevelObjectiveId=latency-v1`,
      ...Array.from({ length: 4 }, () => POLICY_CREATE),
      expect.stringMatching(
        /^monitoring dashboards create --config-from-file /
      ),
    ]);
    expect(readFileSync(join(state, "alert-policies"), "utf8")).toContain(
      "moliveda-web: availability SLO burn v1"
    );

    resetLog();
    const again = run("monitoring.sh", []);
    expect(again.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("needs ALERT_EMAIL only to create the notification channel", () => {
    const result = run("monitoring.sh", []);

    expect(result.status).toBe(2);
    expect(result.output).toContain(
      "set ALERT_EMAIL to create the 'moliveda-web owner email' channel"
    );
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("only prints the changes with --dry-run", () => {
    const result = run("monitoring.sh", ["--dry-run"], { ALERT_EMAIL });

    expect(result.status).toBe(0);
    expect(result.output).toContain(
      "would  create the email channel moliveda-web owner email"
    );
    expect(result.output).toContain(
      "would  gcloud monitoring uptime create moliveda-web uptime /en v1"
    );
    expect(result.output).toContain(
      `would  POST https://monitoring.googleapis.com/v3/projects/${PROD_PROJECT}/services?serviceId=moliveda-web`
    );
    expect(result.output).not.toContain(ALERT_EMAIL);
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("replaces older versions and leaves other resources alone", () => {
    run("monitoring.sh", [], { ALERT_EMAIL });
    appendFileSync(
      join(state, "alert-policies"),
      "projects/x/alertPolicies/old\tmoliveda-web: site down v0\n" +
        "projects/x/alertPolicies/other\tAnother project's policy\n"
    );
    appendFileSync(
      join(state, "uptime"),
      "projects/x/uptimeCheckConfigs/old\tmoliveda-web uptime /en v0\n"
    );
    resetLog();

    const result = run("monitoring.sh", []);

    expect(result.status).toBe(0);
    expect(mutatingCalls()).toStrictEqual([
      `monitoring uptime delete projects/x/uptimeCheckConfigs/old --project ${PROD_PROJECT} --quiet`,
      `monitoring policies delete projects/x/alertPolicies/old --project ${PROD_PROJECT} --quiet`,
    ]);
    expect(readFileSync(join(state, "alert-policies"), "utf8")).toContain(
      "Another project's policy"
    );
  });

  it("rejects unknown arguments", () => {
    expect(run("monitoring.sh", ["prod"]).status).toBe(2);
  });
});

describe("check.sh in production", () => {
  function bootstrapped(): void {
    run("bootstrap.sh", ["prod"]);
    resetLog();
  }

  it("reports missing monitoring and a missing domain mapping", () => {
    bootstrapped();

    const result = run("check.sh", ["prod"]);

    expect(result.status).toBe(1);
    for (const finding of [
      "notification channel moliveda-web owner email is missing",
      "log-based metric contact_submissions is missing",
      "moliveda-web uptime /en v1 is missing",
      "Monitoring service moliveda-web is missing",
      "SLO availability-v1 is missing",
      "moliveda-web: contact failures v1 is missing",
      "moliveda-web dashboard v1 is missing",
      "domain mapping for moliveda.dev is missing",
    ]) {
      expect(result.output).toContain(`DRIFT  ${finding}`);
    }
    expect(mutatingCalls()).toStrictEqual([]);
  });

  it("reports a certificate that is not provisioned", () => {
    bootstrapped();
    run("monitoring.sh", [], { ALERT_EMAIL });
    seed("domain-mapping", "Ready\tFalse\nCertificateProvisioned\tUnknown\n");

    const result = run("check.sh", ["prod"]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "DRIFT  domain mapping moliveda.dev: CertificateProvisioned is 'Unknown', expected True"
    );
    expect(result.output).toContain(
      "DRIFT  domain mapping moliveda.dev: Ready is 'False', expected True"
    );
  });

  it("reports older monitoring versions as drift", () => {
    bootstrapped();
    run("monitoring.sh", [], { ALERT_EMAIL });
    seed("domain-mapping", READY_MAPPING);
    appendFileSync(
      join(state, "dashboards"),
      "projects/x/dashboards/old\tmoliveda-web dashboard v0\n"
    );

    const result = run("check.sh", ["prod"]);

    expect(result.status).toBe(1);
    expect(result.output).toContain(
      "DRIFT  moliveda-web dashboard v0 is an older version"
    );
    expect(result.output).toMatch(/Drift: 1 finding/);
  });
});
