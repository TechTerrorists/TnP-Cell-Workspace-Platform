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
    """Lazily binds settings/JWKS — constructing this class never touches
    config, so importing the package stays side-effect free."""

    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings
        self._jwk_client: PyJWKClient | None = None

    @property
    def settings(self) -> Settings:
        if self._settings is None:
            self._settings = get_settings()
        return self._settings

    def _get_jwk_client(self) -> PyJWKClient:
        if self._jwk_client is None:
            self._jwk_client = PyJWKClient(
                self.settings.jwks_url, cache_keys=True, lifespan=3600
            )
        return self._jwk_client

    def _verify_with_jwks(self, token: str) -> dict:
        settings = self.settings
        # JWKS fetches can transiently fail behind flaky proxies/VPNs;
        # retry before giving up. Successful fetches are cached by
        # PyJWKClient (lifespan=3600), so retries are rare.
        last_exc: Exception | None = None
        signing_key = None
        for attempt in range(3):
            try:
                signing_key = self._get_jwk_client().get_signing_key_from_jwt(
                    token
                )
                break
            except jwt.exceptions.PyJWKClientConnectionError as exc:
                last_exc = exc
        if signing_key is None:
            raise UnauthorizedError(
                "Could not reach Supabase to verify token"
            ) from last_exc
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=ASYMMETRIC_ALGORITHMS,
            audience=settings.jwt_audience,
            issuer=settings.jwt_issuer,
            leeway=settings.jwt_leeway_seconds,
        )

    def _verify_with_shared_secret(self, token: str) -> dict:
        settings = self.settings
        return jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience=settings.jwt_audience,
            issuer=settings.jwt_issuer,
            leeway=settings.jwt_leeway_seconds,
            options={"require": ["exp", "sub"]},
        )

    def verify(self, token: str) -> dict:
        # Route on the token's actual alg: projects using the new signing
        # keys mint ES256/RS256 tokens even when a legacy secret is set.
        try:
            alg = jwt.get_unverified_header(token).get("alg")
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Malformed token") from exc

        try:
            if alg == "HS256":
                if not self.settings.supabase_jwt_secret:
                    raise UnauthorizedError(
                        "Token is HS256-signed but no legacy JWT secret is configured"
                    )
                claims = self._verify_with_shared_secret(token)
            elif alg in ASYMMETRIC_ALGORITHMS:
                claims = self._verify_with_jwks(token)
            else:
                raise UnauthorizedError(f"Unsupported token algorithm '{alg}'")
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


_default_verifier: TokenVerifier | None = None


def get_token_verifier() -> TokenVerifier:
    global _default_verifier
    if _default_verifier is None:
        _default_verifier = TokenVerifier()
    return _default_verifier
