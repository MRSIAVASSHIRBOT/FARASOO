from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class ScenarioError(ValueError):
    """Raised when an offline diagnostic scenario is inconsistent."""


_REQUIRED_KEYS = {
    "schema_version",
    "name",
    "dns_resolved",
    "tcp_connected",
    "tls_valid",
    "http_response_received",
}


def validate_web_scenario(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != _REQUIRED_KEYS:
        raise ScenarioError("Scenario fields do not match the supported schema.")
    if type(value["schema_version"]) is not int or value["schema_version"] != 1:
        raise ScenarioError("Unsupported scenario schema version.")
    if not isinstance(value["name"], str) or not value["name"].strip():
        raise ScenarioError("Scenario name must be non-empty text.")

    for key in ("dns_resolved", "tcp_connected", "tls_valid", "http_response_received"):
        if type(value[key]) is not bool:
            raise ScenarioError(f"{key} must be a boolean.")

    # Later stages cannot succeed if an earlier prerequisite did not succeed.
    if value["tcp_connected"] and not value["dns_resolved"]:
        raise ScenarioError("TCP cannot be marked successful when DNS resolution failed.")
    if value["tls_valid"] and not value["tcp_connected"]:
        raise ScenarioError("TLS cannot be marked successful without a TCP connection.")
    if value["http_response_received"] and not value["tls_valid"]:
        raise ScenarioError("An HTTP response cannot be marked received before valid TLS.")

    return dict(value)


def load_web_scenario(path: str | Path) -> dict[str, Any]:
    try:
        value = json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise ScenarioError("Scenario file was not found.") from exc
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ScenarioError(f"Scenario file could not be read: {exc}") from exc
    return validate_web_scenario(value)


def analyze_web_scenario(scenario: dict[str, Any]) -> dict[str, Any]:
    """Explain the first unconfirmed stage without probing a real network."""
    value = validate_web_scenario(scenario)
    stages = [
        ("DNS", value["dns_resolved"], "Name-to-address resolution is not confirmed."),
        ("TCP", value["tcp_connected"], "The transport connection is not confirmed."),
        ("TLS", value["tls_valid"], "The secure session or certificate validation failed."),
        ("HTTP", value["http_response_received"], "No HTTP response is recorded."),
    ]

    completed: list[str] = []
    for stage_name, passed, explanation in stages:
        if not passed:
            return {
                "scenario": value["name"],
                "status": "incomplete",
                "completed_stages": completed,
                "first_unconfirmed_stage": stage_name,
                "explanation": explanation,
            }
        completed.append(stage_name)

    return {
        "scenario": value["name"],
        "status": "complete",
        "completed_stages": completed,
        "first_unconfirmed_stage": None,
        "explanation": "All four stages are marked successful in this supplied scenario.",
    }
