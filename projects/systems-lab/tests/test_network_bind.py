import unittest

from systems_lab.network_bind import classify_bind_address


class BindAddressTests(unittest.TestCase):
    def test_loopback_scope_is_explained(self) -> None:
        result = classify_bind_address("127.0.0.1")
        self.assertEqual(result["scope"], "loopback")
        self.assertIn("same machine", result["explanation"])

    def test_wildcard_scope_is_explained_with_caution(self) -> None:
        result = classify_bind_address("0.0.0.0")
        self.assertEqual(result["scope"], "all_ipv4_interfaces")
        self.assertIn("does not mean access is safe", result["caution"])

    def test_specific_address_does_not_claim_reachability(self) -> None:
        result = classify_bind_address("192.0.2.10")
        self.assertEqual(result["scope"], "specific_interface")
        self.assertIn("does not prove", result["caution"])

    def test_invalid_and_ipv6_addresses_are_rejected(self) -> None:
        with self.assertRaises(ValueError):
            classify_bind_address("not-an-address")
        with self.assertRaises(ValueError):
            classify_bind_address("::1")


if __name__ == "__main__":
    unittest.main()
