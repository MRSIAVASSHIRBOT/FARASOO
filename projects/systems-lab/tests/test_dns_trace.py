import unittest

from systems_lab.dns_trace import DnsTraceError, trace_dns_records


RECORDS = {
    "www.lab.test": {"type": "CNAME", "value": "edge.lab.test"},
    "edge.lab.test": {"type": "A", "value": "192.0.2.10"},
    "api.lab.test": {"type": "A", "value": "192.0.2.20"},
}


class DnsTraceTests(unittest.TestCase):
    def test_traces_cname_to_a_without_querying_dns(self) -> None:
        result = trace_dns_records(RECORDS, "www.lab.test")
        self.assertEqual(result["chain"], ["www.lab.test", "edge.lab.test"])
        self.assertEqual(result["address"], "192.0.2.10")

    def test_direct_a_record_has_one_name_in_chain(self) -> None:
        result = trace_dns_records(RECORDS, "api.lab.test")
        self.assertEqual(result["chain"], ["api.lab.test"])
        self.assertEqual(result["address"], "192.0.2.20")

    def test_cname_loop_and_missing_record_are_rejected(self) -> None:
        loop = {
            "one.lab.test": {"type": "CNAME", "value": "two.lab.test"},
            "two.lab.test": {"type": "CNAME", "value": "one.lab.test"},
        }
        with self.assertRaises(DnsTraceError):
            trace_dns_records(loop, "one.lab.test")
        with self.assertRaises(DnsTraceError):
            trace_dns_records(RECORDS, "missing.lab.test")

    def test_only_reserved_test_names_and_supported_records_are_accepted(self) -> None:
        with self.assertRaises(DnsTraceError):
            trace_dns_records(RECORDS, "example.com")
        unsupported = {"www.lab.test": {"type": "AAAA", "value": "2001:db8::1"}}
        with self.assertRaises(DnsTraceError):
            trace_dns_records(unsupported, "www.lab.test")

    def test_malformed_record_types_and_invalid_hop_limits_are_rejected(self) -> None:
        malformed = {"www.lab.test": {"type": ["A"], "value": "192.0.2.10"}}
        with self.assertRaises(DnsTraceError):
            trace_dns_records(malformed, "www.lab.test")
        with self.assertRaises(DnsTraceError):
            trace_dns_records(RECORDS, "www.lab.test", max_hops=0)
        with self.assertRaises(DnsTraceError):
            trace_dns_records(RECORDS, "www.lab.test", max_hops=True)

    def test_duplicate_normalized_owner_names_are_rejected(self) -> None:
        duplicate = {
            "www.lab.test": {"type": "A", "value": "192.0.2.10"},
            "WWW.LAB.TEST.": {"type": "A", "value": "192.0.2.11"},
        }
        with self.assertRaises(DnsTraceError):
            trace_dns_records(duplicate, "www.lab.test")

    def test_invalid_ipv4_value_is_rejected(self) -> None:
        invalid = {"www.lab.test": {"type": "A", "value": "999.1.1.1"}}
        with self.assertRaises(DnsTraceError):
            trace_dns_records(invalid, "www.lab.test")


if __name__ == "__main__":
    unittest.main()
