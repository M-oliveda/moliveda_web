#!/bin/sh
# shellcheck source-path=SCRIPTDIR
# Idempotent setup of production monitoring (MASTERPLAN 4.10): the owner's email notification
# channel, the contact log-based metric, uptime checks on https://moliveda.dev, the SLOs, the
# alert policies and the dashboard. Run by the owner with their own gcloud login, never by CI
# (AGENTS.md, Mandatory Rule 4). Every step checks before it changes anything, so a second run
# changes nothing. Definitions live in monitoring/; config.sh holds the names.
#
#   ALERT_EMAIL=<address> infra/gcp/monitoring.sh [--dry-run]
#
# ALERT_EMAIL is needed only while the notification channel does not exist. It is never printed
# and never written to a file. Resources whose display name starts with this repository's
# prefixes but are not in monitoring/ (older versions) are deleted; nothing else is touched.
# Needs the gcloud beta component (notification channels, domain mappings) and curl.

set -eu

GCP_DIR="$(cd "$(dirname "$0")" && pwd)"
. "$GCP_DIR/config.sh"
. "$GCP_DIR/lib.sh"

usage() {
    echo "usage: ALERT_EMAIL=<address> infra/gcp/monitoring.sh [--dry-run]" >&2
    exit 2
}

for arg in "$@"; do
    case "$arg" in
        --dry-run) DRY_RUN=1 ;;
        *) usage ;;
    esac
done
load_environment prod
require_gcloud
command -v curl > /dev/null 2>&1 || die "curl is not installed or not on PATH"

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

# A copy of a definition with the project filled in.
render() {
    rendered="$WORK_DIR/$(basename "$1")"
    sed "s|\${PROJECT_ID}|$PROJECT_ID|g" "$1" > "$rendered"
    echo "$rendered"
}

# POSTs a definition to the Monitoring API, or prints what it would do with --dry-run.
api_create() {
    if [ "$DRY_RUN" = 1 ]; then
        printf '  would  POST %s/%s\n' "$MONITORING_API" "$1"
        return
    fi
    printf '  run    POST %s/%s\n' "$MONITORING_API" "$1"
    status="$(monitoring_api POST "$1" --data "@$2")"
    [ "$status" = 200 ] || die "the Monitoring API answered $status for $1"
}

# Deletes the stale "<id>\t<name>" lines with `gcloud monitoring <kind> delete <id>`.
delete_stale() {
    printf '%s\n' "$2" | while IFS="$(printf '\t')" read -r id name; do
        [ -n "$id" ] || continue
        info "  stale  $name"
        mutate monitoring "$1" delete "$id" --project "$PROJECT_ID" --quiet
    done
}

info "Monitoring for $PROJECT_ID$([ "$DRY_RUN" = 1 ] && echo ', dry run')"
PROJECT_NUMBER="$(project_number)"
[ -n "$PROJECT_NUMBER" ] || die "cannot read the project number of $PROJECT_ID"

info "Notification channel"
CHANNEL="$(notification_channel)"
if [ -n "$CHANNEL" ]; then
    ok "$NOTIFICATION_CHANNEL_NAME"
else
    [ -n "${ALERT_EMAIL:-}" ] || die "set ALERT_EMAIL to create the '$NOTIFICATION_CHANNEL_NAME' channel"
    # Not through mutate: the address must not be printed.
    if [ "$DRY_RUN" = 1 ]; then
        printf '  would  create the email channel %s\n' "$NOTIFICATION_CHANNEL_NAME"
        CHANNEL="projects/$PROJECT_ID/notificationChannels/dry-run"
    else
        printf '  run    create the email channel %s\n' "$NOTIFICATION_CHANNEL_NAME"
        gcloud beta monitoring channels create --display-name "$NOTIFICATION_CHANNEL_NAME" \
            --type email --channel-labels "email_address=$ALERT_EMAIL" \
            --project "$PROJECT_ID" > /dev/null
        CHANNEL="$(notification_channel)"
        [ -n "$CHANNEL" ] || die "the notification channel was not created"
    fi
fi

info "Log-based metric"
if contact_metric_exists; then
    ok "$CONTACT_METRIC"
else
    mutate logging metrics create "$CONTACT_METRIC" \
        --config-from-file "$MONITORING_DIR/log-metric-contact.json" --project "$PROJECT_ID"
fi

info "Uptime checks"
LIVE="$(uptime_checks)"
EXPECTED=""
for path in $UPTIME_PATHS; do
    name="$(uptime_name "$path")"
    EXPECTED="$EXPECTED$name
"
    if has_display_name "$LIVE" "$name"; then
        ok "$name"
    else
        mutate monitoring uptime create "$name" --resource-type uptime-url \
            --resource-labels "host=$SITE_HOST,project_id=$PROJECT_ID" --protocol https \
            --path "$path" --validate-ssl true --status-codes 200 --period 5 --timeout 10 \
            --regions "$UPTIME_REGIONS" --project "$PROJECT_ID"
    fi
done
delete_stale uptime "$(stale_resources "$LIVE" "$EXPECTED" "$UPTIME_PREFIX")"

info "Service and SLOs"
SERVICE_PATH="$(slo_service_path)"
if monitoring_resource_exists "$SERVICE_PATH"; then
    ok "service $SLO_SERVICE_ID"
else
    api_create "projects/$PROJECT_ID/services?serviceId=$SLO_SERVICE_ID" "$MONITORING_DIR/service.json"
fi
for file in "$MONITORING_DIR"/slo-*.json; do
    id="$(slo_id_of "$file")"
    if monitoring_resource_exists "$SERVICE_PATH/serviceLevelObjectives/$id"; then
        ok "SLO $id"
    else
        api_create "$SERVICE_PATH/serviceLevelObjectives?serviceLevelObjectiveId=$id" "$(render "$file")"
    fi
done

info "Alert policies"
LIVE="$(alert_policies)"
for file in "$MONITORING_DIR"/alert-*.json; do
    name="$(display_name_of "$file")"
    if has_display_name "$LIVE" "$name"; then
        ok "$name"
    else
        mutate monitoring policies create --policy-from-file "$(render "$file")" \
            --notification-channels "$CHANNEL" --project "$PROJECT_ID"
    fi
done
delete_stale policies "$(stale_resources "$LIVE" "$(expected_names 'alert-*.json')" "$ALERT_PREFIX")"

info "Dashboard"
LIVE="$(dashboards)"
for file in "$MONITORING_DIR"/dashboard-*.json; do
    name="$(display_name_of "$file")"
    if has_display_name "$LIVE" "$name"; then
        ok "$name"
    else
        mutate monitoring dashboards create --config-from-file "$file" --project "$PROJECT_ID"
    fi
done
delete_stale dashboards "$(stale_resources "$LIVE" "$(expected_names 'dashboard-*.json')" "$DASHBOARD_PREFIX")"

info ""
info "Done. Older SLO versions are not deleted automatically: remove them in the console once"
info "no alert policy uses them. Run infra/gcp/check.sh prod to confirm."
