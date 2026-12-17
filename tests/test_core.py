"""Tests for the parts of Anansi Reloaded that run without the keyboard.

Run from the repository root (Windows, Python 3.10+):

    python -m unittest discover tests

The hidapi module is replaced by a stub, so no keyboard or driver is needed.
"""
import os
import sys
import types
import unittest

sys.modules.setdefault("hid", types.ModuleType("hid"))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import engine as E          # noqa: E402
import service as SV        # noqa: E402

HTML = 'red"></i><img src=x onerror=alert(1)><i x="'


class CleanParams(unittest.TestCase):
    """Issue #1: effect settings are checked against the effect's schema."""

    def test_rejects_html_in_colours_and_palettes(self):
        self.assertEqual(E.clean_params("static", {"color": HTML}), {})
        self.assertEqual(E.clean_params("cycle", {"colors": [HTML, "#ff0000", "#00ff00"]}),
                         {"colors": ["#ff0000", "#00ff00"]})

    def test_every_default_is_valid(self):
        for eid in E.EFFECTS:
            with self.subTest(effect=eid):
                self.assertEqual(E.clean_params(eid, E.defaults(eid)), E.defaults(eid))

    def test_keeps_valid_values(self):
        p = {"color": "#44D62C"}
        self.assertEqual(E.clean_params("static", p), p)
        good = {"period": 4.5, "curve": "ease", "a": "#000000", "b": "#ffffff"}
        self.assertEqual(E.clean_params("breathe", good), good)

    def test_palette_length_limits(self):
        self.assertEqual(E.clean_params("cycle", {"colors": ["#ffffff"]}), {})      # min 2
        many = ["#000000"] * 20
        self.assertEqual(len(E.clean_params("cycle", {"colors": many})["colors"]), 8)

    def test_ranges_are_clamped_and_typed(self):
        self.assertEqual(E.clean_params("breathe", {"period": 999}), {"period": 12})
        self.assertEqual(E.clean_params("breathe", {"period": "x"}), {})
        self.assertEqual(E.clean_params("breathe", {"period": float("nan")}), {})
        self.assertEqual(E.clean_params("reactive", {"decay": "500"}), {"decay": 500})

    def test_selects_text_and_unknown_keys(self):
        self.assertEqual(E.clean_params("breathe", {"curve": "<b>"}), {})
        self.assertEqual(E.clean_params("morse", {"text": "x" * 100})["text"], "x" * 40)
        self.assertEqual(E.clean_params("static", {"evil": 1}), {})
        self.assertEqual(E.clean_params("no-such-effect", {"color": "#ffffff"}), {})
        self.assertEqual(E.clean_params("static", "not a dict"), {})

    def test_imported_profile_is_cleaned(self):
        q = SV.imported_profile("X", {"effect": "static", "params": {"static": {"color": HTML},
                                                                     "cycle": {"colors": [HTML]}}})
        self.assertEqual(q["params"], {"static": {}, "cycle": {}})


class UnpluggedDevice:
    """Stands in for anansi.Anansi with the keyboard unplugged."""
    connected = False

    def open(self):
        raise OSError("Razer Anansi not found")

    def still_there(self):
        return False

    def close(self):
        pass

    def _note(self, text):
        pass


class EngineWhileUnplugged(unittest.TestCase):
    """Issue #4: configure() must not wait for the reconnect attempt."""

    def test_configure_stays_fast(self):
        import sources as S
        eng = E.Engine(UnpluggedDevice(), S.KeyHook())
        try:
            eng.configure(effect="spectrum")           # an animated effect keeps the loop busy
            import time
            worst = 0.0
            for _ in range(15):
                t0 = time.perf_counter()
                eng.configure(brightness=50)
                worst = max(worst, time.perf_counter() - t0)
                time.sleep(0.1)
            self.assertLess(worst, 0.2)
        finally:
            eng.stop()
            eng.wake()


if __name__ == "__main__":
    unittest.main()
