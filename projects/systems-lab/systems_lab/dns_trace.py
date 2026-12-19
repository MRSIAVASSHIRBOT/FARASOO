from __future__ import annotations

import ipaddress
import re
from typing import Any


class DnsTraceError(ValueError):
    """Raised for invalid or unresolved records in the offline DNS exercise."""


_LABEL = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$")


def _validate_lab_name(name: Any) -> str:
    if not isinstance(name, str):
        raise DnsTraceError("DNS owner and alias names must be text.")
    normalized = name.strip().lower().rstrip(".")
    labels = normalized.split(".")
    if (
        len(normalized) > 253
        or len(labels) < 2
        or labels[-1] != "test"
        or any(not _LABEL.fullmatch(label) for label in labels)
    ):
        raise DnsTraceError("Only well-formed names in the reserved .test lab namespace are accepted.")
    return normalized


def trace_dns_records(
    records: dict[str, dict[str, str]],
    start_name: str,
    *,
    max_hops: int = 8,
) -> dict[str, Any]:
    """Resolve A/CNAME records from a supplied dictionary; never query DNS."""
    if type(max_hops) is not int or not 1 <= max_hops <= 32:
        raise DnsTraceError("max_hops must be an integer between 1 and 32.")
    if not isinstance(records, dict):
        raise DnsTraceError("Records must be a dictionary.")

    normalized_records: dict[str, dict[str, str]] = {}
    for owner, record in records.items():
        key = _validate_lab_name(owner)
        if key in normalized_records:
            raise DnsTraceError("Duplicate owner name after normalization.")
        if not isinstance(record, dict) or set(record) != {"type", "value"}:
            raise DnsTraceError(f"Record for {key} must contain exactly type and value.")
        record_type = record["type"]
        record_value = record["value"]
        if not isinstance(record_type, str) or record_type not in {"A", "CNAME"}:
            raise DnsTraceError(f"Unsupported record type for {key}.")
        if not isinstance(record_value, str) or not record_value.strip():
            raise DnsTraceError(f"Record value for {key} must be non-empty text.")
        normalized_records[key] = {"type": record_type, "value": record_value.strip()}

    current = _validate_lab_name(start_name)
    chain: list[str] = []
    visited: set[str] = set()

    for _ in range(max_hops):
        if current in visited:
            raise DnsTraceError("CNAME loop detected in the supplied lab records.")
        visited.add(current)
        chain.append(current)

        record = normalized_records.get(current)
        if record is None:
            raise DnsTraceError(f"No record was supplied for {current}.")

        if record["type"] == "A":
            try:
                address = str(ipaddress.IPv4Address(record["value"]))
            except ipaddress.AddressValueError as exc:
                raise DnsTraceError(f"Invalid IPv4 address in A record for {current}.") from exc
            return {"start_name": chain[0], "chain": chain, "address": address}

        current = _validate_lab_name(record["value"])

    raise DnsTraceError(f"CNAME chain exceeded the maximum of {max_hops} hops.")
