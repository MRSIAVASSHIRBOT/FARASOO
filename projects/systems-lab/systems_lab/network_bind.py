from __future__ import annotations

import ipaddress
from typing import Any


def classify_bind_address(value: str) -> dict[str, Any]:
    """Classify a supplied IPv4 bind address without opening or probing sockets."""
    try:
        address = ipaddress.ip_address(value.strip())
    except (AttributeError, ipaddress.AddressValueError) as exc:
        raise ValueError("A valid IPv4 address is required for this exercise.") from exc

    if not isinstance(address, ipaddress.IPv4Address):
        raise ValueError("This introductory exercise accepts IPv4 addresses only.")

    if address.is_loopback:
        return {
            "address": str(address),
            "scope": "loopback",
            "explanation": "This address refers to the same machine; it is not a remote-device address.",
            "caution": "A local-only bind can be intentional for a development service.",
        }
    if address.is_unspecified:
        return {
            "address": str(address),
            "scope": "all_ipv4_interfaces",
            "explanation": "This wildcard address means the service is bound to all local IPv4 interfaces.",
            "caution": "Binding to all interfaces does not mean access is safe or permitted; exposure depends on separate network controls.",
        }

    return {
        "address": str(address),
        "scope": "specific_interface",
        "explanation": "This is a specific IPv4 address, not the loopback or wildcard address.",
        "caution": "The address alone does not prove that a service is reachable.",
    }
