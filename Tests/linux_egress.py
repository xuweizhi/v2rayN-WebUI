"""Exercise the actual nftables transaction in a fresh network namespace."""
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "deploy/linux-egress"))
import egress


class EgressTests(unittest.TestCase):
    def setUp(self):
        if Path("/proc/self/ns/net").readlink() == Path("/proc/1/ns/net").readlink():
            self.fail("Start in a fresh network namespace with unshare --net")
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        egress.PREFERENCE = Path(root.name) / "enabled"
        self.assertIsNone(egress.live_handle())

    def test_toggle_and_restore(self):
        egress.set_enabled(True)
        first = egress.live_handle()
        self.assertIsNotNone(first)
        egress.set_enabled(True)
        self.assertEqual(egress.live_handle(), first)
        self.assertTrue(egress.PREFERENCE.exists())
        egress.nft("delete", "table", "inet", egress.TABLE)
        egress.apply(egress.PREFERENCE.exists())
        self.assertIsNotNone(egress.live_handle())
        egress.set_enabled(False)
        egress.set_enabled(False)
        self.assertIsNone(egress.live_handle())
        self.assertFalse(egress.PREFERENCE.exists())

    def test_external_rule_is_preserved(self):
        egress.set_enabled(True)
        self.addCleanup(egress.nft, "delete", "table", "inet", egress.TABLE)
        egress.nft("add", "rule", "inet", egress.TABLE, "output", "counter")
        for enabled in (True, False):
            with self.assertRaises(egress.Conflict):
                egress.set_enabled(enabled)
        self.assertTrue(egress.PREFERENCE.exists())


if __name__ == "__main__":
    unittest.main()
