/* Mina Giydirmece — oyunun arayüzü: sekmeler, kıyafet seçme, renkler, rastgele kombin, fotoğraf. */
(() => {
  'use strict';
  const D = window.DOLL;
  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const KEY = 'kombin-yap-v1'; // oyunun eski adı; değişirse kayıtlı kombinler kaybolur
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const chance = (p) => Math.random() < p;
  const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Fotoğraftaki hâli: dalgalı ombre saç, dumanlı göz, mürdüm ruj, örgü bluz, ince zincir, saat
  const DEFAULT = {
    hair: 'dalgali', hairColor: 'ombre', lip: 'murdum', shadow: 'duman', blush: 'pembe',
    nail: 'bordo', nail2: 'beyaz', nailArt: 'duz', nailShape: 'oval',
    top: 'orgu', bottom: 'kot', dress: null, jacket: null, shoes: 'bot',
    necklace: 'altin', earrings: null, wrist: 'saat', hat: null, glasses: null, bag: null,
    bg: 'oda', colors: {},
    // Fostır, bebeğin kedisi: yanında oturur, kıyafeti yok
    pet: 'fostir', petTop: null, petNeck: null, petHat: null, petGlasses: null,
    bug: false, // böcek hâli (bug.js): sahnedeki "Böcek ol" düğmesiyle açılır
  };
  const PALETTE = [
    ['Beyaz', '#fbf8f3'], ['Krem', '#f1e4cf'], ['Bej', '#d8b894'], ['Kahve', '#7b5137'], ['Siyah', '#26232a'], ['Gri', '#a3a1ab'],
    ['Pudra', '#f4c6cf'], ['Pembe', '#f27ea9'], ['Fuşya', '#e0218a'], ['Kırmızı', '#d7263d'], ['Bordo', '#7a1e33'], ['Mercan', '#ff7f66'],
    ['Turuncu', '#f59a3c'], ['Sarı', '#ffd75e'], ['Mint', '#9be3c7'], ['Yeşil', '#3f9b6b'], ['Bebe mavisi', '#a9d4f5'], ['Mavi', '#3f7fd8'],
    ['Lacivert', '#26345f'], ['Lila', '#c7a6ef'], ['Mor', '#7a4bb5'],
  ];
  const ICONS = {
    sac: '<path d="M12 3.2c-4.6 0-7.4 3.2-7.4 7.6V20h3.2v-6.4a4.2 4.2 0 0 1 8.4 0V20h3.2v-9.2c0-4.4-2.8-7.6-7.4-7.6z"/><path d="M8.2 8.4c2.4.4 5.6-.4 7.6-2.4"/>',
    makyaj: '<path d="M8.5 21h7v-8.5h-7zM9.8 12.5V7.2l4.4-3.4v8.7"/>',
    tirnak: '<rect x="7" y="11" width="10" height="10.5" rx="2.6"/><path d="M9.6 11V8.6h4.8V11"/><rect x="10.4" y="2.6" width="3.2" height="6" rx="1.1"/><path d="M9.9 14.4v3.4"/>',
    ust: '<path d="M8.4 3.4L3.2 6.3l2.1 4.1 2.1-1.1V21h9.2V9.3l2.1 1.1 2.1-4.1-5.2-2.9c-.5 1.6-1.9 2.6-3.6 2.6s-3.1-1-3.6-2.6z"/>',
    alt: '<path d="M8 3.5h8l4.2 16.5H3.8zM8 6.5h8"/>',
    elbise: '<path d="M9.2 2.6v3.6L7.4 9.8l2.6 1.8L5 21.2h14l-5-9.6 2.6-1.8-1.8-3.6V2.6"/>',
    ceket: '<path d="M8.4 3.4L3.4 6.2V21h5.4V9.6l3.2 4.4 3.2-4.4V21h5.4V6.2l-5-2.8L12 8.2z"/>',
    ayakkabi: '<path d="M2.8 17.4c4.2 0 6.4-5.8 8.4-9.8 1.4 3 4 5.8 10 6.8v3H14l-1.2-2-1.2 2H2.8zM5 17.4v3"/>',
    taki: '<path d="M5.6 3.2c0 6 2.8 8.8 6.4 8.8s6.4-2.8 6.4-8.8"/><path d="M12 12l-3 4 3 5 3-5z"/>',
    aksesuar: '<path d="M3 18.2l1.2-11 4.8 4.8L12 5l3 7 4.8-4.8 1.2 11z"/><circle cx="12" cy="14.6" r="1.2"/>',
    fostir: '<path d="M4.6 20.2c-1.4-1.5-2-3.4-1.8-5.6l.8-10.6 4.8 3.9a9.8 9.8 0 0 1 7.2 0l4.8-3.9.8 10.6c.2 2.2-.4 4.1-1.8 5.6-1.8 1.6-4.4 2.2-7.4 2.2s-5.6-.6-7.4-2.2z"/><path d="M8.7 13.2v.5M15.3 13.2v.5M10.9 16.3h2.2L12 17.5z"/>',
    arka: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 16.4l5-5 4.2 4.2 3-3 5.8 5.8"/><circle cx="16" cy="8.8" r="1.8"/>',
  };
  const TABS = [
    { id: 'sac', name: 'Saç', groups: [{ key: 'hair', label: 'Model', kind: 'hair' }, { key: 'hairColor', label: 'Renk', kind: 'hairColor' }] },
    { id: 'makyaj', name: 'Makyaj', groups: [{ key: 'lip', label: 'Ruj', kind: 'lip' }, { key: 'shadow', label: 'Göz farı', kind: 'shadow' }, { key: 'blush', label: 'Allık', kind: 'blush' }] },
    { id: 'tirnak', name: 'Tırnak', groups: [{ key: 'nail', label: 'Oje rengi', kind: 'nail' }, { key: 'nailArt', label: 'Desen', kind: 'nailArt' }, { key: 'nail2', label: 'Desen rengi', kind: 'nail' }, { key: 'nailShape', label: 'Şekil', kind: 'nailShape' }] },
    { id: 'ust', name: 'Üst', groups: [{ key: 'top', kind: 'item' }] },
    { id: 'alt', name: 'Alt', groups: [{ key: 'bottom', kind: 'item' }] },
    { id: 'elbise', name: 'Elbise', groups: [{ key: 'dress', kind: 'item' }] },
    { id: 'ceket', name: 'Ceket', groups: [{ key: 'jacket', kind: 'item' }] },
    { id: 'ayakkabi', name: 'Ayakkabı', groups: [{ key: 'shoes', kind: 'item' }] },
    { id: 'taki', name: 'Takı', groups: [{ key: 'necklace', label: 'Kolye', kind: 'item' }, { key: 'earrings', label: 'Küpe', kind: 'item' }, { key: 'wrist', label: 'Saat ve bileklik', kind: 'item' }] },
    { id: 'aksesuar', name: 'Aksesuar', groups: [{ key: 'hat', label: 'Taç ve şapka', kind: 'item' }, { key: 'glasses', label: 'Gözlük', kind: 'item' }, { key: 'bag', label: 'Çanta', kind: 'item' }] },
    { id: 'fostir', name: 'Fostır', groups: [{ key: 'pet', label: 'Fostır', kind: 'item' }, { key: 'petTop', label: 'Kıyafet', kind: 'item' }, { key: 'petNeck', label: 'Tasma ve papyon', kind: 'item' }, { key: 'petHat', label: 'Şapka ve taç', kind: 'item' }, { key: 'petGlasses', label: 'Gözlük', kind: 'item' }] },
    { id: 'arka', name: 'Arka plan', groups: [{ key: 'bg', kind: 'scene' }] },
  ];
  const SAYINGS = {
    hello: ['Bugün ne giysem?', 'Hadi bana kombin yap!', 'Gardırobum seni bekliyor!', 'Ben Mina, hadi beni giydir!'],
    nice: ['Çok yakıştı!', 'Bayıldım!', 'Tam benlik!', 'Bu kombin efsane!', 'Şahane oldu!', 'Bunu çok sevdim!', 'Işıl ışıl oldum!', 'Aynen böyle kalsın!', 'Harika seçim!'],
    random: ['Sürpriz kombin!', 'Bakalım ne çıkacak…', 'Vay, bu da güzelmiş!', 'Şans kombini!'],
    photo: ['Gülümse!', 'Çek çek!', 'Profil fotoğrafı olur bu!'],
    reset: ['İlk hâlime döndüm!', 'Klasik ben!'],
    nails: ['Ojem çok güzel oldu!', 'Manikür tamam!', 'Tırnaklarım ışıl ışıl!', 'Bu desene bayıldım!', 'Tırnaklarıma bak!'],
    pet: ['Fostır çok tatlı oldu!', 'Fostır\'a çok yakıştı!', 'Kedim benden şık!', 'Fostır poz veriyor!', 'Ne tatlı şey bu!', 'Fostır\'la kombin olduk!'],
    bugOn: ['Böcek oldum!', 'Antenlerim çok tatlı!', 'Bana hamamböceği deme, böcek hanım de!', 'Dört kolum var, hem çay hem telefon!'],
    bugOff: ['Oh be, yine kız oldum!', 'Antenlerim gitti!', 'Çayımı da götürdüler!'],
    bug: ['Bir çay daha içsem mi?', 'Ofiste bugün çok iş var!', 'Kanatlarıma çok yakıştı!', 'Mesajlara bir bakayım…', 'Böceğim ama şığım!'],
    salak: ['Bu ne ya, salak!', 'Hiç beğenmedim, salak!', 'Olmamış bu, salak!', 'Çıkar şunu, salak!', 'Salak! Ben bunu giymem!', 'Ay salak, bu ne?'],
    pee: ['Fostııır! Yine mi?!', 'Fostır, burası tuvalet değil!', 'Ayy Fostır! Salak kedi!', 'Fostır! Kumun orada!', 'Fostıııır! Kim temizleyecek bunu?'],
  };
  const MEOWS = ['Miyav!', 'Miyav miyav!', 'Mırrr…', 'Miyaaav!', 'Prrr!'];
  const HISSES = ['Pıhhh!', 'Hhhhh!', 'Fısss!'];
  const PEE_SOUNDS = ['Psss…', 'Pısss…', 'Oh beee…'];
  // Mina'nın beğenmedikleri: biri seçilince kaşlarını çatar, "salak" der (Fostır'ınkilerde kedi tıslar)
  const DISLIKES = {
    'top:cizgili': 'Çizgili mi? Zebra gibi oldum, salak!',
    'top:kapsonlu': 'Kapüşonlu mu? Spora mı gidiyoruz, salak!',
    'bottom:esofman': 'Eşofmanla mı çıkayım, salak!',
    'bottom:kargo': 'Kargo pantolon mu? Asker miyim, salak!',
    'bottom:ekose': 'Ekose mi? Okul forması gibi, salak!',
    'dress:retro': 'Bu elbise anneannemin, salak!',
    'jacket:pelus': 'Peluş mu? Ayıcık gibi oldum, salak!',
    'shoes:sandalet': 'Bu kombine sandalet mi, salak!',
    'necklace:gerdanlik': 'Gerdanlık boğdu beni, salak!',
    'earrings:yildiz': 'Yıldız küpe mi? Çocuk muyum, salak!',
    'hat:hasir': 'Hasır şapka mı? Tarlaya mı gidiyoruz, salak!',
    'hat:duvak': 'Duvak mı? Daha erken, salak!',
    'glasses:yuvarlak': 'İnek öğrenci gibi oldum, salak!',
    'bag:hasir': 'Pazar filesi gibi, salak!',
    'hair:kakul': 'Saçımı kestin mi, salak!',
    'lip:nude': 'Rujsuz gibi oldum, salak!',
    'shadow:mavi': 'Mavi far mı? Salak!',
    'nail:sari': 'Sarı oje mi? Salak!',
    'nailShape:sivri': 'Cadı tırnağı gibi, salak!',
    'petTop:yagmurluk': 'Fostır beğenmedi, salak!',
    'petHat:silindir': 'Fostır beğenmedi, salak!',
  };

  // ---------- durum ----------
  let look = load();
  const memory = { top: null, bottom: null };
  let tab = 'ust';
  const thumbs = new Map(); // key:id -> button
  let sound = localStorage.getItem(KEY + '-ses') !== '0';
  let uid = 0;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') return sanitize(Object.assign({}, DEFAULT, s));
    } catch (e) { /* bozuk kayıt: baştan başla */ }
    return clone(DEFAULT);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function sanitize(l) {
    for (const cat of D.CATS.concat(D.PET_CATS)) if (l[cat] && !D.find(cat, l[cat])) l[cat] = null;
    if (!D.HAIRS[l.hair]) l.hair = DEFAULT.hair;
    if (!D.HAIR_COLORS[l.hairColor]) l.hairColor = DEFAULT.hairColor;
    if (!D.LIPS[l.lip]) l.lip = DEFAULT.lip;
    if (!D.SHADOWS[l.shadow]) l.shadow = DEFAULT.shadow;
    if (!D.BLUSH[l.blush]) l.blush = DEFAULT.blush;
    if (!D.NAILS[l.nail]) l.nail = DEFAULT.nail;
    if (!D.NAILS[l.nail2]) l.nail2 = DEFAULT.nail2;
    if (!D.NAIL_ART[l.nailArt]) l.nailArt = DEFAULT.nailArt;
    if (!D.NAIL_SHAPES[l.nailShape]) l.nailShape = DEFAULT.nailShape;
    if (!D.SCENES[l.bg]) l.bg = DEFAULT.bg;
    if (!l.colors || typeof l.colors !== 'object') l.colors = {};
    if (l.dress) { l.top = null; l.bottom = null; }
    l.bug = !!l.bug;
    return l;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch (e) { /* gizli sekme */ } }

  // ---------- sahne ----------
  const stage = $('#stage'), bgG = $('#bg'), dollG = $('#doll'), puddleG = $('#puddle'), angerG = $('#anger');
  D.PET_MOTION = !reduceMotion; // kuyruk sallama, göz kırpma
  const CONTENT = { x0: 40, x1: 460, y0: 16, y1: 1004 };
  const PET_X1 = 604; // Fostır sahnedeyken kuyruğunun sallanan ucu da görünsün
  let fittedPet = null, fittedBug = null;
  function fit() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    fittedPet = !!look.pet; fittedBug = !!look.bug;
    const x1 = fittedPet ? PET_X1 : CONTENT.x1;
    const cw = x1 - CONTENT.x0, ch = CONTENT.y1 - CONTENT.y0;
    const topPad = 70 / r.height * ch; // başlık ve düğmeler için üstte boşluk
    const needH = ch + topPad;
    // bebeğin bel hizasındaki sol kenarı: böcek hâlinde telefon tutan kol daha sola uzanır
    const xL = fittedBug ? 56 : 104;
    const cardW = Math.min(196, Math.max(108, innerWidth * 0.29)); // yakın görünüm kartının istenen genişliği
    let vw, vh, vx, vy;
    if (r.width / r.height > cw / needH) {
      // geniş sahnede bebek ortada; soldaki yakın görünüm kartına yer kalmazsa biraz sağa kayar.
      // Fostır sığmazsa görüntü sağa kayar, bebek yine tamamen görünür.
      vh = needH; vw = vh * r.width / r.height; vy = CONTENT.y0 - topPad;
      vx = Math.max(x1 - vw, Math.min(250 - vw / 2, xL - (cardW + 20) * vw / r.width));
    } else { vw = cw; vh = vw * r.height / r.width; vx = CONTENT.x0; vy = CONTENT.y1 - vh; }
    stage.setAttribute('viewBox', [vx, vy, vw, vh].map((v) => v.toFixed(1)).join(' '));
    // kart bebeğin soluna yerleşir; yer azsa küçülür
    const room = (xL - vx) * r.width / vw - 10;
    const w = Math.max(96, Math.min(cardW, room - 10));
    zoomView.style.width = Math.round(w) + 'px';
    zoomView.style.left = Math.round(Math.max(10, room - w)) + 'px';
  }
  let bgDrawn = null;
  function draw() {
    if (fittedPet !== !!look.pet || fittedBug !== !!look.bug) refit(); // Fostır gizlenip gelince ya da böcek olunca sahneyi yeniden sığdır
    if (!look.pet && puddleG.firstChild) puddleG.innerHTML = '';
    if (bgDrawn !== look.bg) { bgG.innerHTML = D.SCENES[look.bg].draw('bg' + look.bg); bgDrawn = look.bg; }
    const r = D.render(look, 'dl');
    dollG.innerHTML = '<defs>' + r.defs + '</defs>' + r.body;
    syncBug();
    drawZoom();
  }

  // ---------- yakın görünüm: tırnak sekmesinde büyük el, Fostır sekmesinde büyük Fostır ----------
  const zoomView = $('#zoomView'), zoomSvg = $('#zoomSvg');
  const NAIL_KEYS = new Set(['nail', 'nail2', 'nailArt', 'nailShape']);
  const PET_KEYS = new Set(D.PET_CATS);
  function drawZoom() {
    const kind = tab === 'tirnak' ? 'nail' : tab === 'fostir' && look.pet ? 'pet' : '';
    zoomView.hidden = !kind;
    if (!kind) { zoomSvg.innerHTML = ''; return; }
    const r = kind === 'nail' ? D.nailHand(D.nailSpec(look), 'zv') : D.petCard(look, 'zv');
    zoomSvg.setAttribute('viewBox', r.viewBox);
    zoomSvg.innerHTML = '<defs>' + r.defs + '</defs>' + r.body;
  }
  // desen seçiliyken desen rengi ojeyle aynıysa desen görünmez: başka renge geç
  function fixAccent() {
    if ((D.NAIL_ART[look.nailArt] || {}).accent && look.nail2 === look.nail) look.nail2 = D.lum(D.NAILS[look.nail].c) > 0.6 ? 'fusya' : 'beyaz';
  }

  // göz kırpma
  function blinkLoop() {
    setTimeout(() => {
      if (!document.hidden) { stage.classList.add('blink'); setTimeout(() => stage.classList.remove('blink'), 140); }
      blinkLoop();
    }, 2600 + Math.random() * 3600);
  }

  // ---------- küçük resimler ----------
  function svgEl(vb, markup, cls) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', cls || 'th');
    s.setAttribute('aria-hidden', 'true');
    if (vb) s.setAttribute('viewBox', vb);
    s.innerHTML = markup;
    return s;
  }
  // içeriği ölç, kare bir görüş kutusuna sığdır
  function fitThumb(svg, pad) {
    const g = svg.querySelector('g.fitme');
    if (!g) return;
    let b;
    try { b = g.getBBox(); } catch (e) { return; }
    if (!b.width || !b.height) return;
    const size = Math.max(b.width, b.height) * (1 + (pad || 0.14));
    svg.setAttribute('viewBox', [b.x + b.width / 2 - size / 2, b.y + b.height / 2 - size / 2, size, size].map((v) => v.toFixed(1)).join(' '));
  }
  // küpe ve bileklik iki yanda olduğu için tek tarafı göster
  const CROP = { earrings: '160 196 50 50', wrist: '108 520 64 64' };
  function itemThumb(cat, item) {
    if (PET_KEYS.has(cat)) { const p = D.renderPetItem(cat, item, D.colorOf(look, cat, item), 't' + (uid++)); return svgEl(p.viewBox, '<defs>' + p.defs + '</defs>' + p.body); }
    const r = D.renderItem(cat, item, D.colorOf(look, cat, item), 't' + (uid++));
    return svgEl(CROP[cat] || null, '<defs>' + r.defs + '</defs><g class="' + (CROP[cat] ? '' : 'fitme') + '">' + r.body + '</g>');
  }
  function hairThumb(id, color) {
    const ctx = D.Ctx('t' + (uid++));
    const H = D.hairDefs(ctx, color);
    const hair = D.HAIRS[id];
    const mk = { lip: D.LIPS[look.lip].c, eye: D.SHADOWS[look.shadow].c, eyeId: look.shadow, blush: D.BLUSH[look.blush].c, blushId: look.blush };
    const body = hair.back(ctx, H) + D.body(ctx) + D.face(ctx, mk) + D.base(ctx, 'top') + hair.front(ctx, H);
    return svgEl('105 14 290 290', '<defs>' + ctx.defs() + '</defs>' + body);
  }
  function sceneThumb(id) {
    return svgEl('-260 -40 1020 1020', D.SCENES[id].draw('ts' + (uid++)));
  }
  function nailThumb(over) {
    const r = D.nailThumb(Object.assign(D.nailSpec(look), over), 'tn' + (uid++));
    return svgEl(r.viewBox, '<defs>' + r.defs + '</defs>' + r.body);
  }
  const noneIcon = () => { const d = document.createElement('i'); d.className = 'none-ico'; return d; };

  // ---------- sekmeler ve paneller ----------
  const tabsEl = $('#tabs'), pane = $('#pane');
  function buildTabs() {
    for (const t of TABS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab'); b.id = 'tab-' + t.id;
      b.setAttribute('aria-controls', 'pane');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[t.id] + '</svg><span>' + t.name + '</span>';
      b.addEventListener('click', () => openTab(t.id, true));
      tabsEl.appendChild(b);
    }
    tabsEl.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const i = TABS.findIndex((t) => t.id === tab);
      const n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
      openTab(n.id, true);
      $('#tab-' + n.id).focus();
      e.preventDefault();
    });
  }
  function openTab(id, user) {
    tab = id;
    for (const b of tabsEl.children) {
      const on = b.id === 'tab-' + id;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
      if (on && user) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    pane.setAttribute('aria-labelledby', 'tab-' + id);
    drawZoom();
    renderPane();
    pane.scrollTop = 0;
  }

  function renderPane() {
    const t = TABS.find((x) => x.id === tab);
    pane.innerHTML = '';
    thumbs.clear();
    const fits = [];
    for (const g of t.groups) {
      if (g.key === 'nail2' && !(D.NAIL_ART[look.nailArt] || {}).accent) continue; // düz ojede desen rengi yok
      const sec = document.createElement('div');
      sec.className = 'group';
      if (g.label) { const h = document.createElement('h3'); h.textContent = g.label; sec.appendChild(h); }
      if (g.kind === 'item') {
        const grid = document.createElement('div');
        grid.className = 'grid';
        grid.setAttribute('role', 'group');
        grid.setAttribute('aria-label', g.label || t.name);
        grid.appendChild(button(g.key, null, 'Yok', noneIcon()));
        for (const it of D.ITEMS[g.key]) {
          const svg = itemThumb(g.key, it);
          grid.appendChild(button(g.key, it.id, it.name, svg));
          fits.push(svg);
        }
        sec.appendChild(grid);
        sec.appendChild(paletteFor(g.key));
      } else if (g.kind === 'hair') {
        const grid = document.createElement('div');
        grid.className = 'grid';
        for (const [id, h] of Object.entries(D.HAIRS)) grid.appendChild(button('hair', id, h.name, hairThumb(id, look.hairColor)));
        sec.appendChild(grid);
      } else if (g.kind === 'scene') {
        const grid = document.createElement('div');
        grid.className = 'grid';
        for (const [id, sc] of Object.entries(D.SCENES)) grid.appendChild(button('bg', id, sc.name, sceneThumb(id)));
        sec.appendChild(grid);
      } else if (g.kind === 'nailArt' || g.kind === 'nailShape') {
        const grid = document.createElement('div');
        grid.className = 'grid';
        const art = g.kind === 'nailArt';
        for (const [id, v] of Object.entries(art ? D.NAIL_ART : D.NAIL_SHAPES)) grid.appendChild(button(g.key, id, v.name, nailThumb(art ? { art: id } : { shape: id })));
        sec.appendChild(grid);
      } else {
        sec.appendChild(swatchRow(g.key, g.kind));
      }
      pane.appendChild(sec);
    }
    requestAnimationFrame(() => fits.forEach((s) => fitThumb(s)));
    syncPressed();
  }

  function button(key, id, name, visual) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'item';
    b.dataset.key = key; b.dataset.id = id || '';
    b.title = name;
    b.setAttribute('aria-label', name);
    b.appendChild(visual);
    const s = document.createElement('span'); s.textContent = name; s.setAttribute('aria-hidden', 'true');
    b.appendChild(s);
    b.addEventListener('click', () => choose(key, id, b));
    thumbs.set(key + ':' + (id || ''), b);
    return b;
  }

  function swatchRow(key, kind) {
    const row = document.createElement('div');
    row.className = 'swatches';
    const src = { hairColor: D.HAIR_COLORS, lip: D.LIPS, shadow: D.SHADOWS, blush: D.BLUSH, nail: D.NAILS }[kind];
    for (const [id, v] of Object.entries(src)) {
      const wrap = document.createElement('div');
      wrap.className = 'swwrap';
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sw'; b.dataset.key = key; b.dataset.id = id;
      b.title = v.name; b.setAttribute('aria-label', v.name);
      if (kind === 'hairColor') b.style.background = 'linear-gradient(160deg,' + v.sw[0] + ' 30%,' + v.sw[1] + ')';
      else if (kind === 'shadow') b.style.background = 'radial-gradient(circle at 50% 60%,' + v.c[0] + ' 30%,' + v.c[1] + ')';
      else if (kind === 'blush') b.style.background = v.c ? 'radial-gradient(circle,' + v.c + ' 20%,#fff5f2 75%)' : '#fff';
      else if (kind === 'lip') b.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#fbe9ef"/><path d="M8,20 C13,14 17,12 20,15 C23,12 27,14 32,20 C27,28 13,28 8,20Z" fill="' + v.c + '"/><path d="M8,20 C15,22 25,22 32,20" stroke="' + D.tone(v.c, -0.25) + '" stroke-width="1.4" fill="none"/></svg>';
      else if (kind === 'nail') {
        const gid = 'swm' + key + id;
        const metal = v.metal ? '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="' + D.tone(v.c, -0.22) + '"/><stop offset=".35" stop-color="' + D.tone(v.c, 0.25) + '"/><stop offset=".6" stop-color="' + v.c + '"/><stop offset="1" stop-color="' + D.tone(v.c, -0.25) + '"/></linearGradient></defs>' : '';
        b.innerHTML = '<svg viewBox="0 0 40 40">' + metal + '<circle cx="20" cy="20" r="20" fill="#fbe9ef"/><rect x="13" y="8" width="14" height="22" rx="7" fill="' + (v.metal ? 'url(#' + gid + ')' : v.c) + '" stroke="' + D.tone(v.c, -0.25) + '" stroke-width=".8"/><rect x="16" y="11" width="3" height="10" rx="1.5" fill="#fff" opacity=".5"/></svg>';
      }
      if (kind === 'blush' && !v.c) b.innerHTML = '<i class="none-ico" style="width:70%;margin:15%"></i>';
      b.addEventListener('click', () => choose(key, id, b));
      thumbs.set(key + ':' + id, b);
      const lab = document.createElement('span'); lab.className = 'sw-label'; lab.textContent = v.name; lab.setAttribute('aria-hidden', 'true');
      wrap.append(b, lab);
      row.appendChild(wrap);
    }
    return row;
  }

  function paletteFor(cat) {
    const box = document.createElement('div');
    box.className = 'palette';
    box.dataset.cat = cat;
    const h = document.createElement('h4'); box.appendChild(h);
    const row = document.createElement('div'); row.className = 'swatches'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Renk');
    for (const [name, hex] of PALETTE) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sw'; b.style.background = hex; b.dataset.hex = hex;
      b.title = name; b.setAttribute('aria-label', name);
      b.addEventListener('click', () => recolor(cat, hex));
      row.appendChild(b);
    }
    box.appendChild(row);
    return box;
  }

  function syncPressed() {
    for (const [k, b] of thumbs) {
      const [key, id] = k.split(':');
      const cur = look[key] || '';
      b.setAttribute('aria-pressed', String(cur === id));
    }
    for (const box of pane.querySelectorAll('.palette')) {
      const cat = box.dataset.cat, it = D.find(cat, look[cat]);
      if (!it || it.noColor) { box.hidden = true; continue; }
      box.hidden = false;
      box.querySelector('h4').textContent = it.name + ' rengi';
      const cur = D.colorOf(look, cat, it).toLowerCase();
      for (const b of box.querySelectorAll('.sw')) b.setAttribute('aria-pressed', String(b.dataset.hex.toLowerCase() === cur));
    }
  }

  // ---------- seçim ----------
  const OPTIONAL = new Set(D.CATS.concat(D.PET_CATS));
  function choose(key, id, btn) {
    const was = look[key];
    if (OPTIONAL.has(key) && was === id && id) id = null; // aynı parçaya tekrar basınca çıkar
    if (was === id) { sparkle(btn); return; }
    if (key === 'dress' && id) {
      if (look.top) memory.top = look.top;
      if (look.bottom) memory.bottom = look.bottom;
      look.top = null; look.bottom = null;
    }
    if ((key === 'top' || key === 'bottom') && id && look.dress) {
      look.dress = null;
      const other = key === 'top' ? 'bottom' : 'top';
      if (!look[other] && memory[other]) look[other] = memory[other];
    }
    look[key] = id;
    if (PET_KEYS.has(key) && key !== 'pet' && id && !look.pet) look.pet = 'fostir'; // kıyafet seçilince Fostır gelir
    if (key === 'nail' || key === 'nailArt') fixAccent();
    if ((key === 'hairColor' && tab === 'sac') || NAIL_KEYS.has(key)) {
      // küçük resimler yeni renkle çizilsin; kaydırma yeri korunur
      save(); draw();
      const st = pane.scrollTop; renderPane(); pane.scrollTop = st;
    } else { save(); draw(); syncPressed(); }
    const bad = id ? DISLIKES[key + ':' + id] : null;
    sfx(bad ? 'nope' : id ? 'pick' : 'off');
    sparkle(btn);
    if (bad) { grumble(key, bad); return; }
    calm();
    if (NAIL_KEYS.has(key)) { if (chance(0.35)) say(pick(SAYINGS.nails)); }
    else if (PET_KEYS.has(key)) { if (id && chance(0.4)) { meow(); petSay(pick(MEOWS)); } else if (id && chance(0.35)) say(pick(SAYINGS.pet)); }
    else if (id && chance(0.28)) say(pick(look.bug && chance(0.5) ? SAYINGS.bug : SAYINGS.nice));
  }
  function recolor(cat, hex) {
    const it = D.find(cat, look[cat]);
    if (!it) return;
    look.colors[cat + ':' + it.id] = hex;
    save(); draw(); syncPressed();
    // küçük resmi yeni renkle çiz
    const b = thumbs.get(cat + ':' + it.id);
    if (b) { const old = b.querySelector('svg.th'); const n = itemThumb(cat, it); old.replaceWith(n); fitThumb(n); }
    sfx('color');
    sparkle(null);
  }

  // ---------- rastgele, baştan ----------
  function randomLook() {
    const l = clone(DEFAULT);
    l.colors = Object.assign({}, look.colors);
    const ids = (cat) => D.ITEMS[cat].map((i) => i.id);
    const rc = (cat, id) => { const it = D.find(cat, id); if (it && !it.noColor && chance(0.6)) l.colors[cat + ':' + id] = pick(PALETTE)[1]; };
    l.hair = pick(Object.keys(D.HAIRS));
    l.hairColor = chance(0.6) ? pick(['ombre', 'siyah', 'kahve', 'kestane', 'bal', 'sari']) : pick(Object.keys(D.HAIR_COLORS));
    l.lip = pick(Object.keys(D.LIPS)); l.shadow = pick(Object.keys(D.SHADOWS)); l.blush = pick(Object.keys(D.BLUSH)); l.nail = pick(Object.keys(D.NAILS));
    l.nailArt = chance(0.5) ? pick(Object.keys(D.NAIL_ART).filter((a) => a !== 'duz')) : 'duz';
    l.nail2 = pick(['beyaz', 'altin', 'gumus', 'siyah', 'pembe', 'fusya', 'pudra', 'mavi'].filter((c) => c !== l.nail));
    l.nailShape = chance(0.45) ? 'oval' : pick(Object.keys(D.NAIL_SHAPES));
    if (chance(0.35)) { l.dress = pick(ids('dress')); l.top = null; l.bottom = null; rc('dress', l.dress); }
    else { l.top = pick(ids('top')); l.bottom = pick(ids('bottom')); rc('top', l.top); rc('bottom', l.bottom); }
    l.jacket = chance(0.35) && l.dress !== 'gelinlik' ? pick(ids('jacket')) : null; if (l.jacket) rc('jacket', l.jacket);
    l.shoes = pick(ids('shoes')); rc('shoes', l.shoes);
    l.necklace = chance(0.6) ? pick(ids('necklace')) : null;
    l.earrings = chance(0.55) ? pick(ids('earrings')) : null;
    l.wrist = chance(0.55) ? pick(ids('wrist')) : null;
    l.hat = chance(0.3) ? pick(ids('hat').filter((h) => h !== 'duvak' || l.dress === 'gelinlik')) : null;
    if (l.dress === 'gelinlik' && chance(0.7)) l.hat = 'duvak';
    l.glasses = chance(0.18) ? pick(ids('glasses')) : null;
    l.bag = chance(0.35) ? pick(ids('bag')) : null; if (l.bag) rc('bag', l.bag);
    l.bg = chance(0.5) ? pick(Object.keys(D.SCENES)) : look.bg;
    // Fostır yerinde kalır (gizlendiyse gizli), kıyafeti karışır
    l.pet = look.pet;
    l.bug = !!look.bug;
    for (const [cat, p] of [['petTop', 0.5], ['petNeck', 0.55], ['petHat', 0.45], ['petGlasses', 0.15]]) { l[cat] = chance(p) ? pick(ids(cat)) : null; if (l[cat]) rc(cat, l[cat]); }
    return l;
  }
  $('#btnRandom').addEventListener('click', () => {
    look = randomLook(); save(); draw(); renderPane();
    sparkle(null, 10);
    // rastgele kombinde beğenmediği bir şey varsa arada söylenir
    const bad = Object.keys(DISLIKES).filter((k) => { const [c, id] = k.split(':'); return look[c] === id && (look.pet || !PET_KEYS.has(c)); });
    const k = bad.length && chance(0.4) ? pick(bad) : null;
    if (k) { sfx('nope'); grumble(k.split(':')[0], DISLIKES[k]); }
    else { sfx('random'); calm(); say(pick(SAYINGS.random)); }
  });
  $('#btnReset').addEventListener('click', () => {
    look = clone(DEFAULT); save(); draw(); renderPane();
    sfx('random'); sparkle(null, 6); calm(); say(pick(SAYINGS.reset));
  });

  // ---------- konuşma balonu ----------
  const bubble = $('#bubble'), bubbleText = $('#bubbleText');
  let bubbleTimer = 0, lastSay = 0;
  function say(text, ms, angry) {
    const now = Date.now();
    if (now - lastSay < 2500 && !ms) return;
    lastSay = now;
    bubbleText.textContent = text;
    bubble.classList.toggle('mad', !!angry);
    bubble.hidden = false;
    bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = '';
    placeBubble();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble.hidden = true; }, ms || 2600);
  }
  function placeBubble() {
    const m = stage.getScreenCTM();
    const wrap = stage.parentNode.getBoundingClientRect();
    if (!m) return;
    const at = (x, y) => { const p = stage.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(m); };
    const cheek = at(318, 205), crown = at(250, 70);
    const room = wrap.right - cheek.x - 10;
    bubble.style.maxWidth = Math.max(120, Math.min(260, room)) + 'px';
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    let x = cheek.x - wrap.left - 4, y = cheek.y - wrap.top - bh - 14;
    if (x + bw > wrap.width - 6) x = wrap.width - 6 - bw;
    y = Math.max(y, Math.min(crown.y - wrap.top, 64));
    // left/top ile: açılış animasyonu transform kullandığı için balon bir an sol üst köşeye kaçmasın
    bubble.style.left = Math.round(x) + 'px'; bubble.style.top = Math.round(y) + 'px';
  }

  // ---------- Fostır: balon, kalpler, dokununca miyav ----------
  const petBubble = $('#petBubble'), petBubbleText = $('#petBubbleText');
  let petTimer = 0;
  function petSay(text) {
    if (!look.pet) return;
    petBubbleText.textContent = text;
    petBubble.hidden = false;
    petBubble.style.animation = 'none'; void petBubble.offsetWidth; petBubble.style.animation = '';
    placePetBubble();
    clearTimeout(petTimer);
    petTimer = setTimeout(() => { petBubble.hidden = true; }, 1800);
  }
  function placePetBubble() {
    const m = stage.getScreenCTM(), wrap = stage.parentNode.getBoundingClientRect();
    if (!m) return;
    const p = stage.createSVGPoint(); p.x = D.PET_AT.x + 8; p.y = D.PET_AT.y - 236;
    const q = p.matrixTransform(m);
    const bw = petBubble.offsetWidth, bh = petBubble.offsetHeight;
    const x = Math.max(6, Math.min(q.x - wrap.left - 20, wrap.width - 6 - bw)), y = q.y - wrap.top - bh - 12;
    petBubble.style.left = Math.round(x) + 'px'; petBubble.style.top = Math.round(y) + 'px';
  }
  const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.4-4.5-9.5-9.1C1.1 8.7 3.1 5 6.7 5c2.2 0 3.7 1.2 5.3 3.2C13.6 6.2 15.1 5 17.3 5c3.6 0 5.6 3.7 4.2 6.9C19.4 16.5 12 21 12 21z"/></svg>';
  function hearts(n) {
    if (reduceMotion) return;
    const m = stage.getScreenCTM(), wrap = stage.parentNode.getBoundingClientRect();
    if (!m) return;
    for (let i = 0; i < n; i++) {
      const p = stage.createSVGPoint();
      p.x = D.PET_AT.x - 60 + Math.random() * 120; p.y = D.PET_AT.y - 250 + Math.random() * 100;
      const q = p.matrixTransform(m);
      const s = document.createElement('i');
      s.className = 'spark'; s.innerHTML = HEART;
      s.style.left = (q.x - wrap.left) + 'px'; s.style.top = (q.y - wrap.top) + 'px';
      s.style.animationDelay = (i * 80) + 'ms';
      s.style.color = pick(['#ff7eb3', '#ff9cc5', '#f2508f', '#ffc2da']);
      fx.appendChild(s);
      setTimeout(() => s.remove(), 1100 + i * 80);
    }
  }
  function meow() {
    if (!sound) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime, up = 0.9 + Math.random() * 0.25;
    const o = a.createOscillator(), bp = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520 * up, t);
    o.frequency.linearRampToValueAtTime(790 * up, t + 0.16);
    o.frequency.linearRampToValueAtTime(700 * up, t + 0.3);
    o.frequency.exponentialRampToValueAtTime(430 * up, t + 0.56);
    bp.type = 'bandpass'; bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(2300, t);
    bp.frequency.linearRampToValueAtTime(1500, t + 0.25);
    bp.frequency.linearRampToValueAtTime(950, t + 0.56);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.05);
    g.gain.setValueAtTime(0.22, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(bp).connect(g).connect(a.destination);
    o.start(t); o.stop(t + 0.62);
  }
  // hışırtı: Fostır'ın tıslaması ve çişinin sesi
  function noise(dur, freq, q, vol, attack) {
    if (!sound) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime, len = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(a.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }

  // ---------- Mina kızınca: kaş çatma, büzük dudak, kızgınlık işareti ----------
  const VEIN = 'M-4,-14 v5 q0,5 -5,5 h-5 M4,-14 v5 q0,5 5,5 h5 M-4,14 v-5 q0,-5 -5,-5 h-5 M4,14 v-5 q0,-5 5,-5 h5';
  let madTimer = 0;
  function mad(ms) {
    stage.classList.add('mad');
    // başının sol üstünde (balon sağda çıkıyor)
    angerG.innerHTML = '<g transform="translate(176,98) scale(2)"><g>' +
      (reduceMotion ? '' : '<animateTransform attributeName="transform" type="scale" values=".2;1.3;1;1.14;1" keyTimes="0;.25;.45;.7;1" dur=".9s" begin="indefinite" fill="freeze"/>') +
      '<path d="' + VEIN + '" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + VEIN + '" fill="none" stroke="#e3254a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g></g>';
    const an = angerG.querySelector('animateTransform');
    if (an && an.beginElement) an.beginElement();
    clearTimeout(madTimer);
    madTimer = setTimeout(calm, ms);
  }
  function calm() {
    clearTimeout(madTimer);
    stage.classList.remove('mad');
    angerG.innerHTML = '';
    if (bubble.classList.contains('mad')) bubble.hidden = true; // kızgın balon da kalmasın
  }
  // beğenmediği bir şey seçildi: Fostır'ınkiyse kedi tıslar; Mina kızar ve "salak" der
  function grumble(key, line) {
    const forPet = PET_KEYS.has(key);
    if (forPet && look.pet) { noise(0.55, 2600, 0.8, 0.16, 0.02); petSay(pick(HISSES)); }
    mad(2300);
    say(forPet || chance(0.65) ? line : pick(SAYINGS.salak), 2400, true);
  }

  // ---------- Fostır arada bir çişini yapar ----------
  let peeTimer = 0, peeing = false;
  // düzensiz kenarlı su birikintisi: kedinin iki yanından ve arkasından taşar
  const PUDDLE = D.sp([1, 0.86, 1.08, 0.92, 1.12, 0.9, 1, 0.95, 1.1, 0.88, 1.05, 0.93].map((r, i) => {
    const a = i * Math.PI / 6; return [Math.round(108 * r * Math.cos(a) * 10) / 10, Math.round(18 * r * Math.sin(a) * 10) / 10];
  }));
  function schedulePee(ms) {
    clearTimeout(peeTimer);
    peeTimer = setTimeout(pee, ms || 45000 + Math.random() * 45000);
  }
  function pee() {
    if (!look.pet || document.hidden || !photo.hidden || peeing) { schedulePee(); return; }
    peeing = true;
    const anim = !reduceMotion;
    // kedinin altından yayılan sarı su birikintisi (Fostır'ın arkasında kalır, kaydedilen fotoğrafa girmez)
    puddleG.style.transition = ''; puddleG.style.opacity = '1';
    puddleG.innerHTML = '<g transform="translate(' + (D.PET_AT.x + 34) + ',' + (D.PET_AT.y - 2) + ')"><g>' +
      (anim ? '<animateTransform attributeName="transform" type="scale" values=".04 .04;1 1" keyTimes="0;1" calcMode="spline" keySplines=".25 .8 .35 1" dur="2.2s" begin="indefinite" fill="freeze"/>' : '') +
      '<path d="' + PUDDLE + '" fill="#f6d53c" opacity=".82" stroke="#d9a61c" stroke-width="2.4" stroke-opacity=".7"/>' +
      '<ellipse cx="-44" cy="-5" rx="34" ry="3.8" fill="#fffbd1" opacity=".9"/>' +
      '<ellipse cx="52" cy="3" rx="16" ry="2.6" fill="#fffbd1" opacity=".75"/>' +
      '<ellipse cx="116" cy="6" rx="7" ry="2.8" fill="#f6d53c" stroke="#d9a61c" stroke-width="1.4" opacity=".85"/>' +
      '<ellipse cx="-118" cy="3" rx="5" ry="2.2" fill="#f6d53c" stroke="#d9a61c" stroke-width="1.2" opacity=".85"/>' +
      '</g></g>';
    if (anim) {
      const grow = puddleG.querySelector('animateTransform');
      if (grow && grow.beginElement) grow.beginElement();
      // Fostır biraz çömelir
      const g = dollG.querySelector('.pet');
      if (g) {
        g.insertAdjacentHTML('beforeend', '<animateTransform attributeName="transform" type="scale" additive="sum" values="1 1;1.04 .94;1.04 .94;1 1" keyTimes="0;.15;.85;1" dur="2.6s" begin="indefinite"/>');
        const sq = g.lastElementChild; if (sq && sq.beginElement) sq.beginElement();
      }
    }
    noise(1.8, 4200, 1.1, 0.11, 0.15);
    petSay(pick(PEE_SOUNDS));
    setTimeout(() => { if (look.pet) { mad(2600); say(pick(SAYINGS.pee), 2600, true); } }, 1900);
    setTimeout(() => { puddleG.style.transition = 'opacity 1.2s'; puddleG.style.opacity = '0'; }, 6500);
    setTimeout(() => { puddleG.innerHTML = ''; peeing = false; schedulePee(); }, 7800);
  }
  // sahnedeki Fostır'a dokununca: miyav, kalpler ve Fostır sekmesi
  dollG.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('.pet')) return;
    meow(); petSay(pick(MEOWS)); hearts(5);
    if (tab !== 'fostir') openTab('fostir', true);
  });

  // ---------- parıltı ----------
  const fx = $('#fx');
  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.5c.6 4.6 2.4 7.6 10.5 10.5-8.1 2.9-9.9 5.9-10.5 10.5-.6-4.6-2.4-7.6-10.5-10.5C9.6 9.1 11.4 6.1 12 1.5z"/></svg>';
  function sparkle(_btn, n) {
    if (reduceMotion) return;
    const m = stage.getScreenCTM(), wrap = stage.parentNode.getBoundingClientRect();
    if (!m) return;
    for (let i = 0; i < (n || 5); i++) {
      const p = stage.createSVGPoint();
      p.x = 120 + Math.random() * 260; p.y = 120 + Math.random() * 760;
      const q = p.matrixTransform(m);
      const s = document.createElement('i');
      s.className = 'spark'; s.innerHTML = STAR;
      s.style.left = (q.x - wrap.left) + 'px'; s.style.top = (q.y - wrap.top) + 'px';
      s.style.animationDelay = (i * 60) + 'ms';
      s.style.color = pick(['#fff', '#fff6b8', '#ffd1e6', '#e6dcff']);
      fx.appendChild(s);
      setTimeout(() => s.remove(), 1100 + i * 60);
    }
  }

  // ---------- ses ----------
  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, t0, dur, type, vol) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, a.currentTime + t0);
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, a.currentTime + t0 + dur * 0.8);
    g.gain.setValueAtTime(0.0001, a.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, a.currentTime + t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.02);
  }
  function sfx(kind) {
    if (!sound) return;
    if (kind === 'pick') { tone(880, 0, 0.12, 'sine', 0.1); tone(1320, 0.05, 0.14, 'triangle', 0.06); }
    else if (kind === 'off') tone(520, 0, 0.12, 'sine', 0.08);
    else if (kind === 'color') tone(1046, 0, 0.1, 'triangle', 0.07);
    else if (kind === 'bug') { [392, 330, 494, 659].forEach((fq, i) => tone(fq, i * 0.07, 0.12, 'square', 0.045)); noise(0.3, 1600, 0.7, 0.06, 0.01); }
    else if (kind === 'nope') {
      const a = audio(); if (!a) return;
      [[311, 0], [233, 0.13]].forEach(([f, d]) => {
        const t = a.currentTime + d, o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.16);
        lp.type = 'lowpass'; lp.frequency.value = 1400;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
        o.connect(lp).connect(g).connect(a.destination); o.start(t); o.stop(t + 0.2);
      });
    }
    else if (kind === 'random') [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.16, 'triangle', 0.07));
    else if (kind === 'photo') {
      const a = audio(); if (!a) return;
      const len = a.sampleRate * 0.12, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = a.createBufferSource(), g = a.createGain(); g.gain.value = 0.25;
      src.buffer = buf; src.connect(g).connect(a.destination); src.start();
    }
  }
  const btnSound = $('#btnSound');
  function setSound(on) { sound = on; btnSound.setAttribute('aria-pressed', String(on)); try { localStorage.setItem(KEY + '-ses', on ? '1' : '0'); } catch (e) { /* yok */ } }
  btnSound.addEventListener('click', () => { setSound(!sound); if (sound) sfx('pick'); });
  setSound(sound);

  // ---------- fotoğraf ----------
  const photo = $('#photo'), photoImg = $('#photoImg'), photoSave = $('#photoSave'), photoShare = $('#photoShare');
  let photoBlob = null, photoUrl = null;
  async function makePhoto() {
    const W = 1080, H = 1350;
    const r = D.render(look, 'ph');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="-150 12 800 1000">' + D.SCENES[look.bg].draw('pb') + '<defs>' + r.defs + '</defs>' + r.body + '</svg>';
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const c = cv.getContext('2d');
      c.drawImage(img, 0, 0, W, H);
      try { await document.fonts.load('70px Pacifico'); } catch (e) { /* yazı tipi yoksa sistem yazısı */ }
      // yazı sol üstte, sayfadaki başlık gibi iki satır: sağ altta Fostır oturuyor
      c.save(); c.translate(40, 94); c.rotate(-4 * Math.PI / 180);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.strokeStyle = '#c93576'; c.lineJoin = 'round';
      c.font = '70px Pacifico, cursive'; c.lineWidth = 10;
      c.strokeText('Mina', 0, 0); c.fillStyle = '#fff2a8'; c.fillText('Mina', 0, 0);
      c.font = '46px Pacifico, cursive'; c.lineWidth = 8;
      c.strokeText('Giydirmece', 44, 56); c.fillStyle = '#fff'; c.fillText('Giydirmece', 44, 56);
      c.restore();
      return await new Promise((res) => cv.toBlob(res, 'image/png'));
    } finally { URL.revokeObjectURL(url); }
  }
  $('#btnPhoto').addEventListener('click', async () => {
    sfx('photo');
    stage.parentNode.animate && !reduceMotion && stage.parentNode.animate([{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }], { duration: 260 });
    say(pick(SAYINGS.photo), 1600);
    try {
      photoBlob = await makePhoto();
      if (!photoBlob) throw new Error('boş');
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = URL.createObjectURL(photoBlob);
      photoImg.src = photoUrl;
      photoSave.href = photoUrl;
      photoSave.download = 'mina-giydirmece-' + new Date().toISOString().slice(0, 10) + '.png';
      const file = new File([photoBlob], 'mina-giydirmece.png', { type: 'image/png' });
      photoShare.hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
      photo.hidden = false;
      $('#photoClose').focus();
    } catch (e) {
      say('Fotoğraf çekilemedi, tekrar dener misin?', 2600);
    }
  });
  photoShare.addEventListener('click', async () => {
    if (!photoBlob) return;
    try { await navigator.share({ files: [new File([photoBlob], 'mina-giydirmece.png', { type: 'image/png' })], title: 'Mina Giydirmece' }); } catch (e) { /* vazgeçildi */ }
  });
  function closePhoto() { photo.hidden = true; $('#btnPhoto').focus(); }
  $('#photoClose').addEventListener('click', closePhoto);
  photo.addEventListener('click', (e) => { if (e.target === photo) closePhoto(); });

  // ---------- klavye ----------
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!photo.hidden) { if (e.key === 'Escape') closePhoto(); return; }
    if (e.key === 'r' || e.key === 'R') $('#btnRandom').click();
    else if (e.key === 'm' || e.key === 'M') btnSound.click();
    else if (e.key === 'b' || e.key === 'B') btnBug.click();
  });

  // ---------- böcek ol / kız ol ----------
  const btnBug = $('#btnBug'), btnBugText = $('#btnBugText');
  function syncBug() {
    const on = !!look.bug, label = on ? 'Kız ol' : 'Böcek ol';
    btnBug.setAttribute('aria-pressed', String(on));
    if (btnBugText.textContent !== label) { btnBugText.textContent = label; btnBug.title = label + ' (B)'; }
  }
  btnBug.addEventListener('click', () => {
    look.bug = !look.bug;
    save(); draw(); calm();
    sfx('bug'); sparkle(null, 14);
    say(pick(look.bug ? SAYINGS.bugOn : SAYINGS.bugOff), 2600);
    // Fostır böceği görünce avlanacak gibi olur
    if (look.bug && look.pet) setTimeout(() => { meow(); petSay(pick(['Miyav?!', 'Av mı bu?!', 'Mırrr?'])); }, 650);
  });

  // ---------- başlat ----------
  function refit() { fit(); if (!bubble.hidden) placeBubble(); if (!petBubble.hidden) placePetBubble(); }

  buildTabs();
  fit();
  draw();
  openTab(tab, false);
  new ResizeObserver(refit).observe(stage);
  blinkLoop();
  schedulePee(16000 + Math.random() * 12000);
  setTimeout(() => say(pick(SAYINGS.hello), 3200), 700);
})();
