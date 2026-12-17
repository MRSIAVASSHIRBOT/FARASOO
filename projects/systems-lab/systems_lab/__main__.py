from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Sequence

from .diagnostics import ScenarioError, analyze_web_scenario, load_web_scenario
from .dns_trace import DnsTraceError, trace_dns_records
from .network_bind import classify_bind_address


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Offline systems and networking learning scenarios."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    analyze = commands.add_parser("analyze", help="Analyze a supplied web-flow JSON scenario.")
    analyze.add_argument("scenario", type=Path)

    dns = commands.add_parser("trace-dns", help="Trace supplied .test CNAME/A records.")
    dns.add_argument("records", type=Path)
    dns.add_argument("name")

    bind = commands.add_parser("classify-bind", help="Explain the scope of a supplied IPv4 bind address.")
    bind.add_argument("address")

    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        if args.command == "analyze":
            result = analyze_web_scenario(load_web_scenario(args.scenario))
        elif args.command == "trace-dns":
            records = json.loads(args.records.read_text(encoding="utf-8"))
            result = trace_dns_records(records, args.name)
        else:
            result = classify_bind_address(args.address)
    except (OSError, json.JSONDecodeError, ScenarioError, DnsTraceError, ValueError) as exc:
        print(f"Could not analyze the supplied lab data: {exc}")
        return 1

    print(json.dumps(result, ensure_ascii=False, indent=2))
    print("این خروجی فقط تحلیل دادهٔ نمونه است؛ هیچ شبکه یا سرویسی بررسی نشده است.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
