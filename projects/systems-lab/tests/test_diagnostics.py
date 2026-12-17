import unittest

from systems_lab.diagnostics import ScenarioError, analyze_web_scenario, validate_web_scenario


def scenario(**overrides):
    value = {
        "schema_version": 1,
        "name": "test-flow",
        "dns_resolved": True,
        "tcp_connected": True,
        "tls_valid": True,
        "http_response_received": True,
    }
    value.update(overrides)
    return value


class WebFlowDiagnosticsTests(unittest.TestCase):
    def test_complete_flow_reports_all_stages(self) -> None:
        result = analyze_web_scenario(scenario())
        self.assertEqual(result["status"], "complete")
        self.assertEqual(result["completed_stages"], ["DNS", "TCP", "TLS", "HTTP"])
        self.assertIsNone(result["first_unconfirmed_stage"])

    def test_first_unconfirmed_stage_is_reported(self) -> None:
        result = analyze_web_scenario(scenario(tls_valid=False, http_response_received=False))
        self.assertEqual(result["status"], "incomplete")
        self.assertEqual(result["completed_stages"], ["DNS", "TCP"])
        self.assertEqual(result["first_unconfirmed_stage"], "TLS")

    def test_inconsistent_later_stage_is_rejected(self) -> None:
        with self.assertRaises(ScenarioError):
            validate_web_scenario(scenario(dns_resolved=False))
        with self.assertRaises(ScenarioError):
            validate_web_scenario(scenario(tls_valid=False, http_response_received=True))

    def test_unknown_fields_and_non_boolean_observations_are_rejected(self) -> None:
        bad = scenario(extra="not supported")
        with self.assertRaises(ScenarioError):
            validate_web_scenario(bad)
        bad = scenario(tcp_connected=1)
        with self.assertRaises(ScenarioError):
            validate_web_scenario(bad)


if __name__ == "__main__":
    unittest.main()
