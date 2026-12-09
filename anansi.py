"""USB HID driver for the Razer Anansi (1532:010F).

The Anansi speaks Razer's classic 90-byte feature-report protocol on its third
HID interface (MI_02). Findings from probing the real keyboard:

  * class 0x03 controls LEDs:  0x00 state, 0x01 rgb, 0x02 effect, 0x03 brightness
    (0x80..0x83 read them back).  Args: [store, led, ...]
  * store 0x01 = VARSTORE (persisted on the keyboard), 0x00 = NOSTORE (RAM only).
    NOSTORE writes change the live LEDs without touching flash, so software
    effects can stream at 60 fps forever without wearing the keyboard out.
  * LEDs: 0x05 backlight (all keys, RGB), 0x07 macro-record LED, 0x08 gaming-mode LED.
  * Effect codes 0..6 are all accepted; 0 static, 1 blink, 2 pulsate, 4 spectrum.
  * The keyboard accepts >1500 commands/second, far beyond what effects need.
"""
import threading
import time

import hid

VID, PID = 0x1532, 0x010F
NOSTORE, VARSTORE = 0x00, 0x01
LED_BACKLIGHT, LED_MACRO, LED_GAME = 0x05, 0x07, 0x08
EFFECT_STATIC, EFFECT_BLINK, EFFECT_PULSATE, EFFECT_SPECTRUM = 0, 1, 2, 4
STATUS = {0: "new", 1: "busy", 2: "ok", 3: "failure", 4: "timeout", 5: "not supported"}


class NotFound(Exception):
    pass


def build_report(cls, cmd, args=b"", size=None, tid=0xFF):
    r = bytearray(90)
    r[1] = tid
    r[5] = len(args) if size is None else size
    r[6], r[7] = cls, cmd
    r[8:8 + len(args)] = bytes(args)
    crc = 0
    for b in r[2:88]:
        crc ^= b
    r[88] = crc
    return bytes(r)


class Anansi:
    def __init__(self):
        self._h = None
        self._lock = threading.Lock()
        self.path = None
        self.writes = 0
        self.errors = 0
        self.firmware = None
        self.serial = None
        self.log = []

    # ------------------------------------------------------------ connection
    @property
    def connected(self):
        return self._h is not None

    def open(self):
        with self._lock:
            if self._h:
                return True
            devs = [d for d in hid.enumerate(VID, PID) if d["interface_number"] == 2]
            if not devs:
                raise NotFound("Razer Anansi not found")
            h = hid.device()
            h.open_path(devs[0]["path"])
            self._h, self.path = h, devs[0]["path"]
        try:
            fw = self.query(0x00, 0x81, size=2)
            self.firmware = f"v{fw[0]}.{fw[1]:02d}" if fw else None
            sn = self.query(0x00, 0x82, size=0x16)
            self.serial = "".join(chr(c) for c in sn if 32 < c < 127) if sn else None
        except OSError:
            pass
        self._note("Connected to Razer Anansi")
        return True

    def close(self):
        with self._lock:
            if self._h:
                try:
                    self._h.close()
                except Exception:
                    pass
            self._h = None

    def _note(self, t):
        self.log.append({"t": time.time(), "text": t})
        self.log = self.log[-60:]

    # ------------------------------------------------------------ transport
    def send(self, cls, cmd, args=b"", size=None):
        """Fire-and-forget command (used for streaming)."""
        with self._lock:
            if not self._h:
                raise OSError("not connected")
            try:
                self._h.send_feature_report(b"\x00" + build_report(cls, cmd, args, size))
                self.writes += 1
            except (OSError, ValueError) as e:
                self.errors += 1
                self._h = None
                raise OSError(str(e))

    def query(self, cls, cmd, args=b"", size=None):
        """Send a command and return the reply's argument bytes (None if the keyboard refused)."""
        with self._lock:
            if not self._h:
                raise OSError("not connected")
            try:
                self._h.send_feature_report(b"\x00" + build_report(cls, cmd, args, size))
                self.writes += 1
                time.sleep(0.002)
                r = bytes(self._h.get_feature_report(0, 91))[1:]
            except (OSError, ValueError) as e:
                self.errors += 1
                self._h = None
                raise OSError(str(e))
        if r[0] != 2:
            return None
        return list(r[8:8 + max(r[5], 1)])

    def raw(self, cls, cmd, args, size=None):
        """Power-user console: returns status name and reply bytes."""
        with self._lock:
            if not self._h:
                raise OSError("not connected")
            self._h.send_feature_report(b"\x00" + build_report(cls, cmd, args, size))
            self.writes += 1
            time.sleep(0.005)
            r = bytes(self._h.get_feature_report(0, 91))[1:]
        return {"status": STATUS.get(r[0], hex(r[0])), "class": r[6], "cmd": r[7],
                "size": r[5], "data": list(r[8:8 + r[5]])}

    # ------------------------------------------------------------ lighting
    def set_rgb(self, rgb, led=LED_BACKLIGHT, store=NOSTORE):
        r, g, b = (max(0, min(255, int(v))) for v in rgb)
        self.send(0x03, 0x01, [store, led, r, g, b])

    def set_effect(self, effect, led=LED_BACKLIGHT, store=VARSTORE):
        self.send(0x03, 0x02, [store, led, effect])

    def set_brightness(self, v, led=LED_BACKLIGHT, store=NOSTORE):
        self.send(0x03, 0x03, [store, led, max(0, min(255, int(v)))])

    def set_led(self, on, led, store=NOSTORE):
        self.send(0x03, 0x00, [store, led, 1 if on else 0])

    def read_state(self, led=LED_BACKLIGHT, store=VARSTORE):
        out = {}
        for key, cmd, size in (("on", 0x80, 3), ("rgb", 0x81, 5), ("effect", 0x82, 3), ("brightness", 0x83, 3)):
            r = self.query(0x03, cmd, [store, led], size)
            if r:
                out[key] = r[2:5] if key == "rgb" else r[2]
        return out

    def write_onboard(self, mode, rgb, brightness):
        """Persist a hardware mode so the keyboard keeps it without this app."""
        effect = {"static": EFFECT_STATIC, "spectrum": EFFECT_SPECTRUM,
                  "breathing": EFFECT_PULSATE, "blink": EFFECT_BLINK}.get(mode, EFFECT_STATIC)
        for store in (VARSTORE, NOSTORE):
            self.set_led(True, LED_BACKLIGHT, store)
            self.set_rgb(rgb, LED_BACKLIGHT, store)
            self.set_brightness(brightness, LED_BACKLIGHT, store)
            self.send(0x03, 0x02, [store, LED_BACKLIGHT, effect])
        self._note(f"Saved onboard lighting: {mode}")
