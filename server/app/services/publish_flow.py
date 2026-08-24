import json
from uuid import UUID

from app.core.db import service_transaction
from app.core.exceptions import ApiError
from app.engine.compile_snapshot import compile_snapshot
from app.repositories import audit, drives, policies as policies_repo


async def publish_drive(drive_id: UUID, actor_id: UUID) -> dict:
    drive = await drives.get_drive(drive_id)
    if drive is None:
        raise ApiError("Drive not found", code="DRIVE_NOT_FOUND", status_code=404)
    if drive["status"] not in ("draft", "pending_tpc_approval"):
        raise ApiError(
            f"Drive is {drive['status']!r}; only draft/pending drives can be published",
            code="INVALID_DRIVE_TRANSITION",
            status_code=409,
        )
    if not drive["job_profiles"]:
        raise ApiError(
            "Drive has no job profiles to publish",
            code="DRIVE_EMPTY",
            status_code=422,
        )

    season = drive["season"]
    live_policies = await policies_repo.active_apply_policies(season)

    frozen: list[dict] = []
    async with service_transaction() as conn:
        for profile in drive["job_profiles"]:
            jp_row = {
                "tier_code": profile["tier_code"],
                "season": season,
            }
            snapshot, version = compile_snapshot(
                live_policies,
                jp_row,
                profile.get("company_criteria") or {},
            )
            await drives.freeze_job_profile_snapshot(
                conn,
                job_profile_id=profile["id"],
                snapshot_json=json.dumps({
                    "policies": [
                        {
                            "rule_id": p.rule_id,
                            "condition": p.condition,
                            "action": p.action,
                            "on_fail_action": p.on_fail_action,
                            "reason_code": p.reason_code,
                            "source": p.source,
                        }
                        for p in snapshot.policies
                    ]
                }),
                version=version,
            )
            frozen.append({"job_profile_id": str(profile["id"]), "version": version})

        await drives.set_drive_status(conn, drive_id, "published")

    await audit.record_audit_event(
        actor_id=actor_id,
        event_type="drive_published",
        entity_type="drive",
        entity_id=drive_id,
        payload={"frozen_profiles": frozen},
    )

    return {"drive_id": str(drive_id), "published_profiles": frozen}
