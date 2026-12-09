/* Anansi Reloaded - Macro Keys (M1-M5 macro keys, T1-T7 thumb keys): page, and the editor Key Lab borrows */
const MAC = (() => {
  const MKEYS = ['M1', 'M2', 'M3', 'M4', 'M5'], TKEYS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const KEYS = [...MKEYS, ...TKEYS];
  const kname = k => (k[0] === 'T' ? 'Thumb key ' : 'Macro key ') + k;
  const TYPES = [
    ['none', 'Default', 'Works as it always has'], ['keys', 'Shortcut', 'A key or key combination'],
    ['macro', 'Macro', 'A recorded sequence'], ['text', 'Text', 'Types a phrase'],
    ['media', 'Media', 'Play, skip, volume'], ['launch', 'Launch', 'An app, file or website'],
    ['profile', 'Profile', 'Switch lighting profile'], ['lights', 'Lighting', 'Effects and brightness'],
    ['disable', 'Disable', 'Does nothing'],
  ];
  const MEDIA = [['play', 'Play / Pause'], ['next', 'Next track'], ['prev', 'Previous track'], ['stop', 'Stop'],
    ['volup', 'Volume up'], ['voldown', 'Volume down'], ['mute', 'Mute']];
  const LIGHTS = [['toggle', 'Lights on / off'], ['next_effect', 'Next effect'], ['prev_effect', 'Previous effect'],
    ['bright_up', 'Brighter'], ['bright_down', 'Dimmer']];
  // e.code values that sit on the extended scan-code page (so the right key is replayed)
  const EXT = new Set(['ControlRight', 'AltRight', 'NumpadEnter', 'NumpadDivide', 'Insert', 'Delete', 'Home', 'End', 'PageUp',
    'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'MetaLeft', 'MetaRight', 'ContextMenu', 'PrintScreen', 'NumLock']);
  const VKN = {8: 'Backspace', 9: 'Tab', 12: 'Clear', 13: 'Enter', 16: 'Shift', 17: 'Ctrl', 18: 'Alt', 19: 'Pause', 20: 'Caps Lock',
    27: 'Esc', 32: 'Space', 33: 'Page Up', 34: 'Page Down', 35: 'End', 36: 'Home', 37: '←', 38: '↑', 39: '→', 40: '↓',
    44: 'Print Screen', 45: 'Insert', 46: 'Delete', 91: 'Win', 92: 'Win', 93: 'Menu', 106: 'Num *', 107: 'Num +', 109: 'Num −',
    110: 'Num .', 111: 'Num /', 144: 'Num Lock', 145: 'Scroll Lock', 160: 'Shift', 161: 'Right Shift', 162: 'Ctrl',
    163: 'Right Ctrl', 164: 'Alt', 165: 'Right Alt', 173: 'Mute', 174: 'Volume −', 175: 'Volume +', 176: 'Next track',
    177: 'Previous track', 178: 'Stop', 179: 'Play / Pause', 186: ';', 187: '=', 188: ',', 189: '-', 190: '.', 191: '/',
    192: '`', 219: '[', 220: '\\', 221: ']', 222: "'"};
  const NUMNAV = {45: '0', 35: '1', 40: '2', 34: '3', 37: '4', 12: '5', 39: '6', 36: '7', 38: '8', 33: '9', 46: '.'};
  const MODS = new Set([16, 17, 18, 91, 92, 160, 161, 162, 163, 164, 165]);

  function vkName(vk, ext) {
    if (vk >= 48 && vk <= 57) return String.fromCharCode(vk);
    if (vk >= 65 && vk <= 90) return String.fromCharCode(vk);
    if (vk >= 96 && vk <= 105) return 'Num ' + (vk - 96);
    if (vk >= 112 && vk <= 135) return 'F' + (vk - 111);
    if (vk === 13 && ext) return 'Num Enter';
    if (vk === 17 && ext) return 'Right Ctrl';
    if (vk === 18 && ext) return 'Right Alt';
    if (!ext && NUMNAV[vk] !== undefined && vk !== 12) return 'Num ' + NUMNAV[vk];
    return VKN[vk] || 'Key ' + vk;
  }
  const MODORDER = [162, 163, 160, 161, 164, 165, 91, 92];
  const parts = code => code.split('+').map(c => { const [vk, ext] = c.split(':'); return {vk: +vk, ext: ext === '1'}; })
    .sort((a, b) => (MODS.has(b.vk) - MODS.has(a.vk)) || (MODORDER.indexOf(a.vk) - MODORDER.indexOf(b.vk)));
  const codeName = code => parts(code).map(p => vkName(p.vk, p.ext)).join(' + ');
  // modifiers only: the key runs its action when tapped (how the thumb keys come set up)
  const isTap = code => !!code && parts(code).every(p => MODS.has(p.vk));
  const combo = keys => keys.map(k => vkName(k.vk, k.ext)).join(' + ');

  let st = null, sel = 'M1', kb = null, home = null, learnT = 0, lastLearned = 0, lastFired = 0, saveT = null;
  let rec = null;            // macro recording in progress
  const draft = {};          // per key: unsaved editor state per type

  function summary(a) {
    if (!a) return 'Default key';
    switch (a.type) {
      case 'keys': return (a.hold ? 'Hold ' : '') + combo(a.keys);
      case 'macro': return `Macro · ${a.steps.filter(s => !s.up).length} keys · ` +
        ({once: a.count > 1 ? `×${a.count}` : 'once', held: 'while held', toggle: 'toggle'})[a.repeat];
      case 'text': return '“' + (a.text.length > 22 ? a.text.slice(0, 22) + '…' : a.text) + '”';
      case 'media': return MEDIA.find(m => m[0] === a.what)[1];
      case 'launch': return 'Open ' + a.target.split(/[\\/]/).filter(Boolean).pop();
      case 'profile': return a.what === 'next' ? 'Next profile' : a.what === 'prev' ? 'Previous profile' : 'Profile: ' + a.what;
      case 'lights': return LIGHTS.find(m => m[0] === a.what)[1];
      case 'disable': return 'Disabled';
    }
    return '';
  }

  function init() {
    if (!kb) {
      home = $('#macedit').parentElement;
      kb = KB.create($('#macstage'), {interactive: true, onKey: id => { if (KEYS.includes(id)) pick(id); }});
      kb.svg.setAttribute('viewBox', '10 88 280 172');
      kb.svg.classList.add('macsvg');
      $('#macon').onchange = async e => { await api.set_setting('macros_enabled', e.target.checked); refreshBadge(); toast(e.target.checked ? 'Macro keys on' : 'Macro keys off: every key types normally', 'info'); };
      $('#mtest').onclick = () => { api.test_macro(sel); toast(`Testing ${sel}`, 'info', 1200); };
      $('#mstop').onclick = () => api.stop_macros();
      $('#mprofl').onclick = e => { e.preventDefault(); go('prof'); };
    }
  }

  async function open() {
    init();
    if ($('#macedit').parentElement !== home) home.appendChild($('#macedit'));
    st = await api.macro_state();
    $('#macon').checked = st.enabled;
    draw();
  }

  // Key Lab: show the editor for one key inside another panel
  async function edit(id, host) {
    init();
    host.appendChild($('#macedit'));
    st = await api.macro_state();
    $('#macon').checked = st.enabled;
    sel = id;
    draw();
  }
  const shown = () => !!$('#macedit').offsetParent;
  const isProg = id => KEYS.includes(id);

  function pick(id) {
    if (rec) stopRecording();
    sel = id;
    draw();
  }

  function draw() {
    if (!st) return;
    $('#macprof').textContent = st.profile.toUpperCase();
    for (const k of KEYS) {
      kb.mark(k, 'sel', k === sel);
      kb.mark(k, 'tested', !!st.learned[k]);
      kb.mark(k, 'bound', !!st.binds[k]);
    }
    const row = k => {
      const learned = st.learned[k], a = st.binds[k];
      return `<div class="mrow ${k === sel ? 'on' : ''}" data-k="${k}">
        <div class="mkey ${a ? 'bound' : ''}">${k}</div>
        <div class="mtxt"><b>${esc(summary(a))}</b><small>${learned ? 'Sends ' + esc(codeName(learned)) : 'Not set up yet'}</small></div>
        <i class="mdot ${!learned ? 'off' : a ? 'on' : ''}"></i></div>`;
    };
    $('#mlist').innerHTML = '<div class="mgrp">MACRO KEYS</div>' + MKEYS.map(row).join('') + '<div class="mgrp">THUMB KEYS</div>' + TKEYS.map(row).join('');
    $$('#mlist .mrow').forEach(r => r.onclick = () => pick(r.dataset.k));
    drawEditor();
    refreshBadge();
  }

  function refreshBadge() {
    if (!st) return;
    const n = KEYS.filter(k => st.binds[k] && st.learned[k]).length;
    const b = $('#macbadge'); b.textContent = n || ''; b.classList.toggle('show', n > 0 && st.enabled);
  }

  function drawLearn() {
    const learned = st.learned[sel], box = $('#mlearn');
    const learning = learnT && performance.now() - learnT < 20000;
    if (learning) {
      box.innerHTML = `<div class="learn active"><div class="pulse"><span>${sel}</span></div>
        <div><b>Press ${sel} on your keyboard now</b><small>Listening… press it once and let go. Nothing gets typed.</small></div>
        <button class="btn sm ghost" id="lcancel">Cancel</button></div>`;
      $('#lcancel').onclick = cancelLearn;
      return;
    }
    if (!learned) {
      box.innerHTML = `<div class="learn"><div class="lico">?</div>
        <div><b>Teach Anansi Reloaded this key</b><small>The ${sel[0] === 'T' ? 'thumb' : 'macro'} keys don't have codes of their own: each sends whatever key is stored for it on the keyboard. Press ${sel} once so the app knows which one.</small></div>
        <button class="btn primary sm" id="lgo">Set up ${sel}</button></div>`;
      $('#lgo').onclick = startLearn;
      return;
    }
    const nm = esc(codeName(learned)), tap = isTap(learned), multi = learned.includes('+');
    const id = !multi && KB.idOf(learned), clash = tap || multi || (id && !/^[MT]\d$/.test(id));
    const why = tap
      ? `That's the same signal as your real <b>${nm}</b>, so ${sel} runs its action when it's <b>tapped</b>: pressed and let go quickly, with no other key or click. A quick tap of your real ${nm} on its own does the same; holding it, or using it in shortcuts like Ctrl + C, works as normal.`
      : `That's the same signal as your real <b>${nm}</b>${multi ? '' : ' key'}, so while ${sel} has an action, pressing ${multi ? 'that combination' : 'that key'} runs it too. The keyboard stores it this way (Razer Synapse can change it), and software can't tell the two apart. Keep these in a game profile so ${nm} works normally everywhere else.`;
    box.innerHTML = `<div class="learn done"><div class="lico ok">✓</div>
      <div><b>${sel} sends <span class="kcap">${nm}</span></b><small>${clash ? why
        : `Only ${sel} sends this, so nothing else on your keyboard is affected.`}</small></div>
      <div class="lbtns"><button class="btn sm" id="lre">Re-learn</button><button class="btn sm ghost" id="lforget">Forget</button></div></div>`;
    box.querySelector('.learn').classList.toggle('clash', !!clash);
    $('#lre').onclick = startLearn;
    $('#lforget').onclick = async () => { await api.forget_macro_key(sel); st = await api.macro_state(); draw(); };
  }

  async function startLearn() {
    if (rec) stopRecording();
    learnT = performance.now();
    await api.learn_macro_key(sel);
    drawLearn();
    setTimeout(() => { if (learnT && performance.now() - learnT >= 20000) { cancelLearn(); toast(`Didn't hear ${sel}. Try again, and make sure the keyboard is plugged in.`, 'err', 4000); } }, 20100);
  }
  async function cancelLearn() { learnT = 0; await api.cancel_learn(); drawLearn(); }

  function drawEditor() {
    $('#mbadge').textContent = sel;
    $('#mname').textContent = kname(sel);
    $('#msub').textContent = summary(st.binds[sel]);
    drawLearn();
    const a = st.binds[sel], type = (draft[sel] && draft[sel].type) || (a ? a.type : 'none');
    $('#atypes').innerHTML = TYPES.map(([t, n, d]) => `<button class="atype ${t === type ? 'on' : ''}" data-t="${t}"><b>${n}</b><small>${d}</small></button>`).join('');
    $$('#atypes .atype').forEach(b => b.onclick = () => {
      if (rec) stopRecording();
      const t = b.dataset.t;
      draft[sel] = {type: t};
      if (t === 'none' || t === 'disable') save({type: t === 'disable' ? 'disable' : 'none'});
      else if (t === 'media') save({type: 'media', what: 'play'});
      else if (t === 'lights') save({type: 'lights', what: 'toggle'});
      else if (t === 'profile') save({type: 'profile', what: 'next'});
      drawEditor();
    });
    $('#mtest').disabled = !a;
    $('#mactsec').classList.toggle('dim', !st.learned[sel]);
    const cur = a && a.type === type ? a : null, ed = $('#aedit');
    ed.innerHTML = '';
    ({none: edNone, keys: edKeys, macro: edMacro, text: edText, media: edMedia, launch: edLaunch,
      profile: edProfile, lights: edLights, disable: edDisable})[type](ed, cur);
  }

  function save(action, quiet) {
    clearTimeout(saveT);
    saveT = setTimeout(async () => {
      const r = await api.set_macro(sel, action);
      st.binds[sel] = r || undefined;
      if (!r) delete st.binds[sel];
      $('#msub').textContent = summary(st.binds[sel]);
      draw();
      if (!quiet) toast(r ? `${sel}: ${summary(r)}` : `${sel} works as a normal key again`, 'ok', 1500);
    }, 250);
  }

  // ---------------------------------------------------------- editors
  function edNone(ed) { ed.innerHTML = `<p class="aphint">${sel} types whatever the keyboard sends for it, as if this app weren't running.</p>`; }
  function edDisable(ed) { ed.innerHTML = `<p class="aphint">${sel} is switched off: pressing it does nothing at all. Handy if you keep knocking it by accident.</p>`; }

  function chips(list, cur, on) {
    return `<div class="achips">${list.map(([v, n]) => `<button class="chip ${v === cur ? 'on' : ''}" data-v="${esc(v)}">${esc(n)}</button>`).join('')}</div>`;
  }
  function bindChips(ed, fn) { ed.querySelectorAll('.achips .chip').forEach(c => c.onclick = () => { ed.querySelectorAll('.achips .chip').forEach(x => x.classList.toggle('on', x === c)); fn(c.dataset.v); }); }

  function edMedia(ed, a) { ed.innerHTML = chips(MEDIA, a ? a.what : 'play'); bindChips(ed, v => save({type: 'media', what: v})); }
  function edLights(ed, a) { ed.innerHTML = chips(LIGHTS, a ? a.what : 'toggle'); bindChips(ed, v => save({type: 'lights', what: v})); }
  function edProfile(ed, a) {
    ed.innerHTML = chips([['next', 'Next profile'], ['prev', 'Previous profile'], ...st.profiles.map(p => [p, p])], a ? a.what : 'next');
    bindChips(ed, v => save({type: 'profile', what: v}));
  }

  function edText(ed, a) {
    ed.innerHTML = `<textarea class="atext" id="atext" maxlength="2000" placeholder="Type the text ${sel} should type, e.g. gg wp!">${esc(a ? a.text : '')}</textarea>
      <p class="aphint">Typed exactly as written, in any language, emoji included. New lines press Enter.</p>`;
    $('#atext').oninput = e => save({type: 'text', text: e.target.value}, true);
    $('#atext').onchange = e => save({type: 'text', text: e.target.value});
  }

  function edLaunch(ed, a) {
    ed.innerHTML = `<div class="row"><input class="txt grow" id="alaunch" placeholder="C:\\Games\\game.exe  or  https://…" value="${esc(a ? a.target : '')}">
      <button class="btn sm" id="abrowse">Browse…</button></div>
      <p class="aphint">Opens a program, shortcut, file, folder or web address.</p>`;
    $('#alaunch').onchange = e => save({type: 'launch', target: e.target.value});
    $('#abrowse').onclick = async () => { const p = await api.pick_program(); if (p) { $('#alaunch').value = p; save({type: 'launch', target: p}); } };
  }

  const keyOf = e => ({vk: e.keyCode, ext: EXT.has(e.code)});

  function edKeys(ed, a) {
    let keys = a ? a.keys.slice() : [], hold = a ? !!a.hold : false;
    ed.innerHTML = `<div class="capture" tabindex="0" id="acap"><span id="acapt">${keys.length ? esc(combo(keys)) : 'Click here, then press the keys'}</span><small id="acaps"></small></div>
      <div class="opt flat" ${isTap(st.learned[sel]) ? 'hidden' : ''}><div class="k">Hold while ${sel} is held<small>The key stays down for as long as you hold ${sel}. Best for games (move, sprint, push-to-talk).</small></div>
      <label class="toggle"><input type="checkbox" id="ahold" ${hold ? 'checked' : ''}><span class="sw"></span></label></div>`;
    const cap = $('#acap');
    let down = [], live = new Set();
    cap.onfocus = () => { $('#acaps').textContent = 'Listening… press a key or combination'; cap.classList.add('live'); };
    cap.onblur = () => { $('#acaps').textContent = ''; cap.classList.remove('live'); };
    cap.onkeydown = e => {
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (!live.size) down = [];
      const k = keyOf(e);
      live.add(k.vk);
      if (!down.some(d => d.vk === k.vk)) down.push(k);
      $('#acapt').textContent = combo(down);
    };
    cap.onkeyup = e => {
      e.preventDefault(); e.stopPropagation();
      live.delete(e.keyCode);
      if (!live.size && down.length) {
        // modifiers first, then the rest in the order pressed
        keys = [...down.filter(k => MODS.has(k.vk)), ...down.filter(k => !MODS.has(k.vk))].slice(0, 6);
        $('#acapt').textContent = combo(keys);
        save({type: 'keys', keys, hold});
        cap.blur();
      }
    };
    $('#ahold').onchange = e => { hold = e.target.checked; if (keys.length) save({type: 'keys', keys, hold}); };
  }

  function edMacro(ed, a) {
    const m = a ? JSON.parse(JSON.stringify(a)) : {type: 'macro', steps: [], repeat: 'once', count: 1, timing: 'recorded', delay: 30};
    if (m.repeat === 'held' && isTap(st.learned[sel])) m.repeat = 'once';
    ed.innerHTML = `<div class="recbar"><button class="btn sm rec" id="arec"><i></i><span>Record</span></button>
        <span class="recinfo" id="arecinfo">${m.steps.length ? `${m.steps.filter(s => !s.up).length} key presses` : 'Press Record, type the sequence, press Stop'}</span>
        <button class="btn sm ghost" id="aclear" ${m.steps.length ? '' : 'disabled'}>Clear</button></div>
      <div class="msteps" id="asteps"></div>
      <div class="mopts">
        <div><div class="mlbl">REPEAT</div><div class="seg sm" id="arep"><div class="thumb"></div>
          <button data-v="once">Once</button><button data-v="held" ${isTap(st.learned[sel]) ? 'hidden' : ''}>While held</button><button data-v="toggle">Toggle on/off</button></div></div>
        <div id="acountw"><div class="mlbl">TIMES</div><input class="num" id="acount" type="number" min="1" max="99" value="${m.count}"></div>
        <div><div class="mlbl">TIMING</div><select class="selbox" id="atiming">
          <option value="recorded">As recorded</option><option value="fixed">Fixed delay</option><option value="none">As fast as possible</option></select></div>
        <div id="adelayw"><div class="mlbl">DELAY (MS)</div><input class="num" id="adelay" type="number" min="0" max="10000" value="${m.delay}"></div>
      </div>`;
    const commit = () => { if (m.steps.length) save(m, true); };
    const steps = () => {
      const el = $('#asteps');
      el.innerHTML = m.steps.length ? m.steps.map((s, i) => `${i && m.timing !== 'none' ? `<span class="mgap">${m.timing === 'fixed' ? m.delay : s.ms}ms</span>` : ''}<span class="mstep ${s.up ? 'up' : 'dn'}">${s.up ? '↑' : '↓'} ${esc(vkName(s.vk, s.ext))}</span>`).join('')
        : '<span class="empty">No steps yet</span>';
    };
    const opts = () => {
      $$('#arep button').forEach(b => b.classList.toggle('on', b.dataset.v === m.repeat));
      segSync($('#arep'));
      $('#acountw').style.display = m.repeat === 'once' ? '' : 'none';
      $('#adelayw').style.display = m.timing === 'fixed' ? '' : 'none';
      $('#atiming').value = m.timing;
      steps();
    };
    $$('#arep button').forEach(b => b.onclick = () => { m.repeat = b.dataset.v; opts(); commit(); });
    $('#acount').onchange = e => { m.count = Math.max(1, Math.min(99, +e.target.value || 1)); e.target.value = m.count; commit(); };
    $('#atiming').onchange = e => { m.timing = e.target.value; opts(); commit(); };
    $('#adelay').onchange = e => { m.delay = Math.max(0, Math.min(10000, +e.target.value || 0)); e.target.value = m.delay; opts(); commit(); };
    $('#aclear').onclick = () => { m.steps = []; save({type: 'none'}, true); draft[sel] = {type: 'macro'}; opts(); $('#aclear').disabled = true; $('#arecinfo').textContent = 'Press Record, type the sequence, press Stop'; };
    $('#arec').onclick = () => rec ? stopRecording() : startRecording(m, () => {
      opts(); $('#aclear').disabled = !m.steps.length;
      $('#arecinfo').textContent = m.steps.length ? `${m.steps.filter(s => !s.up).length} key presses` : 'Nothing recorded';
      commit();
      if (m.steps.length) toast(`${sel}: macro saved`, 'ok', 1500);
    });
    requestAnimationFrame(opts);
  }

  function startRecording(m, done) {
    const btn = $('#arec');
    m.steps = [];
    let last = 0;
    const held = new Set();
    const onKey = e => {
      if (e.repeat) { e.preventDefault(); return; }
      e.preventDefault(); e.stopPropagation();
      const up = e.type === 'keyup', k = keyOf(e);
      if (up && !held.has(k.vk)) return;           // a key that was already down when recording started
      up ? held.delete(k.vk) : held.add(k.vk);
      const now = performance.now();
      m.steps.push({...k, up, ms: m.steps.length ? Math.min(10000, Math.round(now - last)) : 0});
      last = now;
      $('#arecinfo').textContent = `Recording… ${m.steps.filter(s => !s.up).length} key presses`;
      if (m.steps.length >= 400) stopRecording();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    btn.classList.add('on'); btn.querySelector('span').textContent = 'Stop';
    $('#arecinfo').textContent = 'Recording… type the sequence now';
    rec = {stop() {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      // release anything still held at the end, so the macro never leaves a key down
      for (const vk of held) m.steps.push({vk, ext: false, up: true, ms: 0});
      btn.classList.remove('on'); btn.querySelector('span').textContent = 'Record';
      done();
    }};
  }
  function stopRecording() { if (rec) { const r = rec; rec = null; r.stop(); } }

  // ---------------------------------------------------------- live state from the frame loop
  function frame(m) {
    if (m.learned && m.learned[2] !== lastLearned) {
      const first = !lastLearned;
      lastLearned = m.learned[2];
      if (!first || learnT) {
        learnT = 0;
        api.macro_state().then(s => {
          st = s;
          if (shown()) { draw(); toast(`${m.learned[0]} learned: it sends ${codeName(m.learned[1])}`, 'ok'); }
        });
      }
    }
    if (learnT && !m.learning && shown() && performance.now() - learnT > 1500 && performance.now() - learnT < 20000) {
      // the service stopped listening (e.g. it restarted): reflect that
      learnT = 0; drawLearn();
    }
    if (m.fired && m.fired[1] !== lastFired) {
      lastFired = m.fired[1];
      if (kb) { kb.mark(m.fired[0], 'fire', true); setTimeout(() => kb.mark(m.fired[0], 'fire', false), 260); }
      const row = document.querySelector(`#mlist .mrow[data-k="${m.fired[0]}"]`);
      if (row) { row.classList.remove('fire'); void row.offsetWidth; row.classList.add('fire'); }
    }
    const stopb = $('#mstop');
    if (stopb) stopb.hidden = !(m.running && m.running.length);
  }

  return {open, edit, isProg, frame, vkName, summary, codeName};
})();
