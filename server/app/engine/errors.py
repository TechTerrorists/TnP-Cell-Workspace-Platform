"""Engine-level errors.

Raised by predicates/evaluator; callers (services layer) translate these
into audit events and student-safe responses per evalFunc.md §11.
"""


class EngineError(Exception):
    """Base class for all engine errors."""


class UnknownPredicateError(EngineError):
    """A condition tree references a predicate not in PREDICATE_REGISTRY.

    Write-time: policy save must be rejected with the offending name.
    Eval-time: the enclosing policy abstains (skipped), never a 500.
    """

    def __init__(self, predicate: str) -> None:
        self.predicate = predicate
        super().__init__(f"Unknown predicate: {predicate!r}")


class DataIncompleteError(EngineError):
    """A predicate could not decide because required data is missing.

    Caught by eval_condition and treated as False (fail closed) for that
    branch; reason_code is surfaced in EligibilityResult.reasons so the
    student sees e.g. DATA_INCOMPLETE_CGPA rather than a bare block.
    """

    def __init__(self, reason_code: str) -> None:
        self.reason_code = reason_code
        super().__init__(f"Data incomplete: {reason_code}")


class MalformedConditionError(EngineError):
    """Condition tree is structurally invalid (missing children, bad op)."""

    def __init__(self, detail: str) -> None:
        self.detail = detail
        super().__init__(f"Malformed condition tree: {detail}")
