from pydantic import BaseModel, field_validator

from app.models.common import MembershipRole

KNOWN_ROLES = {role.value for role in MembershipRole}

STAFF_ROLES = KNOWN_ROLES - {"student", "company_recruiter"}


def normalize_suffix(value: str) -> str:
    suffix = value.strip().lower()
    if not suffix:
        raise ValueError("Domain suffix must not be empty")
    if not suffix.startswith("@"):
        suffix = f"@{suffix}"
    if "." not in suffix.removeprefix("@"):
        raise ValueError(f"'{suffix}' is not a valid domain suffix")
    return suffix


class EmailDomainRule(BaseModel):
    suffix: str
    expected_roles: set[str]

    @field_validator("suffix")
    @classmethod
    def _normalize(cls, value: str) -> str:
        return normalize_suffix(value)

    @field_validator("expected_roles")
    @classmethod
    def _validate_roles(cls, value: set[str]) -> set[str]:
        unknown = value - KNOWN_ROLES
        if unknown:
            raise ValueError(f"Unknown roles: {sorted(unknown)}")
        return value


class EmailPolicy(BaseModel):
    require_official_email: bool = True
    domains: list[EmailDomainRule]

    def match(self, email: str | None) -> EmailDomainRule | None:
        if not email:
            return None
        lowered = email.strip().lower()
        for rule in self.domains:
            if lowered.endswith(rule.suffix):
                return rule
        return None


class BootstrapStatus(BaseModel):
    bootstrap_required: bool


class BootstrapRequest(BaseModel):
    domains: list[EmailDomainRule]

    @field_validator("domains")
    @classmethod
    def _validate_domains(cls, value: list[EmailDomainRule]) -> list[EmailDomainRule]:
        if not value:
            raise ValueError("At least one domain rule is required")
        suffixes = [rule.suffix for rule in value]
        if len(suffixes) != len(set(suffixes)):
            raise ValueError("Duplicate domain suffixes are not allowed")
        if not any(
            "tpc_super_admin" in rule.expected_roles for rule in value
        ):
            raise ValueError(
                "At least one domain must allow the 'tpc_super_admin' role, "
                "otherwise nobody can administer this instance"
            )
        return value
