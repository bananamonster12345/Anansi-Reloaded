"""Programmable keys: remapping for the Anansi's M1-M5 macro keys and T1-T7 thumb keys.

The macro keys have no codes of their own. The keyboard sends whatever key is stored
for each of them in its own memory (Synapse wrote = - 0 9 8 to the keyboard this was
built on; another keyboard may send something else). So each macro key is learned:
press it once and the app remembers which code it sends. From then on that code is
intercepted in the keyboard hook and runs the action bound to it in the active profile.

What a key sends is learned as one of three triggers:
  "187:0"            a single key: swallowed and replaced by the action
  "162:0+187:0"      modifiers plus a key: the key is swallowed while exactly those
                     modifiers are held
  "162:0+160:0"      modifiers only (how the thumb keys usually come set up): the
                     modifiers pass through untouched and the action runs when they are
                     tapped on their own, released quickly with no other key or click

Learning only ever listens; nothing is written to the keyboard.

Every keystroke the app types carries sources.SELF_TAG, so macro output passes
straight through the hook and can never trigger another macro.
"""
import ctypes
import os
import queue
import threading
import time
from ctypes import wintypes as W

from sources import SELF_TAG

user32 = ctypes.WinDLL("user32", use_last_error=True)

MACRO_KEYS = ("M1", "M2", "M3", "M4", "M5", "T1", "T2", "T3", "T4", "T5", "T6", "T7")
MOD_VK = {160, 161, 162, 163, 164, 165, 91, 92}
MASK_VK = {164, 165, 91, 92}       # Alt and Win open menus when tapped alone
VK_MASK = 0xE8                     # unassigned key, sent to stop that happening
TAP_MAX = 0.6                      # seconds: a modifier-only trigger must be a quick tap


def parse_code(code):
    """'162:0+187:0' -> (frozenset of modifier codes, key code or None)."""
    mods, key = set(), None
    for part in str(code).split("+"):
        if not part:
            continue
        if int(part.split(":")[0]) in MOD_VK:
            mods.add(part)
        elif key is None:
            key = part
    return frozenset(mods), key


def _mouse_clicked():
    """True if a mouse button was pressed since the last call (Ctrl+click is not a tap)."""
    return any(user32.GetAsyncKeyState(vk) & 0x8001 for vk in (1, 2, 4, 5, 6))
INPUT_KEYBOARD = 1
KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP, KEYEVENTF_UNICODE, KEYEVENTF_SCANCODE = 0x1, 0x2, 0x4, 0x8
MEDIA = {"play": 0xB3, "next": 0xB0, "prev": 0xB1, "stop": 0xB2, "volup": 0xAF, "voldown": 0xAE, "mute": 0xAD}
# keys that only exist as virtual keys (no scan code that games understand)
VK_ONLY = set(MEDIA.values()) | set(range(0xA6, 0xB8))
# keys that sit on the extended (E0) scan-code page: navigation block, arrows, right-hand
# modifiers, Win/Menu, keypad divide. Without the flag they would come out as keypad keys.
EXT_VK = {0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2C, 0x2D, 0x2E, 0x5B, 0x5C, 0x5D, 0x6F, 0x90, 0xA3, 0xA5}
MAX_STEPS, MAX_DELAY_MS, MAX_TEXT = 400, 10000, 2000


class KEYBDINPUT(ctypes.Structure):
    _fields_ = [("wVk", W.WORD), ("wScan", W.WORD), ("dwFlags", W.DWORD), ("time", W.DWORD),
                ("dwExtraInfo", ctypes.c_size_t)]


class MOUSEINPUT(ctypes.Structure):
    _fields_ = [("dx", W.LONG), ("dy", W.LONG), ("mouseData", W.DWORD), ("dwFlags", W.DWORD),
                ("time", W.DWORD), ("dwExtraInfo", ctypes.c_size_t)]


class _U(ctypes.Union):
    _fields_ = [("ki", KEYBDINPUT), ("mi", MOUSEINPUT)]


class INPUT(ctypes.Structure):
    _fields_ = [("type", W.DWORD), ("u", _U)]


user32.SendInput.argtypes = (W.UINT, ctypes.POINTER(INPUT), ctypes.c_int)
user32.SendInput.restype = W.UINT
user32.MapVirtualKeyW.argtypes = (W.UINT, W.UINT)
user32.MapVirtualKeyW.restype = W.UINT


def _key_input(vk, up=False, ext=False):
    i = INPUT(type=INPUT_KEYBOARD)
    scan = 0 if vk in VK_ONLY else user32.MapVirtualKeyW(vk, 4)     # MAPVK_VK_TO_VSC_EX
    if (scan & 0xFF00) in (0xE000, 0xE100) or vk in EXT_VK:
        ext = True
    scan &= 0xFF
    flags = (KEYEVENTF_KEYUP if up else 0) | (KEYEVENTF_EXTENDEDKEY if ext or vk in VK_ONLY else 0)
    if scan:
        # Scan codes too, so games that read raw scan codes (DirectInput) see the key.
        flags |= KEYEVENTF_SCANCODE
    i.u.ki = KEYBDINPUT(vk if not scan else 0, scan, flags, 0, SELF_TAG)
    return i


def send_keys(events):
    """events: [(vk, up, ext)]. Sent in one batch so nothing can slip in between."""
    if not events:
        return
    arr = (INPUT * len(events))(*[_key_input(vk, up, ext) for vk, up, ext in events])
    user32.SendInput(len(events), arr, ctypes.sizeof(INPUT))


def type_text(text):
    out = []
    for ch in text:
        if ch == "\n":
            out += [_key_input(0x0D), _key_input(0x0D, True)]
            continue
        b = ch.encode("utf-16-le")
        for j in range(0, len(b), 2):
            unit = int.from_bytes(b[j:j + 2], "little")
            for up in (False, True):
                i = INPUT(type=INPUT_KEYBOARD)
                i.u.ki = KEYBDINPUT(0, unit, KEYEVENTF_UNICODE | (KEYEVENTF_KEYUP if up else 0), 0, SELF_TAG)
                out.append(i)
    for k in range(0, len(out), 64):          # small batches so slow apps keep up
        part = out[k:k + 64]
        user32.SendInput(len(part), (INPUT * len(part))(*part), ctypes.sizeof(INPUT))
        time.sleep(0.004)


# ------------------------------------------------------------------ actions
def clean_action(a):
    """Validate an action from the UI; returns a safe copy or None for 'do nothing'."""
    if not isinstance(a, dict):
        return None
    t = a.get("type")

    def key(k):
        return {"vk": max(1, min(254, int(k["vk"]))), "ext": bool(k.get("ext"))}
    if t == "disable":
        return {"type": "disable"}
    if t == "keys":
        keys = [key(k) for k in a.get("keys", [])][:6]
        return {"type": "keys", "keys": keys, "hold": bool(a.get("hold"))} if keys else None
    if t == "text":
        txt = str(a.get("text", ""))[:MAX_TEXT]
        return {"type": "text", "text": txt} if txt else None
    if t == "macro":
        steps = []
        for s in a.get("steps", [])[:MAX_STEPS]:
            steps.append({**key(s), "up": bool(s.get("up")), "ms": max(0, min(MAX_DELAY_MS, int(s.get("ms", 0))))})
        if not steps:
            return None
        return {"type": "macro", "steps": steps,
                "repeat": a.get("repeat") if a.get("repeat") in ("once", "held", "toggle") else "once",
                "count": max(1, min(99, int(a.get("count", 1)))),
                "timing": a.get("timing") if a.get("timing") in ("recorded", "fixed", "none") else "recorded",
                "delay": max(0, min(MAX_DELAY_MS, int(a.get("delay", 30))))}
    if t == "launch":
        tgt = str(a.get("target", "")).strip()[:1000]
        return {"type": "launch", "target": tgt} if tgt else None
    if t == "media" and a.get("what") in MEDIA:
        return {"type": "media", "what": a["what"]}
    if t == "profile" and isinstance(a.get("what"), str) and a["what"]:
        return {"type": "profile", "what": a["what"][:60]}
    if t == "lights" and a.get("what") in ("toggle", "next_effect", "prev_effect", "bright_up", "bright_down"):
        return {"type": "lights", "what": a["what"]}
    return None


class Macros:
    """Owned by the tray service. intercept() runs inside the keyboard hook, so it only
    does dictionary lookups and hands work to a worker thread."""

    def __init__(self, on_app_action):
        self.on_app_action = on_app_action     # fn(kind, what) for profile and lighting actions
        self.learned = {}          # trigger code -> "M1"
        self.note = None           # fn(name, down, t): show a fired key in the live views
        self._keytrig = {}         # key code -> {frozenset(mods): name}
        self._chords = {}          # frozenset(mods) -> name (modifier-only triggers)
        self._mods = set()         # modifier codes held right now
        self._tap = None           # modifier-only tap in progress: {"peak", "t", "clean"}
        self._keyname = {}         # key code -> name it fired as, so its release matches
        self._learn_mods = []
        self.binds = {}            # "M1" -> action
        self.enabled = True
        self.learning = None       # macro key waiting to be learned
        self.learned_event = None  # (name, code, t) after a successful learn, for the UI
        self.fired = None          # (name, t): last macro key pressed, for the UI
        self._swallow_up = set()
        self._held = set()
        self._loops = {}           # name -> threading.Event that stops a running macro
        self._q = queue.Queue()
        threading.Thread(target=self._worker, daemon=True, name="macros").start()

    # -------------------------------------------------------------- config
    def configure(self, learned_by_name, binds, enabled=True):
        self.learned = {code: name for name, code in (learned_by_name or {}).items() if name in MACRO_KEYS and code}
        self.binds = {n: a for n, a in (binds or {}).items() if n in MACRO_KEYS and a}
        keytrig, chords = {}, {}
        for code, name in self.learned.items():
            mods, key = parse_code(code)
            if key:
                keytrig.setdefault(key, {})[mods] = name
            elif mods:
                chords[mods] = name
        self._keytrig, self._chords = keytrig, chords
        self.enabled = enabled
        for name in list(self._loops):
            if name not in self.binds:
                self.stop(name)

    def active(self):
        """Whether the keyboard hook is needed for macros right now."""
        if self.learning:
            return True
        return self.enabled and any(self.binds.get(n) for n in self.learned.values())

    def learn(self, name):
        self.learning = name if name in MACRO_KEYS else None
        self._learn_t = time.time()
        self._learn_mods = []

    # -------------------------------------------------------------- hook side
    def intercept(self, kid, down):
        is_mod = int(kid.split(":")[0]) in MOD_VK
        now = time.time()
        if is_mod:
            r = self._track_mods(kid, down, now)
        elif down:
            self._mods_used()
        if self.learning:
            if now - self._learn_t > 20:
                self.learning = None
            elif self._learn(kid, down, is_mod, now):
                return None if is_mod else self.learning_done
        if is_mod:
            return r
        if not down and kid in self._swallow_up:
            self._swallow_up.discard(kid)
            return self._keyname.pop(kid, None) or self.learned.get(kid, "M?")
        if down:
            trig = self._keytrig.get(kid)
            if not trig:
                return None
            mods = frozenset(self._mods)
            name = trig.get(mods) or trig.get(frozenset())
            if not name and down:
                return None
            self._keyname[kid] = name
        else:
            name = self._keyname.get(kid)
            if not name:
                return None
        if not self.enabled:
            return None
        act = self.binds.get(name)
        if not act:
            if not down:
                self._keyname.pop(kid, None)
            return None                         # unbound: the key works as it always did
        if down:
            if name in self._held:              # Windows auto-repeat while held
                return name
            self._held.add(name)
            self.fired = (name, now)
        else:
            self._held.discard(name)
            self._keyname.pop(kid, None)
        self._q.put((name, down, act))
        return name

    # learning ------------------------------------------------------------
    def _learn(self, kid, down, is_mod, now):
        """Collect what a programmable key sends. True once learned."""
        if down and is_mod:
            if kid not in self._learn_mods:
                self._learn_mods.append(kid)
            return False
        if down:                                 # a real key: modifiers so far + this key
            code = "+".join(sorted(self._learn_mods) + [kid])
        elif is_mod and self._learn_mods:        # modifiers only, now being released
            code = "+".join(sorted(self._learn_mods))
        else:
            return False
        name, self.learning = self.learning, None
        self.learning_done = name
        self.learned = {c: n for c, n in self.learned.items() if n != name and c != code}
        self.learned[code] = name
        self.configure({n: c for c, n in self.learned.items()}, self.binds, self.enabled)
        self.learned_event = (name, code, now)
        if not is_mod:
            self._swallow_up.add(kid)
            self._keyname[kid] = name
        self._tap = None                         # the learning press itself never fires
        return True

    # modifier-only triggers ----------------------------------------------
    def _mods_used(self):
        if self._tap:
            self._tap["clean"] = False

    def _track_mods(self, kid, down, now):
        """Follow Ctrl/Shift/Alt/Win. Returns a name only to swallow an Alt/Win release
        (replayed with a mask key so it doesn't open a menu)."""
        if down:
            if kid in self._mods:
                return None                     # auto-repeat
            if not self._mods:
                _mouse_clicked()                # reset the "clicked since" bits
                self._tap = {"peak": set(), "t": now, "clean": bool(self._chords)}
            self._mods.add(kid)
            if self._tap:
                self._tap["peak"] |= self._mods
            return None
        self._mods.discard(kid)
        tap = self._tap
        if not tap or not tap["clean"]:
            if not self._mods:
                self._tap = None
            return None
        peak = frozenset(tap["peak"])
        name = self._chords.get(peak)
        act = name and self.enabled and self.binds.get(name)
        swallow = None
        if act and int(kid.split(":")[0]) in MASK_VK:
            vk, ext = int(kid.split(":")[0]), kid.endswith(":1")
            send_keys([(VK_MASK, False, False), (VK_MASK, True, False), (vk, True, ext)])
            swallow = name
        if not self._mods:
            self._tap = None
            if act and now - tap["t"] <= TAP_MAX and not _mouse_clicked():
                self.fired = (name, now)
                if self.note:
                    self.note(name, True, now)
                    self.note(name, False, now)
                self._q.put((name, True, act))
                self._q.put((name, False, act))
        return swallow

    # -------------------------------------------------------------- running
    def test(self, name):
        act = self.binds.get(name)
        if act:
            self._q.put((name, True, act))
            self._q.put((name, False, act))
            self.fired = (name, time.time())

    def stop(self, name=None):
        for n in ([name] if name else list(self._loops)):
            ev = self._loops.pop(n, None)
            if ev:
                ev.set()

    def _worker(self):
        while True:
            name, down, act = self._q.get()
            try:
                self._run(name, down, act)
            except Exception:
                pass

    def _run(self, name, down, act):
        t = act["type"]
        if t == "keys":
            ks = [(k["vk"], k["ext"]) for k in act["keys"]]
            if act.get("hold"):                 # mirror the macro key: held while it is held
                send_keys([(vk, not down, ext) for vk, ext in (ks if down else reversed(ks))])
            elif down:
                send_keys([(vk, False, ext) for vk, ext in ks] + [(vk, True, ext) for vk, ext in reversed(ks)])
            return
        if t == "macro":
            rep = act["repeat"]
            if rep == "held" and not down:
                self.stop(name)
            elif down:
                if rep == "toggle" and name in self._loops:
                    self.stop(name)
                    return
                self.stop(name)
                ev = threading.Event()
                self._loops[name] = ev
                threading.Thread(target=self._play, args=(name, act, ev), daemon=True).start()
            return
        if not down:
            return
        if t == "text":
            type_text(act["text"])
        elif t == "media":
            vk = MEDIA[act["what"]]
            send_keys([(vk, False, True), (vk, True, True)])
        elif t == "launch":
            os.startfile(act["target"])
        elif t in ("profile", "lights"):
            self.on_app_action(t, act["what"])

    def _play(self, name, act, ev):
        held = {}
        loops = act["count"] if act["repeat"] == "once" else 10 ** 9
        try:
            for _ in range(loops):
                for s in act["steps"]:
                    ms = s["ms"] if act["timing"] == "recorded" else act["delay"] if act["timing"] == "fixed" else 0
                    if ms and ev.wait(ms / 1000):
                        return
                    if ev.is_set():
                        return
                    send_keys([(s["vk"], s["up"], s["ext"])])
                    if s["up"]:
                        held.pop(s["vk"], None)
                    else:
                        held[s["vk"]] = s["ext"]
                if act["repeat"] != "once" and ev.wait(0.01):
                    return
        finally:
            # never leave a key stuck down, however the macro ended
            send_keys([(vk, True, ext) for vk, ext in held.items()])
            if self._loops.get(name) is ev:
                self._loops.pop(name, None)

    def running(self):
        return sorted(self._loops)
