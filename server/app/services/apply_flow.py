import asyncio
import json
from dataclasses import asdict
from uuid import UUID

from sqlalchemy import text

from app.core.db import service_connection, user_connection
from app.core.exceptions import ApiError, ConflictError
from app.engine.context import EligibilityPolicySnapshot, SnapshotPolicy
from app.engine.evaluator import evaluate_single
from app.repositories import applications as applications_repo
from app.repositories import drives as drives_repo
from app.repositories import students as students_repo


def _snapshot_from_json(raw: dict) -> EligibilityPolicySnapshot:
    return EligibilityPolicySnapshot(
        policies=[
            SnapshotPolicy(
                rule_id=p["rule_id"],
                condition=p["condition"],
                action=p["action"],
                on_fail_action=p.get("on_fail_action"),
                reason_code=p.get("reason_code"),
                source=p.get("source", "tpc_policy"),
            )
            for p in raw.get("policies", [])
        ]
    )


def _result_dict(result) -> dict:
    d = asdict(result)
    return json.loads(json.dumps(d, default=str))


async def eligibility_dashboard(student_id: UUID) -> list[dict]:
    student_side, profiles = await students_repo.load_dashboard_data(student_id)

    out: list[dict] = []
    for profile in profiles:
        snapshot = _snapshot_from_json(profile["eligibility_policy_snapshot"])
        ctx = students_repo.build_eval_context(student_side, profile)
        result = evaluate_single(snapshot, ctx, profile["eligibility_policy_version"] or "")
        out.append(
            {
                "job_profile_id": str(profile["id"]),
                "drive_id": str(profile["drive_id"]),
                "drive_title": profile["drive_title"],
                "company_name": profile["company_name"],
                "title": profile["title"],
                "tier_code": profile["tier_code"],
                "tier_label": profile["tier_label"],
                "ctc_amount": float(profile["ctc_amount"]) if profile["ctc_amount"] is not None else None,
                "eligibility": _result_dict(result),
            }
        )
    return out


async def student_dashboard(student_id: UUID) -> tuple[dict, list[dict], list[dict]]:
    """Bulk endpoint: profile + eligibility + applications in one call."""
    profile_task = students_repo.get_student_profile_by_student_id(student_id)
    eligibility_task = eligibility_dashboard(student_id)
    applications_task = applications_repo.list_for_student(student_id)

    profile, eligibility, applications = await asyncio.gather(
        profile_task, eligibility_task, applications_task
    )
    return profile, eligibility, applications


async def apply(student_id: UUID, job_profile_id: UUID) -> dict:
    season = await students_repo.get_student_season(student_id)
    if season is None:
        raise ApiError("Student profile not found", code="STUDENT_NOT_FOUND", status_code=404)

    async with service_connection() as conn:
        row = (
            await conn.execute(
                text(
                    """
                    select jp.id, jp.eligibility_policy_snapshot,
                           jp.eligibility_policy_version,
                           d.status as drive_status
                    from public.job_profiles jp
                    join public.drives d on d.id = jp.drive_id
                    where jp.id = :id and d.season = :season
                    """
                ),
                {"id": job_profile_id, "season": season},
            )
        ).mappings().first()
    if row is None:
        raise ApiError("Job profile not found", code="JOB_PROFILE_NOT_FOUND", status_code=404)
    if row["drive_status"] != "published":
        raise ApiError(
            "This drive is not open for applications",
            code="WINDOW_CLOSED",
            status_code=409,
        )
    if row["eligibility_policy_snapshot"] is None:
        raise ApiError(
            "Drive published without a policy snapshot",
            code="SNAPSHOT_MISSING",
            status_code=500,
        )

    async with service_connection() as conn_exists:
        dup = await applications_repo.exists_for(conn_exists, student_id, job_profile_id)
    if dup:
        raise ConflictError("You have already applied to this drive", code="DUPLICATE_APPLICATION")

    snapshot = _snapshot_from_json(row["eligibility_policy_snapshot"])
    ctx = await students_repo.load_eval_context(student_id, job_profile_id)
    version = row["eligibility_policy_version"] or ""
    result = evaluate_single(snapshot, ctx, version)

    if result.result == "ineligible":
        raise ApiError(
            "You are not eligible for this drive",
            code="ELIGIBILITY_BLOCKED",
            status_code=403,
            details={
                "reasons": [
                    {
                        "rule_id": r.rule_id,
                        "reason_code": r.reason_code,
                        "human_readable": r.human_readable,
                        "source": r.source,
                    }
                    for r in result.reasons
                ]
            },
        )

    evaluation = _result_dict(result)
    async with service_connection() as conn_user:
        user_id = await students_repo.get_student_user_id(student_id)
    async with user_connection(user_id) as conn:
        application_id = await applications_repo.create(
            conn,
            student_id=student_id,
            job_profile_id=job_profile_id,
            evaluation=evaluation,
        )

    return {
        "application_id": str(application_id),
        "result": result.result,
        "evaluated_against_policy_version": version,
        "eligibility_evaluation": evaluation,
    }
