from dataclasses import dataclass, field
from uuid import UUID

import jwt
from jwt import PyJWKClient

from app.core.config import Settings, get_settings
from app.core.exceptions import UnauthorizedError

RESERVED_ROLES = frozenset(
    {
        "platform_admin",
        "tpc_super_admin",
        "dept_coordinator",
        "approver",
        "auditor",
        "student",
        "company_recruiter",
    }
)

ASYMMETRIC_ALGORITHMS = ["RS256", "ES256"]


@dataclass
class RequestPrincipal:
    user_id: UUID
    roles: set[str] = field(default_factory=set)
    department_ids: set[UUID] = field(default_factory=set)
    student_id: UUID | None = None
    company_id: UUID | None = None
    email: str | None = None

    def has_any_role(self, *roles: str) -> bool:
        return bool(self.roles.intersection(roles))

    def is_admin(self) -> bool:
        return self.has_any_role("platform_admin", "tpc_super_admin")

    def has_department_access(self, department_id: UUID) -> bool:
        if self.is_admin() or self.has_any_role("approver", "auditor"):
            return True
        return (
            self.has_any_role("dept_coordinator")
            and department_id in self.department_ids
        )


class TokenVerifier:
    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._jwk_client: PyJWKClient | None = None
        if not self._settings.supabase_jwt_secret:
            self._jwk_client = PyJWKClient(
                self._settings.jwks_url, cache_keys=True, lifespan=3600
            )

    def verify(self, token: str) -> dict:
        settings = self._settings
        try:
            if self._jwk_client is not None:
                signing_key = self._jwk_client.get_signing_key_from_jwt(token)
                claims = jwt.decode(
                    token,
                    signing_key.key,
                    algorithms=ASYMMETRIC_ALGORITHMS,
                    audience=settings.jwt_audience,
                    issuer=settings.jwt_issuer,
                    leeway=settings.jwt_leeway_seconds,
                )
            else:
                claims = jwt.decode(
                    token,
                    settings.supabase_jwt_secret,
                    algorithms=["HS256"],
                    audience=settings.jwt_audience,
                    issuer=settings.jwt_issuer,
                    leeway=settings.jwt_leeway_seconds,
                    options={"require": ["exp", "sub"]},
                )
        except jwt.ExpiredSignatureError as exc:
            raise UnauthorizedError("Token has expired") from exc
        except jwt.InvalidAudienceError as exc:
            raise UnauthorizedError("Token audience mismatch") from exc
        except jwt.InvalidIssuerError as exc:
            raise UnauthorizedError("Token issuer mismatch") from exc
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Invalid token") from exc

        sub = claims.get("sub")
        try:
            UUID(str(sub))
        except (ValueError, TypeError, AttributeError) as exc:
            raise UnauthorizedError("Token subject is not a valid user id") from exc
        return claims


_verifier_cache: dict[int, TokenVerifier] = {}


def get_token_verifier() -> TokenVerifier:
    settings = get_settings()
    key = id(settings)
    if key not in _verifier_cache:
        _verifier_cache[key] = TokenVerifier(settings)
    return _verifier_cache[key]
