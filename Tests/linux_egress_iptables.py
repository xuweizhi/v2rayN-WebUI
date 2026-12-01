"""Exercise the iptables/ip6tables egress backend in a fresh network namespace."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "deploy/linux-egress/egress-iptables.py"
SPEC = importlib.util.spec_from_file_location("egress_iptables", SCRIPT)
egress = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(egress)


class IptablesEgressTests(unittest.TestCase):
    def setUp(self):
        if Path("/proc/self/ns/net").readlink() == Path("/proc/1/ns/net").readlink():
            self.fail("Start in a fresh network namespace with unshare --net")
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        egress.PREFERENCE = Path(root.name) / "enabled"
        self.assertFalse(egress.is_live())

    def test_toggle_and_restore(self):
        egress.set_enabled(True)
        self.assertTrue(egress.is_live())
        egress.set_enabled(True)
        self.assertTrue(egress.is_live())
        self.assertTrue(egress.PREFERENCE.exists())

        for tool in egress.TOOLS:
            egress.disable_tool(tool)
        self.assertFalse(egress.is_live())
        egress.apply(egress.PREFERENCE.exists())
        self.assertTrue(egress.is_live())

        egress.set_enabled(False)
        egress.set_enabled(False)
        self.assertFalse(egress.is_live())
        self.assertFalse(egress.PREFERENCE.exists())

    def test_external_rule_is_preserved(self):
        egress.set_enabled(True)
        for tool in egress.TOOLS:
            self.addCleanup(egress.disable_tool, tool)
        egress.ipt(egress.TOOLS[0], "-A", egress.CHAIN, "-j", "RETURN")
        for enabled in (True, False):
            with self.assertRaises(egress.Conflict):
                egress.set_enabled(enabled)
        self.assertTrue(egress.PREFERENCE.exists())


if __name__ == "__main__":
    unittest.main()
