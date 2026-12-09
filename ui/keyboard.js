/* Top-down Razer Anansi, drawn as crisp vector art from the key positions in
   Razer's own layout file. Live backlight colour is a CSS variable on the
   root, so a frame costs one style write no matter how many keys there are. */
window.KB = (() => {
  // [id, label, x, y, w, h]  (Synapse layout coordinates)
  const KEYS = [
    ['ESC','Esc',62,64,25,25],['F1','F1',107,65,25,25],['F2','F2',132,65,23,25],['F3','F3',155,65,23,25],['F4','F4',178,65,23,25],
    ['F5','F5',211,65,24,25],['F6','F6',235,65,23,25],['F7','F7',258,65,23,25],['F8','F8',281,65,25,25],
    ['F9','F9',314,65,24,25],['F10','F10',340,65,22,25],['F11','F11',362,65,23,25],['F12','F12',385,65,25,25],
    ['PRTSC','PrtSc',417,65,24,25],['SCRLK','ScrLk',441,65,22,25],['PAUSE','Pause',463,65,25,25],
    ['TILDE','`',61,98,25,25],['1','1',86,98,23,25],['2','2',109,98,23,25],['3','3',132,98,23,25],['4','4',155,98,23,25],
    ['5','5',178,98,23,25],['6','6',201,98,23,25],['7','7',224,98,23,25],['8','8',247,98,23,25],['9','9',270,98,23,25],
    ['0','0',293,98,23,25],['MINUS','-',316,98,23,25],['PLUS','=',339,98,23,25],['BKSPC','Backspace',362,98,48,25],
    ['INSRT','Ins',414,98,25,25],['HOME','Home',439,98,23,25],['PGUP','PgUp',462,98,25,25],
    ['TAB','Tab',59,123,38,23],['Q','Q',97,123,23,23],['W','W',120,123,23,23],['E','E',143,123,23,23],['R','R',166,123,23,23],
    ['T','T',189,123,23,23],['Y','Y',212,123,23,23],['U','U',235,123,23,23],['I','I',258,123,23,23],['O','O',281,123,23,23],
    ['P','P',304,123,23,23],['LTCRBKT','[',327,123,23,23],['RTCRBKT',']',350,123,23,23],['VRTLINE','\\',373,123,37,23],
    ['DEL','Del',414,123,25,23],['END','End',439,123,23,23],['PGDOWN','PgDn',462,123,25,23],
    ['CAPSLK','Caps',59,146,45,23],['A','A',104,146,23,23],['S','S',127,146,23,23],['D','D',150,146,23,23],['F','F',173,146,23,23],
    ['G','G',196,146,23,23],['H','H',219,146,23,23],['J','J',242,146,23,23],['K','K',265,146,23,23],['L','L',288,146,23,23],
    ['COLON',';',311,146,23,23],['QUOTN',"'",334,146,23,23],['ENTER','Enter',357,146,56,23],
    ['LTSHFT','Shift',57,169,57,23],['Z','Z',114,169,23,23],['X','X',137,169,23,23],['C','C',160,169,23,23],['V','V',183,169,23,23],
    ['B','B',206,169,23,23],['N','N',229,169,23,23],['M','M',252,169,23,23],['LESSTHN',',',275,169,23,23],['GRTRTHN','.',298,169,23,23],
    ['QTNMRK','/',321,169,23,23],['RTSHFT','Shift',344,169,71,23],
    ['LTCTRL','Ctrl',60,192,38,25],['WIN','⊞',98,192,27,25],['LTALT','Alt',125,192,30,25],['SPACE','',155,192,131,25],
    ['RTALT','Alt',286,192,30,25],['FN','Fn',316,192,29,25],['MENU','≡',345,192,28,25],['RTCTRL','Ctrl',373,192,38,25],
    ['UPARW','▲',439,169,23,23],['LTARW','◀',414,192,23,25],['DWNARW','▼',439,192,23,25],['RTARW','▶',464,192,23,25],
    ['NUMLK','Num',494,98,25,25],['NUMSH','/',519,98,23,25],['NUMSR','*',542,98,23,25],['NUMMS','-',565,98,23,25],
    ['NUM7','7',494,123,25,23],['NUM8','8',519,123,23,23],['NUM9','9',542,123,23,23],['NUMPLUS','+',565,123,26,46],
    ['NUM4','4',494,146,25,23],['NUM5','5',519,146,23,23],['NUM6','6',542,146,23,23],
    ['NUM1','1',494,169,25,23],['NUM2','2',519,169,23,23],['NUM3','3',542,169,23,23],['NUMENTR','Enter',565,169,26,50],
    ['NUM0','0',494,192,47,23],['NUM_PT','.',542,192,23,25],
    ['M1','M1',28,99,25,25],['M2','M2',28,124,25,22],['M3','M3',28,146,25,23],['M4','M4',28,169,25,23],['M5','M5',28,192,25,29],
    ['T1','T1',159,218,26,17],['T2','T2',185,218,25,17],['T3','T3',210,218,24,17],['T4','T4',234,218,24,17],['T5','T5',258,218,25,17],
    ['T6','T6',158,236,63,19],['T7','T7',221,236,63,19],
  ];
  const NAMES = {ESC:'Escape',BKSPC:'Backspace',INSRT:'Insert',PGUP:'Page Up',PGDOWN:'Page Down',DEL:'Delete',CAPSLK:'Caps Lock',
    LTSHFT:'Left Shift',RTSHFT:'Right Shift',LTCTRL:'Left Ctrl',RTCTRL:'Right Ctrl',LTALT:'Left Alt',RTALT:'Right Alt',WIN:'Windows',
    MENU:'Menu',SPACE:'Space',FN:'Fn',UPARW:'Up',DWNARW:'Down',LTARW:'Left',RTARW:'Right',PRTSC:'Print Screen',SCRLK:'Scroll Lock',
    NUMLK:'Num Lock',NUMENTR:'Keypad Enter',NUMPLUS:'Keypad +',NUMMS:'Keypad -',NUMSR:'Keypad *',NUMSH:'Keypad /',NUM_PT:'Keypad .',
    TILDE:'Grave `',MINUS:'Minus',PLUS:'Equals',LTCRBKT:'[',RTCRBKT:']',VRTLINE:'Backslash',COLON:'Semicolon',QUOTN:'Quote',
    LESSTHN:'Comma',GRTRTHN:'Period',QTNMRK:'Slash',ENTER:'Enter',TAB:'Tab'};
  for (let i = 0; i <= 9; i++) NAMES['NUM' + i] = 'Keypad ' + i;
  for (let i = 1; i <= 5; i++) NAMES['M' + i] = 'Macro key M' + i;
  for (let i = 1; i <= 7; i++) NAMES['T' + i] = 'Thumb key T' + i;

  // Windows virtual-key (vk:extended) -> key id
  const VK = {'27':'ESC','44':'PRTSC','145':'SCRLK','19':'PAUSE','192':'TILDE','189':'MINUS','187':'PLUS','8':'BKSPC',
    '45:1':'INSRT','36:1':'HOME','33:1':'PGUP','9':'TAB','219':'LTCRBKT','221':'RTCRBKT','220':'VRTLINE','46:1':'DEL','35:1':'END',
    '34:1':'PGDOWN','20':'CAPSLK','186':'COLON','222':'QUOTN','13:0':'ENTER','160':'LTSHFT','188':'LESSTHN','190':'GRTRTHN',
    '191':'QTNMRK','161':'RTSHFT','162':'LTCTRL','91':'WIN','164':'LTALT','32':'SPACE','165':'RTALT','93':'MENU','163':'RTCTRL',
    '37:1':'LTARW','38:1':'UPARW','39:1':'RTARW','40:1':'DWNARW','144':'NUMLK','111':'NUMSH','106':'NUMSR','109':'NUMMS',
    '103':'NUM7','104':'NUM8','105':'NUM9','107':'NUMPLUS','100':'NUM4','101':'NUM5','102':'NUM6','97':'NUM1','98':'NUM2','99':'NUM3',
    '13:1':'NUMENTR','96':'NUM0','110':'NUM_PT','36:0':'NUM7','38:0':'NUM8','33:0':'NUM9','37:0':'NUM4','12:0':'NUM5','39:0':'NUM6',
    '35:0':'NUM1','40:0':'NUM2','34:0':'NUM3','45:0':'NUM0','46:0':'NUM_PT'};
  for (let i = 1; i <= 12; i++) VK[String(111 + i)] = 'F' + i;
  for (let i = 0; i <= 9; i++) VK[String(48 + i)] = String(i);
  for (let c = 65; c <= 90; c++) VK[String(c)] = String.fromCharCode(c);
  function idOf(kid) { if (/^[MT]\d$/.test(kid)) return kid; const [vk, ext] = kid.split(':'); return VK[kid] || VK[vk + ':' + ext] || VK[vk] || null; }

  // Legends as printed on the real Anansi caps: [lines...] and an optional icon.
  const TWO = {TILDE:['~','`'],'1':['!','1'],'2':['@','2'],'3':['#','3'],'4':['$','4'],'5':['%','5'],'6':['^','6'],'7':['&','7'],
    '8':['*','8'],'9':['(','9'],'0':[')','0'],MINUS:['_','-'],PLUS:['+','='],LTCRBKT:['{','['],RTCRBKT:['}',']'],VRTLINE:['|','\\'],
    COLON:[':',';'],QUOTN:['"',"'"],LESSTHN:['<',','],GRTRTHN:['>','.'],QTNMRK:['?','/']};
  const LEG = {
    ESC:{t:['esc']}, BKSPC:{t:['backspace']}, TAB:{t:['tab'],i:'tab'}, CAPSLK:{t:['caps lk']}, ENTER:{t:['enter'],i:'ret'},
    LTSHFT:{t:['shift']}, RTSHFT:{t:['shift']}, LTCTRL:{t:['ctrl']}, RTCTRL:{t:['ctrl']}, LTALT:{t:['alt']},
    RTALT:{t:['alt'],i:'game'}, FN:{t:['fn']}, MENU:{i:'menu'}, WIN:{i:'win'}, SPACE:{t:[]},
    F1:{t:['F1'],i:'mute'}, F2:{t:['F2'],i:'vdn'}, F3:{t:['F3'],i:'vup'}, F4:{t:['F4']},
    F5:{t:['F5'],i:'play'}, F6:{t:['F6'],i:'stop'}, F7:{t:['F7'],i:'prev'}, F8:{t:['F8'],i:'next'},
    F9:{t:['F9']}, F10:{t:['F10']}, F11:{t:['F11'],i:'game'}, F12:{t:['F12'],i:'rec'},
    PRTSC:{t:['prt sc','sys rq']}, SCRLK:{t:['scr lk']}, PAUSE:{t:['pause','break'],i:'moon'},
    INSRT:{t:['ins']}, HOME:{t:['home']}, PGUP:{t:['page','up']}, DEL:{t:['del']}, END:{t:['end']}, PGDOWN:{t:['page','down']},
    UPARW:{i:'up'}, DWNARW:{i:'down'}, LTARW:{i:'left'}, RTARW:{i:'right'},
    NUMLK:{t:['num','lk']}, NUMSH:{t:['/']}, NUMSR:{t:['*']}, NUMMS:{t:['-']}, NUMPLUS:{t:['+']}, NUMENTR:{t:['enter']},
    NUM7:{t:['7','home']}, NUM8:{t:['8'],i:'up'}, NUM9:{t:['9','pg up']}, NUM4:{t:['4'],i:'left'}, NUM5:{t:['5']},
    NUM6:{t:['6'],i:'right'}, NUM1:{t:['1','end']}, NUM2:{t:['2'],i:'down'}, NUM3:{t:['3','pg dn']}, NUM0:{t:['0','ins']},
    NUM_PT:{t:['.','del']},
  };
  // Small line icons, drawn around (0,0) in a ~7 unit box.
  const SPK = 'M-3.2 -1H-1.9L-.2 -2.5V2.5L-1.9 1H-3.2Z';
  const ICON = {
    mute: SPK + 'M1 -1.2L3 1.2M3 -1.2L1 1.2', vdn: SPK + 'M1 -1A1.6 1.6 0 0 1 1 1', vup: SPK + 'M1 -1A1.6 1.6 0 0 1 1 1M2 -2A3 3 0 0 1 2 2',
    play: 'M-3 -2V2L-.6 0ZM.8 -2V2M2.6 -2V2', stop: 'M-1.8 -1.8H1.8V1.8H-1.8Z', prev: 'M-2.6 -2V2M2.6 -2V2L-.2 0ZM-.2 -2V2L-2.6 0Z',
    next: 'M2.6 -2V2M-2.6 -2V2L.2 0ZM.2 -2V2L2.6 0Z', game: 'M0 -2.4A2.4 2.4 0 1 1 0 2.4A2.4 2.4 0 1 1 0 -2.4M0 -3.4V-1.2M0 1.2V3.4M-3.4 0H-1.2M1.2 0H3.4',
    rec: 'M0 -1.7A1.7 1.7 0 1 1 0 1.7A1.7 1.7 0 1 1 0 -1.7Z', moon: 'M.6 -2.6A2.7 2.7 0 1 0 2.6 1.2A2.2 2.2 0 0 1 .6 -2.6Z',
    up: 'M0 -1.8L2 1.4H-2Z', down: 'M0 1.8L2 -1.4H-2Z', left: 'M-1.8 0L1.4 -2V2Z', right: 'M1.8 0L-1.4 -2V2Z',
    tab: 'M-3 -1H2.4M1 -2.2L2.6 -1L1 .2M3 1.2H-2.4M-1 0L-2.6 1.2L-1 2.4', ret: 'M2.6 -2V.6H-2.4M-1 -.8L-2.6 .6L-1 2',
    menu: 'M-2.4 -2.6H2.4V2.6H-2.4ZM-1.3 -1.1H1.3M-1.3 0H1.3M-1.3 1.1H1.3',
    win: 'M-2.6 -2.2L-.3 -2.5V-.2H-2.6ZM.3 -2.6L2.8 -2.9V-.2H.3ZM-2.6 .2H-.3V2.5L-2.6 2.2ZM.3 .2H2.8V2.9L.3 2.6Z',
  };
  const FILLED = new Set(['play', 'stop', 'prev', 'next', 'rec', 'moon', 'up', 'down', 'left', 'right', 'win']);

  // Exact chassis silhouette, traced from Razer's own top-down render (same coordinate space as the keys).
  const BODY = 'M308.5 44.6C292.3 44.6 278.1 44.2 260.0 44.3C241.9 44.4 216.7 44.8 200.0 45.1C183.3 45.4 176.7 45.5 160.0 46.1C143.3 46.7 116.7 47.9 100.0 48.9C83.3 49.9 70.7 51.0 60.0 52.0C49.3 53.0 41.7 53.8 36.0 54.6C30.3 55.4 29.5 55.0 26.0 56.6C22.5 58.2 17.9 61.4 15.0 64.0C12.1 66.6 10.6 69.5 8.5 72.0C6.4 74.5 3.8 76.3 2.5 79.0C1.2 81.7 0.9 84.5 0.6 88.0C0.3 91.5 0.5 93.0 0.7 100.0C0.9 107.0 1.3 119.2 1.8 130.0C2.3 140.8 3.0 154.2 3.6 165.0C4.2 175.8 5.0 187.0 5.6 195.0C6.2 203.0 6.8 208.2 7.4 213.0C8.0 217.8 8.4 220.7 9.2 224.0C10.0 227.3 10.7 230.2 12.0 233.0C13.3 235.8 15.2 238.2 17.0 240.5C18.8 242.8 20.7 244.9 23.0 247.0C25.3 249.1 27.8 251.1 31.0 253.0C34.2 254.9 38.0 256.9 42.0 258.5C46.0 260.1 49.5 261.5 55.0 262.6C60.5 263.7 65.8 264.3 75.0 265.0C84.2 265.7 95.8 266.1 110.0 266.8C124.2 267.5 141.7 268.4 160.0 269.1C178.3 269.8 201.7 270.6 220.0 271.2C238.3 271.8 255.2 272.4 270.0 272.8C284.8 273.2 295.7 273.6 308.5 273.6C321.3 273.6 332.2 273.2 347.0 272.8C361.8 272.4 378.7 271.8 397.0 271.2C415.3 270.6 438.7 269.8 457.0 269.1C475.3 268.4 492.8 267.5 507.0 266.8C521.2 266.1 532.8 265.7 542.0 265.0C551.2 264.3 556.5 263.7 562.0 262.6C567.5 261.5 571.0 260.1 575.0 258.5C579.0 256.9 582.8 254.9 586.0 253.0C589.2 251.1 591.7 249.1 594.0 247.0C596.3 244.9 598.2 242.8 600.0 240.5C601.8 238.2 603.7 235.8 605.0 233.0C606.3 230.2 607.0 227.3 607.8 224.0C608.6 220.7 609.0 217.8 609.6 213.0C610.2 208.2 610.8 203.0 611.4 195.0C612.0 187.0 612.8 175.8 613.4 165.0C614.0 154.2 614.7 140.8 615.2 130.0C615.7 119.2 616.1 107.0 616.3 100.0C616.5 93.0 616.7 91.5 616.4 88.0C616.1 84.5 615.8 81.7 614.5 79.0C613.2 76.3 610.6 74.5 608.5 72.0C606.4 69.5 604.9 66.6 602.0 64.0C599.1 61.4 594.5 58.2 591.0 56.6C587.5 55.0 586.7 55.4 581.0 54.6C575.3 53.8 567.7 53.0 557.0 52.0C546.3 51.0 533.7 49.9 517.0 48.9C500.3 47.9 473.7 46.7 457.0 46.1C440.3 45.5 433.7 45.4 417.0 45.1C400.3 44.8 375.1 44.4 357.0 44.3C338.9 44.2 324.7 44.6 308.5 44.6Z';
  const KEYRECT = Object.fromEntries(KEYS.map(k => [k[0], k.slice(2)]));
  function bbox(ids, pad = 2) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const id of ids) { const [x, y, w, h] = KEYRECT[id]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); }
    return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
  }
  const range = (re) => KEYS.map(k => k[0]).filter(id => re.test(id));
  // Recessed wells the keys sit in, grouped exactly like the real deck.
  const WELLS = [
    bbox(['ESC']), bbox(['F1', 'F2', 'F3', 'F4']), bbox(['F5', 'F6', 'F7', 'F8']), bbox(['F9', 'F10', 'F11', 'F12']),
    bbox(['PRTSC', 'SCRLK', 'PAUSE']), bbox(range(/^M\d$/)),
    bbox(['TILDE', 'BKSPC', 'LTCTRL', 'RTCTRL', 'LTSHFT', 'RTSHFT', 'TAB', 'VRTLINE', 'ENTER']),
    bbox(['INSRT', 'HOME', 'PGUP', 'DEL', 'END', 'PGDOWN']), bbox(range(/^NUM/)),
  ];

  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const rr = ([x, y, w, h], r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  let uid = 0;

  function legend(k, id, x, y, w, h, u, thumb) {
    const spec = TWO[id] ? {t: TWO[id]} : (LEG[id] || {t: [KEYS.find(q => q[0] === id)[1]]});
    const lines = spec.t || [], cx = x + w / 2;
    const cls = 'lg' + (thumb ? ' unlit' : '');
    const single = lines.length === 1 && !spec.i && (lines[0].length === 1 || /^[MT]\d$/.test(id));
    if (single) {
      const big = lines[0].length === 1;
      const t = el('text', {x: cx, y: y + h / 2 + (big ? 2.6 : 1.8), class: cls + (big ? '' : ' md'), 'text-anchor': 'middle'}, k);
      t.textContent = lines[0];
    } else {
      const word = lines.some(s => s.length > 2);
      lines.forEach((s, i) => {
        const t = el('text', {x: cx, y: y + (word ? 7.6 : 9.2) + i * (word ? 5.4 : 6.6), class: cls + (word || s.length > 1 ? ' sm' : ' md'), 'text-anchor': 'middle'}, k);
        t.textContent = s;
      });
      if (spec.i) {
        const iy = lines.length ? y + h - 6.6 : y + h / 2;
        el('path', {d: ICON[spec.i], transform: `translate(${cx} ${iy}) scale(${lines.length ? .78 : 1})`,
                    class: 'ico' + (FILLED.has(spec.i) ? ' f' : '')}, k);
      }
    }
    if (!thumb) for (const n of k.querySelectorAll('text,.ico')) n.setAttribute('filter', `url(#${u}txt)`);
    if (id === 'SPACE') el('rect', {x: cx - 14, y: y + h - 7, width: 28, height: 1.2, rx: .6, class: 'lgbar'}, k);
  }

  /** Build a keyboard into `host`. opts: {interactive, mini, onKey(id)} */
  function create(host, opts = {}) {
    const u = 'kb' + (++uid);
    const svg = el('svg', {viewBox: opts.mini ? '-2 40 624 238' : '-6 14 632 268', class: 'kbsvg' + (opts.mini ? ' mini' : '')});
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <clipPath id="${u}clip"><path d="${BODY}"/></clipPath>
      <linearGradient id="${u}body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#202224"/><stop offset=".2" stop-color="#1a1b1d"/><stop offset=".72" stop-color="#151617"/>
        <stop offset=".84" stop-color="#111213"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>
      <radialGradient id="${u}sheen" cx="290" cy="78" r="210" gradientUnits="userSpaceOnUse" gradientTransform="translate(290 78) scale(1 .32) translate(-290 -78)">
        <stop offset="0" stop-color="#d8dde3" stop-opacity=".38"/><stop offset=".55" stop-color="#c8ced6" stop-opacity=".15"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="${u}cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1b1c1e"/><stop offset=".5" stop-color="#121314"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient>
      <linearGradient id="${u}top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#18191b"/><stop offset="1" stop-color="#0f1011"/></linearGradient>
      <linearGradient id="${u}tcap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a3b3d"/><stop offset=".45" stop-color="#242527"/><stop offset="1" stop-color="#161718"/></linearGradient>
      <linearGradient id="${u}tray" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3c3d40"/><stop offset=".5" stop-color="#1f2022"/><stop offset="1" stop-color="#4a4b4e"/></linearGradient>
      <linearGradient id="${u}cable" x1="0" y1="-60" x2="0" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#1a1b1d" stop-opacity="0"/><stop offset=".5" stop-color="#1a1b1d"/><stop offset="1" stop-color="#101112"/></linearGradient>
      <linearGradient id="${u}logo" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0a0a0b"/><stop offset="1" stop-color="#1a1b1d"/></linearGradient>
      <filter id="${u}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="${u}blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="${u}txt" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".7" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

    // desk glow
    el('ellipse', {cx: 310, cy: 246, rx: 300, ry: 40, class: 'kb-desk', filter: `url(#${u}blur2)`}, svg);
    // cable and its strain relief, entering the notch at the top centre
    const g = el('g', {class: 'kb-chassis'}, svg);
    el('path', {d: 'M308.5 -60V40', stroke: `url(#${u}cable)`, 'stroke-width': 5, fill: 'none'}, g);
    el('path', {d: 'M307.7 -60V40', stroke: 'rgba(255,255,255,.08)', 'stroke-width': .6, fill: 'none'}, g);
    // chassis: body, darker skirt band all round, lit outer edge, broad top sheen
    el('path', {d: BODY, fill: `url(#${u}body)`}, g);
    const clip = el('g', {'clip-path': `url(#${u}clip)`}, g);
    el('path', {d: BODY, fill: `url(#${u}sheen)`}, clip);
    el('path', {d: BODY, fill: 'none', stroke: 'rgba(255,255,255,.07)', 'stroke-width': 9}, clip);
    el('path', {d: BODY, fill: 'none', stroke: '#0b0b0c', 'stroke-width': 7.6}, clip);
    el('path', {d: 'M0 248H620', stroke: 'rgba(0,0,0,.35)', 'stroke-width': 30, filter: `url(#${u}blur)`}, clip);   // front lip falls away
    el('path', {d: BODY, fill: 'none', stroke: 'rgba(255,255,255,.2)', 'stroke-width': .8, class: 'kb-edge'}, g);
    // cable notch + plug
    el('path', {d: 'M289.5 44.8H327.5L323.6 57.4H293.4Z', fill: '#050506', stroke: 'rgba(255,255,255,.08)', 'stroke-width': .5}, g);
    el('path', {d: 'M302.6 38.5H314.4L315.4 53H301.6Z', fill: '#151617', stroke: 'rgba(255,255,255,.12)', 'stroke-width': .5}, g);
    // recessed wells (with a lit lower lip, like the moulded deck)
    for (const w of WELLS) {
      el('path', {d: rr([w[0], w[1] + .8, w[2], w[3]], 3.4), fill: 'rgba(255,255,255,.075)'}, g);
      el('path', {d: rr(w, 3.4), class: 'kb-plate'}, g);
    }
    // arrow cluster: inverted-T well
    const [ux, uy, uw] = KEYRECT.UPARW, [lx, ly, , lh] = KEYRECT.LTARW, [rx2, , rw] = KEYRECT.RTARW;
    const T = `M${ux - 2 + 3} ${uy - 2}H${ux + uw + 2 - 3}Q${ux + uw + 2} ${uy - 2} ${ux + uw + 2} ${uy + 1}V${ly - 2}H${rx2 + rw + 2 - 3}Q${rx2 + rw + 2} ${ly - 2} ${rx2 + rw + 2} ${ly + 1}V${ly + lh + 2 - 3}Q${rx2 + rw + 2} ${ly + lh + 2} ${rx2 + rw - 1} ${ly + lh + 2}H${lx + 1}Q${lx - 2} ${ly + lh + 2} ${lx - 2} ${ly + lh - 1}V${ly + 1}Q${lx - 2} ${ly - 2} ${lx + 1} ${ly - 2}H${ux - 2}V${uy + 1}Q${ux - 2} ${uy - 2} ${ux + 1} ${uy - 2}Z`;
    el('path', {d: T, fill: 'rgba(255,255,255,.075)', transform: 'translate(0 .8)'}, g);
    el('path', {d: T, class: 'kb-plate'}, g);
    // silver thumb tray
    const tb = bbox(range(/^T\d$/), 2.6);
    el('path', {d: rr([tb[0] - .6, tb[1] - .6, tb[2] + 1.2, tb[3] + 1.6], 5.5), fill: `url(#${u}tray)`}, g);
    el('path', {d: rr(tb, 5), fill: '#0b0b0c'}, g);
    // logo plate at the front edge
    el('path', {d: 'M291.2 254.6H325.8L328.4 272.8H288.6Z', fill: `url(#${u}logo)`, stroke: 'rgba(255,255,255,.14)', 'stroke-width': .5}, g);

    // indicator strip (top right): caps, num, scroll, gaming (green), macro (red)
    const ind = el('g', {class: 'kb-ind'}, svg);
    el('path', {d: rr([495.5, 71.4, 93, 14.2], 2), fill: 'rgba(255,255,255,.07)', transform: 'translate(0 .7)'}, ind);
    el('path', {d: rr([495.5, 71.4, 93, 14.2], 2), class: 'kb-indplate'}, ind);
    const leds = {};
    [['caps', 507.5, 'cap'], ['num', 523.5, 'num'], ['scroll', 539.8, 'scr'], ['game', 556.6, ''], ['macro', 573.6, '']].forEach(([k, x, t]) => {
      const gg = el('g', {class: 'kb-led ' + k}, ind);
      el('circle', {cx: x, cy: 78.5, r: 5.5, class: 'halo', filter: `url(#${u}blur)`}, gg);
      if (t) {
        // lock glyphs: a little box with the lock's symbol, like the printed icons
        el('rect', {x: x - 2.4, y: 76, width: 4.8, height: 5, rx: .8, class: 'glyph'}, gg);
        el('path', {d: t === 'cap' ? `M${x - 1.2} ${79.6}L${x} ${77.2}L${x + 1.2} ${79.6}` : t === 'num' ? `M${x - .4} ${77.6}L${x} ${77.2}V${79.9}` : `M${x} ${77.2}V${79.9}M${x - 1} ${78.9}L${x} ${79.9}L${x + 1} ${78.9}`, class: 'gl'}, gg);
      } else {
        el('circle', {cx: x, cy: 78.5, r: 3.1, class: 'ring'}, gg);
        el('circle', {cx: x, cy: 78.5, r: 1.5, class: 'dot'}, gg);
      }
      leds[k] = gg;
    });
    // emblem on the logo plate
    const em = el('g', {class: 'kb-emblem'}, svg);
    el('circle', {cx: 308.5, cy: 263.5, r: 7, class: 'halo', filter: `url(#${u}blur)`}, em);
    el('path', {d: 'M308.5 258.6l4.3 2.45v4.9l-4.3 2.45l-4.3 -2.45v-4.9z', class: 'hex'}, em);
    el('path', {d: 'M308.5 261.3v4.4M306.4 262.4l4.2 2.2M310.6 262.4l-4.2 2.2', class: 'hex'}, em);

    // under-key light bleed (one blurred group)
    const bleed = el('g', {class: 'kb-bleed', filter: `url(#${u}blur)`}, svg);
    const keysG = el('g', {class: 'kb-keys'}, svg);
    const map = {};
    for (const [id, , x, y, w, h] of KEYS) {
      const thumb = /^T\d$/.test(id);
      if (!thumb) el('rect', {x: x + 2, y: y + 2, width: w - 4, height: h - 4, rx: 3}, bleed);
      const k = el('g', {class: 'key' + (thumb ? ' thumb' : ''), 'data-id': id}, keysG);
      el('rect', {x: x + .9, y: y + .9, width: w - 1.8, height: h - 1.8, rx: 3, class: 'cap', fill: `url(#${u}${thumb ? 'tcap' : 'cap'})`}, k);
      el('rect', {x: x + 2.3, y: y + 1.7, width: w - 4.6, height: h - 5, rx: 2.2, class: 'top', fill: thumb ? 'none' : `url(#${u}top)`}, k);
      el('rect', {x: x + .9, y: y + .9, width: w - 1.8, height: h - 1.8, rx: 3, class: 'ring'}, k);
      if (!opts.mini) legend(k, id, x, y, w, h, u, thumb);
      map[id] = k;
      if (opts.interactive) k.addEventListener('click', () => opts.onKey && opts.onKey(id));
    }
    host.appendChild(svg);

    return {
      svg, map, leds,
      setColor(r, g, b) {
        const lum = Math.max(r, g, b) / 255;
        svg.style.setProperty('--kc', `rgb(${r|0},${g|0},${b|0})`);
        svg.style.setProperty('--kl', lum.toFixed(3));
      },
      setLeds(st) { for (const k in leds) leds[k].classList.toggle('on', !!st[k]); },
      press(id, on) { const k = map[id]; if (k) k.classList.toggle('down', on); },
      mark(id, cls, on) { const k = map[id]; if (k) k.classList.toggle(cls, on); },
      clear(cls) { for (const id in map) map[id].classList.remove(cls); },
      heat(counts) {
        const max = Math.max(1, ...Object.values(counts));
        for (const id in map) {
          const v = counts[id] || 0, x = v ? Math.pow(v / max, .45) : 0;
          const top = map[id].querySelector('.top');
          if (!v) { top.style.fill = ''; map[id].classList.remove('heat'); continue; }
          const h = 230 - 230 * x;                      // blue -> red
          top.style.fill = `hsl(${h} 90% ${18 + 32 * x}%)`;
          map[id].classList.add('heat');
        }
      },
      clearHeat() { for (const id in map) { map[id].querySelector('.top').style.fill = ''; map[id].classList.remove('heat'); } },
    };
  }
  return {create, KEYS, NAMES, idOf, ALL: KEYS.map(k => k[0])};
})();
