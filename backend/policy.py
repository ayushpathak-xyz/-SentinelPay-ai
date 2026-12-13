"""Deterministic decision policy.

The ML score sets a floor that no language model can lower. The analyst
(Gemini or the rule-based fallback) may only escalate the action.
"""

from __future__ import annotations

from typing import Literal

Action = Literal["APPROVE", "CHALLENGE_2FA", "FREEZE_ACCOUNT"]
Status = Literal["APPROVED", "2FA REQUIRED", "BLOCKED"]

REVIEW_THRESHOLD = 0.35  # step-up challenge from here
ANALYST_THRESHOLD = 0.65  # analyst is consulted from here
HARD_BLOCK_THRESHOLD = 0.90  # blocked on score alone, no analyst needed

_RANK: dict[str, int] = {"APPROVE": 0, "CHALLENGE_2FA": 1, "FREEZE_ACCOUNT": 2}


def layer1_action(risk_score: float) -> Action:
    """Action implied by the ML score alone."""
    if risk_score >= HARD_BLOCK_THRESHOLD:
        return "FREEZE_ACCOUNT"
    if risk_score >= REVIEW_THRESHOLD:
        return "CHALLENGE_2FA"
    return "APPROVE"


def resolve_action(risk_score: float, analyst_action: str | None) -> Action:
    """Combine ML floor and analyst advice. Escalation only, never a downgrade."""
    floor = layer1_action(risk_score)
    if analyst_action not in _RANK:
        return floor
    if risk_score < ANALYST_THRESHOLD:
        return floor
    return analyst_action if _RANK[analyst_action] > _RANK[floor] else floor  # type: ignore[return-value]


def status_for(action: Action) -> Status:
    if action == "FREEZE_ACCOUNT":
        return "BLOCKED"
    if action == "CHALLENGE_2FA":
        return "2FA REQUIRED"
    return "APPROVED"
