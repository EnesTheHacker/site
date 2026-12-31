/* Sitenin tasarımı: content.json'daki bilgilerden index.html sayfasını üretir.
   Admin paneli (admin/index.html) ve build.js bu dosyayı kullanır.
   index.html'i elle düzenleme; her kayıtta bu dosyadan yeniden üretilir. */
(function (root) {
  'use strict';

  // Logolar: Simple Icons (CC0), simple-icons@13.21.0. "website" genel bir dünya simgesidir.
  var ICONS = {
    "instagram": {"label": "Instagram", "d": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"},
    "tiktok": {"label": "TikTok", "d": "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"},
    "github": {"label": "GitHub", "d": "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"},
    "youtube": {"label": "YouTube", "d": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"},
    "x": {"label": "X (Twitter)", "d": "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"},
    "linkedin": {"label": "LinkedIn", "d": "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"},
    "facebook": {"label": "Facebook", "d": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"},
    "whatsapp": {"label": "WhatsApp", "d": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"},
    "telegram": {"label": "Telegram", "d": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"},
    "threads": {"label": "Threads", "d": "M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"},
    "website": {"label": "Web sitesi", "d": "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95c-.32-1.25-.78-2.45-1.38-3.56 1.84.63 3.37 1.91 4.33 3.56zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56-1.84-.63-3.37-1.9-4.33-3.56zm2.95-8H5.08c.96-1.66 2.49-2.93 4.33-3.56C8.81 5.55 8.35 6.75 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2 0-.68.07-1.35.16-2h4.68c.09.65.16 1.32.16 2 0 .68-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95c-.96 1.65-2.49 2.93-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"}
  };

  var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return ESC[ch]; });
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    return /^(https?:\/\/|mailto:)/i.test(u) ? u : '';
  }
  function arr(a) { return Array.isArray(a) ? a : []; }
  // Metindeki @kullanıcıadı, sosyal medya listesindeki aynı hesabın bağlantısı olur.
  function linkHandles(text, social) {
    var map = Object.create(null);
    social.forEach(function (s) {
      var h = String(s.handle || '').trim().replace(/^@/, '').toLowerCase();
      if (h && !map[h]) map[h] = safeUrl(s.url);
    });
    return esc(text).replace(/(^|[^\w@])@([\w.]*\w)/g, function (m, pre, h) {
      var u = map[h.toLowerCase()];
      return u ? pre + '<a href="' + esc(u) + '">@' + h + '</a>' : m;
    });
  }
  function levelCount(level) {
    var l = String(level || '').trim().toUpperCase();
    if (l.indexOf('ANA') === 0) return 6;
    var i = LEVELS.indexOf(l);
    return i < 0 ? 0 : i + 1;
  }
  function icon(p) { return ICONS[p] ? p : 'website'; }

  // Kış teması, siyah-beyaz: gece gökyüzü, kar tepeleri ve yağan kar. Renkli olan tek şey fotoğraf.
  var NOISE = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>') + '")';
  var DISPLAY = 'Anton,"Bebas Neue",Impact,"Arial Narrow",sans-serif';
  var SERIF = '"Instrument Serif","Iowan Old Style",Georgia,serif';
  // Kutuların ve alt bilginin üstüne konan, damlayan kar tabakası.
  var DRIP = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="28"><path d="M0 6Q15 0 30 5T60 4Q75 1 90 6T120 4Q140 0 160 6T200 4Q220 1 240 6V13C232 13 229 21 221 21S212 11 200 11 188 14 176 14 170 25 161 25 152 12 140 12 124 17 110 17 100 10 88 10 82 23 73 23 66 12 52 12 40 16 28 16 20 9 10 9 4 13 0 13Z"/></svg>') + '")';
  var STARS = [[7,14,1.2],[14,31,.8],[22,9,1],[29,44,.7],[36,19,.9],[44,6,1.3],[52,27,.7],[61,12,1],[68,38,.8],[74,8,.9],[81,24,1.2],[88,45,.7],[93,15,1],[11,57,.8],[57,52,.6],[96,61,.9],[4,73,.7],[84,69,.6]]
    .map(function (v) { return 'radial-gradient(' + v[2] + 'px ' + v[2] + 'px at ' + v[0] + '% ' + v[1] + '%,#fff 98%,transparent)'; }).join(',');

  var CSS = [
    ':root{color-scheme:light dark;--bg:#fff;--ink:#0b0b0b;--soft:#5e5e5e;--line:#e2e2e2;--night:#0b0b0b;--paper:#f4f4f4;--dim:#a3a3a3;--rule:#2a2a2a;--s1:#777b82;--s2:#c3c6cc}',
    '@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#0b0b0b;--ink:#f2f2f2;--soft:#a3a3a3;--line:#272727;--s1:#45484e;--s2:#27292d}}',
    ':root[data-theme=dark]{color-scheme:dark;--bg:#0b0b0b;--ink:#f2f2f2;--soft:#a3a3a3;--line:#272727;--s1:#45484e;--s2:#27292d}',
    ':root[data-theme=light]{color-scheme:light}',
    '*,*::before,*::after{box-sizing:border-box;min-width:0}',
    'html{scroll-padding-top:72px;-webkit-text-size-adjust:100%}',
    'body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Instrument Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:clip}',
    'h1,h2,h3,p,dl,dd,ol{margin:0}',
    'img,svg{max-width:100%}',
    'a{color:inherit;text-underline-offset:3px;text-decoration-thickness:1px}',
    ':focus-visible{outline:2px solid currentColor;outline-offset:3px}',
    '.wrap{max-width:1320px;margin:0 auto;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}',
    '.ic{width:20px;height:20px;flex:none}',
    '.logo{width:34px;height:34px;flex:none;--lg-bg:var(--paper);--lg-fg:var(--night)}',

    /* Açılış: siyah fon, dev isim, önünde portre */
    '.hero{position:relative;isolation:isolate;overflow:clip;background:linear-gradient(180deg,#050505,#101112 48%,#2b2d31);color:var(--paper)}',
    '.hero::after{content:"";position:absolute;inset:0;z-index:0;background-image:' + STARS + ';opacity:.7;pointer-events:none}',
    '.hero::before{content:"";position:absolute;inset:0;z-index:0;background-image:' + NOISE + ';opacity:.08;pointer-events:none}',
    '.topbar{position:relative;z-index:3;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 20px;min-height:68px;padding:8px 0}',
    '.brand{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:inherit;text-decoration:none;font-size:18px;letter-spacing:-.01em}',
    '.brand b{font-weight:700}',
    '.tools{display:flex;align-items:center;gap:14px;margin-left:auto}',
    '.where{display:inline-flex;align-items:center;gap:6px;color:var(--dim);font-size:15px}',
    '.snow-btn{display:grid;place-items:center;width:44px;height:44px;flex:none;padding:0;border:1px solid #3d3d3d;background:transparent;color:var(--paper);cursor:pointer}',
    '.snow-btn[aria-pressed=false]{color:#6f6f6f;border-style:dashed}',
    'html:not(.js) .snow-btn,html:not(.js) .snow{display:none}',
    '.snow{position:fixed;left:0;top:0;width:100%;height:100%;z-index:25;pointer-events:none}',
    '.where .ic{width:17px;height:17px}',
    '@media (max-width:359px){.where{display:none}}',
    '.stage{position:relative;display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;padding-bottom:4px}',
    '.name{position:relative;z-index:1;width:100%;margin-top:clamp(18px,3vw,34px);font:400 min(23vw,220px)/.86 ' + DISPLAY + ';text-transform:uppercase;text-align:center;white-space:nowrap;color:transparent;background:linear-gradient(180deg,#e2e3e6 15%,#8b8e95);-webkit-background-clip:text;background-clip:text}',
    '.name .w+.w{margin-top:.07em}',
    '.caps{position:absolute;left:0;pointer-events:none}',
    '.bl{display:inline-block;width:0;height:0}',
    '.name .w{display:block;width:max-content;margin-inline:auto}',
    '.figure{position:relative;z-index:2;width:min(84%,420px);margin-top:-7vw}',
    '.figure.rect{width:min(70%,360px);margin-top:20px}',
    '.moon{position:absolute;right:3%;top:22%;width:clamp(38px,11%,62px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 62% 38%,#c9cacd 0 9%,transparent 10%),radial-gradient(circle at 38% 66%,#d2d3d6 0 13%,transparent 14%),radial-gradient(circle at 70% 70%,#cfd0d3 0 6%,transparent 7%),radial-gradient(circle at 36% 34%,#fff,#e4e5e8 70%,#cfd1d5);box-shadow:0 0 34px 8px rgba(255,255,255,.14)}',
    '.bust{position:relative;z-index:1;display:block;width:100%;height:auto}',
    '.bust.rect{-webkit-mask-image:linear-gradient(#000 62%,transparent 98%);mask-image:linear-gradient(#000 62%,transparent 98%)}',
    '.lede{position:relative;z-index:4;max-width:38ch;margin-top:-30px;text-align:center;color:#d4d4d4}',
    '.act{position:relative;z-index:4;display:grid;justify-items:center;gap:16px;margin-top:22px}',
    '.cta,.row{display:flex;flex-wrap:wrap;gap:10px}',
    '.cta{justify-content:center}',
    '.btn{--b:var(--ink);--f:var(--bg);display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:0 22px;border:1.5px solid var(--b);background:var(--b);color:var(--f);font-family:inherit;font-size:16px;font-weight:600;line-height:1.1;text-decoration:none;cursor:pointer;transition:background-color .15s,color .15s}',
    '.btn:hover{background:transparent;color:var(--b)}',
    '.btn.ghost{background:transparent;color:var(--b)}',
    '.btn.ghost:hover{background:var(--b);color:var(--f)}',
    '.hero .btn{--b:var(--paper);--f:var(--night)}',
    '.social{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}',
    '.social a{display:grid;place-items:center;width:44px;height:44px;border:1px solid #3d3d3d;color:var(--paper);transition:background-color .15s,color .15s}',
    '.social a:hover{background:var(--paper);color:var(--night)}',
    '.ground{position:relative;z-index:3;height:clamp(64px,9vw,118px);margin-top:14px;pointer-events:none}',
    '.drift{position:absolute;left:0;bottom:-1px;width:100%;height:100%}',
    '.pine{position:absolute;bottom:34%;width:auto;aspect-ratio:100/160}',
    '.p1{left:1%;height:clamp(84px,15vw,220px)}',
    '.p2{left:clamp(38px,8vw,140px);height:clamp(54px,9vw,130px);opacity:.7}',
    '.p3{right:2%;height:clamp(76px,13vw,190px)}',
    '.p4{right:clamp(34px,11vw,180px);height:clamp(44px,7vw,104px);opacity:.7}',
    '@media (min-width:600px){.name{width:max-content;font-size:9.4vw}.name .w{display:inline}.figure{width:min(56%,400px)}}',
    '@media (min-width:900px){' +
      '.stage{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:end;column-gap:clamp(24px,3vw,48px);padding-bottom:0}' +
      '.name{grid-column:1/-1}' +
      '.figure{grid-column:2;grid-row:2;width:auto;margin-bottom:0}' +
      '.bust{width:auto;height:min(62vh,560px)}' +
      '.figure.rect{width:auto}.bust.rect{height:min(54vh,480px)}' +
      '.lede{grid-column:1;grid-row:2;justify-self:start;margin:0 0 clamp(84px,9vw,130px);max-width:30ch;text-align:left;font-size:19px}' +
      '.act{grid-column:3;grid-row:2;justify-self:end;justify-items:end;margin:0 0 clamp(84px,9vw,130px)}' +
      '.ground{margin-top:calc(-1 * clamp(44px,5vw,76px))}' +
      '.cta,.social{justify-content:flex-end}}',

    /* Sekmeler */
    '.tabs{position:sticky;top:0;z-index:20;background:var(--bg);color:var(--ink);border-bottom:1px solid var(--line)}',
    '.tablist{display:flex;gap:clamp(22px,3vw,40px);overflow-x:auto;scrollbar-width:none}',
    '.tablist::-webkit-scrollbar{display:none}',
    '.tab{position:relative;display:flex;align-items:center;justify-content:center;min-height:56px;color:var(--soft);font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap}',
    '.tab:hover,.tab[aria-selected=true]{color:var(--ink)}',
    '.tab[aria-selected=true]::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:var(--ink)}',
    '.tab:focus-visible{outline-offset:-4px}',
    '@media (max-width:599px){.tabs .wrap{padding-left:max(8px,env(safe-area-inset-left,0px));padding-right:max(8px,env(safe-area-inset-right,0px))}' +
      '.tablist{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0}.tab{padding:0 4px;font-size:15px}.tab[aria-selected=true]::after{left:12px;right:12px}}',

    /* Bölümler */
    '.panels{padding-top:clamp(32px,5vw,64px);padding-bottom:clamp(48px,7vw,96px)}',
    '.js .panel:not(.on){display:none}',
    'html:not(.js) .panel+.panel{margin-top:72px}',
    '.panel:focus{outline:none}',
    '.ph{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 16px;margin-bottom:clamp(24px,4vw,40px);font:400 clamp(38px,6vw,52px)/1.05 ' + SERIF + ';letter-spacing:-.01em}',
    '.ph span{font-style:italic;font-size:.5em;color:var(--soft)}',
    '.cols{display:grid;gap:clamp(36px,5vw,64px);align-items:start}',
    '@media (min-width:900px){.cols{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cols.ab{grid-template-columns:minmax(0,7fr) minmax(0,5fr)}}',
    'h3{margin-bottom:10px;font-size:20px;font-weight:600;line-height:1.3}',
    '.about{display:grid;gap:18px;max-width:66ch}',
    '.about .lead{font:400 clamp(25px,2.8vw,31px)/1.28 ' + SERIF + '}',
    '.inv{position:relative;background:var(--ink);color:var(--bg);padding:clamp(36px,4vw,48px) clamp(22px,3.4vw,36px) clamp(22px,3.4vw,36px)}',
    '.inv::before,.foot::before{content:"";position:absolute;left:0;right:0;top:-10px;height:28px;background:#fff;-webkit-mask:' + DRIP + ' repeat-x;mask:' + DRIP + ' repeat-x;pointer-events:none}',
    '.facts h3{margin-bottom:12px;font:400 32px/1.1 ' + SERIF + '}',
    '.facts dl div{display:grid;gap:2px;padding:14px 0;border-top:1px solid rgba(128,128,128,.45)}',
    '.facts dt{font-size:14px;opacity:.75}',
    '.facts dd{font-weight:500}',
    '.more-link{display:inline-flex;align-items:center;min-height:44px;margin-top:8px;font-weight:600}',
    '.tl{list-style:none;padding:0}',
    '.tl li{display:grid;gap:3px;padding:18px 0;border-top:1px solid var(--line)}',
    '.tl li:last-child{border-bottom:1px solid var(--line)}',
    '.when{font-size:15px;color:var(--soft)}',
    '.now .when{color:var(--ink);font-weight:600}',
    '.now .when::before{content:"";display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:currentColor;vertical-align:2px}',
    '.what{font-size:18px;font-weight:600;line-height:1.35}',
    '.org{color:var(--soft)}',
    '.tl p{margin-top:6px}',
    '@media (min-width:600px){.tl li{grid-template-columns:9.5em minmax(0,1fr);column-gap:20px}.tl li>*{grid-column:2}.tl .when{grid-column:1;grid-row:1/span 3;padding-top:2px}}',
    '.langs{display:grid;gap:22px;margin-top:14px}',
    '.lang{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:baseline}',
    '.ln{font-weight:600}',
    '.lv{color:var(--soft);white-space:nowrap}',
    '.meter,.scale{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}',
    '.meter i{height:10px;background:var(--line)}',
    '.meter i.on{background:var(--ink)}',
    '.scale{margin-top:14px;font-size:13px;color:var(--soft);text-align:center}',
    '.list div{padding:16px 0;border-top:1px solid var(--line)}',
    '.list div:last-child{border-bottom:1px solid var(--line)}',
    '.list dt{font-weight:600}',
    '.list dd{margin-top:2px}',
    '.contact .big{margin-bottom:14px;font:400 clamp(32px,4.6vw,48px)/1.08 ' + SERIF + '}',
    '.contact p{max-width:52ch}',
    '.mail{display:block;margin:24px 0 18px;font-size:clamp(20px,3.4vw,28px);font-weight:600;line-height:1.25;overflow-wrap:anywhere;text-decoration:none}',
    '.mail:hover{text-decoration:underline}',
    '.inv .btn{--b:var(--bg);--f:var(--ink)}',
    '.status{min-height:1.5em;margin-top:10px;font-size:15px}',
    '.socs{display:grid}',
    '.soc{display:grid;grid-template-columns:48px minmax(0,1fr) 20px;gap:16px;align-items:center;padding:14px 0;border-top:1px solid var(--line);color:var(--ink);text-decoration:none}',
    '.soc:last-child{border-bottom:1px solid var(--line)}',
    '.ico{display:grid;place-items:center;width:48px;height:48px;background:var(--ink);color:var(--bg);transition:background-color .15s,color .15s}',
    '.soc:hover .ico{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink)}',
    '.soc:hover b{text-decoration:underline}',
    '.st{display:grid}',
    '.st b{font-size:17px;font-weight:600}',
    '.st span,.st small{color:var(--soft);overflow-wrap:anywhere}',
    '.st small{font-size:14px}',
    '.go{color:var(--soft)}',

    /* Alt bilgi */
    '.foot{position:relative;background:var(--night);color:var(--dim);border-top:1px solid var(--rule)}',
    '.foot .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 24px;padding-top:32px;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));font-size:15px}',
    '.fb{display:inline-flex;align-items:center;gap:10px;color:var(--paper);font-weight:600}',
    '.logo.sm{width:28px;height:28px}',
    '.foot a{display:inline-flex;align-items:center;min-height:44px;color:var(--paper);font-weight:600;text-decoration:none}',
    '.foot a:hover{text-decoration:underline}',
    '@media (prefers-reduced-motion:reduce){*{transition:none!important}}'
  ].join('\n');

  var PLAN = '/* VOICE   everyday: a young professional\'s own page on a winter night\n' +
    '   IDEA    a black-and-white snow poster: snow settles on his huge name while it falls around his colour portrait\n' +
    '   PICTURE night sky with moon and pines, the portrait in front of the snow-capped name, drifts that become the page\n' +
    '   COLOUR  black night opening, snow-white pages (dark theme: black pages), greys only; the photo is the only colour\n' +
    '   TYPE    Anton for the name, Instrument Serif for headings with German subtitles in italics, Instrument Sans for text\n' +
    '   LAYOUT  laptop: name across the full width, portrait centred over it, intro left and buttons right, drifts, sticky tabs, two-column panels; phone: name on two lines, portrait, intro, buttons, drifts, tabs, one column */\n';

  // Arayüz simgeleri (çizgi): konum, ok, e-posta, kopyala.
  var UI = {
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 5.5l2.5-2M9.5 20.5l2.5-2 2.5 2M3.1 10.2l3-1.2-.4-3.2M20.9 13.8l-3 1.2.4 3.2M3.1 13.8l3 1.2-.4 3.2M20.9 10.2l-3-1.2.4-3.2"/>',
    pin: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    arrow: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/>'
  };
  var NOW = /günümüz|devam|halen/i;
  // Bölüm başlıklarının Almanca karşılıkları: Almanca öğretmeninin sayfasına küçük bir imza.
  var DE = { hakkimda: 'Über mich', ozgecmis: 'Lebenslauf', yetenekler: 'Fähigkeiten', iletisim: 'Kontakt' };

  function svg(id, cls) { return '<svg class="' + (cls || 'ic') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function langText(l) {
    var lv = String(l.level || '').trim();
    return l.name + (/^[ABC][12]$/i.test(lv) ? ' ' + lv.toUpperCase() : lv ? ' (' + lv.toLocaleLowerCase('tr') + ')' : '');
  }
  function timeline(items, withDesc) {
    return '<ol class="tl">' + items.map(function (e) {
      return '<li' + (NOW.test(e.when || '') ? ' class="now"' : '') + '>' +
        (e.when ? '<span class="when">' + esc(e.when) + '</span>' : '') +
        (e.title ? '<b class="what">' + esc(e.title) + '</b>' : '') +
        (e.org ? '<span class="org">' + esc(e.org) + '</span>' : '') +
        (withDesc && e.desc ? '<p>' + esc(e.desc) + '</p>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  // Sekmeler: bağlantılar #hakkimda gibi adreslere gider; JavaScript yoksa bölümler alt alta görünür.
  // İsim: her satır sahnenin genişliğini doldurur; arka planı kaldırılmış portre ismin alt kısmının önüne biner.
  var SCRIPT = [
    '{',
    '  const d = document, tabs = Array.from(d.querySelectorAll(".tab")), list = d.querySelector(".tablist");',
    '  const ids = tabs.map(t => t.getAttribute("aria-controls")), bar = d.querySelector(".tabs"), main = d.querySelector(".panels");',
    '  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;',
    '  const nm = d.querySelector(".name"), stage = d.querySelector(".stage"), figure = d.querySelector(".figure.cut");',
    '  const one = window.matchMedia("(min-width: 600px)");',
    '  function fit() {',
    '    if (!nm || !stage) return;',
    '    const words = Array.from(nm.querySelectorAll(".w")), parts = one.matches ? [nm] : words;',
    '    nm.style.fontSize = "";',
    '    words.forEach(w => { w.style.fontSize = ""; });',
    '    const room = stage.clientWidth;',
    '    parts.forEach(p => { const w = p.getBoundingClientRect().width; if (w > 0) p.style.fontSize = Math.min(parseFloat(getComputedStyle(p).fontSize) * room / w, 320) + "px"; });',
    '    if (figure && parts.length) figure.style.marginTop = -Math.round(parts[parts.length - 1].getBoundingClientRect().height * (one.matches ? 0.4 : 0.38)) + "px";',
    '  }',
    '  let queued = 0;',
    '  fit();',
    '  if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);',
    '  window.addEventListener("resize", () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; fit(); }); });',
    '  function show(id, o) {',
    '    const k = ids.indexOf(id);',
    '    if (k < 0) return false;',
    '    tabs.forEach((t, i) => { const on = i === k; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; d.getElementById(ids[i]).classList.toggle("on", on); });',
    '    const t = tabs[k];',
    '    if (t.offsetLeft < list.scrollLeft || t.offsetLeft + t.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollTo({ left: t.offsetLeft - 20, behavior: calm ? "auto" : "smooth" });',
    '    if (o.focus) t.focus();',
    '    if (o.scroll) { const y = main.getBoundingClientRect().top + window.scrollY - bar.offsetHeight; if (o.force || window.scrollY > y) window.scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }); }',
    '    if (o.hash) try { history.replaceState(null, "", "#" + id); } catch (e) { /* önizleme */ }',
    '    return true;',
    '  }',
    '  d.addEventListener("click", e => {',
    '    const a = e.target.closest ? e.target.closest("a[href^=\'#\']") : null;',
    '    if (!a || ids.indexOf(a.getAttribute("href").slice(1)) < 0) return;',
    '    e.preventDefault();',
    '    e.stopImmediatePropagation();',
    '    show(a.getAttribute("href").slice(1), { scroll: true, force: !a.classList.contains("tab"), hash: true });',
    '  });',
    '  list.addEventListener("keydown", e => {',
    '    const i = tabs.indexOf(d.activeElement), n = tabs.length;',
    '    const j = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1 }[e.key];',
    '    if (i < 0 || j === undefined) return;',
    '    e.preventDefault();',
    '    show(ids[j % n], { focus: true, hash: true });',
    '  });',
    '  const start = () => { let h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* bozuk adres */ } return h; };',
    '  if (!show(start(), {})) show(ids[0], {});',
    '  window.addEventListener("hashchange", () => show(start(), {}));',
    '  const y = d.getElementById("year");',
    '  if (y) y.textContent = new Date().getFullYear();',
    '  const copy = d.getElementById("copy"), st = d.getElementById("copy-status");',
    '  if (copy) copy.addEventListener("click", async () => {',
    '    try { await navigator.clipboard.writeText(EMAIL); st.textContent = "Adres kopyalandı."; }',
    '    catch (e) { st.textContent = "Kopyalanamadı. Adresi basılı tutup kopyalayabilirsin."; }',
    '  });',
    '}'
  ].join('\n');

  // Kış: ismin üstünde biriken kar ve yağan kar. Fonksiyonun kendisi sayfaya yazılır (winter.toString()).
  function winter() {
    var d = document, nm = d.querySelector('.name'), caps = d.querySelector('.caps'), sky = d.querySelector('.snow');
    var hero = d.querySelector('.hero'), btn = d.querySelector('.snow-btn');
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

    // 1) İsmin üstündeki kar: harflerin üst kenarı bulunur, üzerine yumuşak bir tabaka çizilir.
    function settle() {
      if (!nm || !caps || !caps.getContext) return;
      var box = nm.getBoundingClientRect(), pad = 48, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!box.width) return;
      caps.width = Math.round(box.width * dpr);
      caps.height = Math.round((box.height + pad) * dpr);
      caps.style.width = box.width + 'px';
      caps.style.height = (box.height + pad) + 'px';
      caps.style.top = -pad + 'px';
      var g = caps.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 7;
      Array.prototype.forEach.call(nm.querySelectorAll('.w'), function (w) {
        var r = w.getBoundingClientRect(), probe = w.querySelector('.bl');
        if (!r.width || !probe) return;
        var cs = getComputedStyle(w), size = parseFloat(cs.fontSize), text = w.textContent.trim().toLocaleUpperCase('tr');
        var off = d.createElement('canvas');
        var W = off.width = Math.ceil(r.width), H = off.height = Math.ceil(size * 1.5), base = Math.round(size * 1.2);
        var o = off.getContext('2d', { willReadFrequently: true });
        o.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily;
        o.setTransform(r.width / (o.measureText(text).width || r.width), 0, 0, 1, 0, 0);
        o.fillText(text, 0, base);
        var data = o.getImageData(0, 0, W, H).data, top = [], high = H, x, y;
        for (x = 0; x < W; x++) {
          top[x] = -1;
          for (y = 0; y < H; y++) if (data[(y * W + x) * 4 + 3] > 140) { top[x] = y; if (y < high) high = y; break; }
        }
        var ox = r.left - box.left, oy = probe.getBoundingClientRect().bottom - box.top + pad - base;
        var thick = Math.max(4, Math.min(20, size * 0.066));
        var from = -1;
        for (x = 0; x <= W; x++) {
          var ok = x < W && top[x] >= 0 && top[x] - high < size * 0.16;
          if (ok && from >= 0 && Math.abs(top[x] - top[x - 1]) > 4) { cap(from, x - 1); from = x; }
          else if (ok && from < 0) from = x;
          else if (!ok && from >= 0) { cap(from, x - 1); from = -1; }
        }
        function cap(a, b) {
          var n = b - a;
          if (n < size * 0.035) return;
          var t = thick * (0.85 + rnd() * 0.4) * Math.min(1, 0.45 + n / (size * 0.3));
          var phase = rnd() * 6, up = [], down = [], i = a;
          for (;;) {
            var s = n ? (i - a) / n : 0.5;
            var round = Math.pow(Math.max(0, Math.sin(Math.PI * (0.03 + s * 0.94))), 0.45);
            up.push([ox + i, oy + top[i] - t * round * (0.87 + 0.13 * Math.sin(i * 0.085 + phase))]);
            down.push([ox + i, oy + top[i] + t * 0.18 + t * 0.34 * Math.pow(Math.max(0, Math.sin(i * 0.13 + phase * 2)), 3)]);
            if (i === b) break;
            i = Math.min(b, i + 3);
          }
          blob(up, down, Math.max(2, t * 0.24), '#70757e');
          blob(up, down, 0, '#fff');
        }
        function blob(up, down, dy, color) {
          g.beginPath();
          g.moveTo(up[0][0] - 1.5, up[0][1] + dy + 3);
          up.forEach(function (p) { g.lineTo(p[0], p[1] + dy); });
          g.lineTo(up[up.length - 1][0] + 1.5, up[up.length - 1][1] + dy + 3);
          for (var j = down.length - 1; j >= 0; j--) g.lineTo(down[j][0], down[j][1] + dy);
          g.closePath();
          g.fillStyle = color;
          g.fill();
        }
      });
    }
    var redo = 0;
    function later() { clearTimeout(redo); redo = setTimeout(settle, 60); }
    window.addEventListener('resize', later);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(later);
    later();

    // 2) Yağan kar: siyah zeminde beyaz, beyaz zeminde gri taneler.
    if (!sky || !sky.getContext) return;
    var ctx = sky.getContext('2d'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var flakes = [], W = 0, H = 0, line = 0, dark = false, on = false, stopped = false, raf = 0, last = 0, t = 0;
    var white = dot('255,255,255'), grey = dot('150,157,170');
    function dot(rgb) {
      var c = d.createElement('canvas'); c.width = c.height = 32;
      var g = c.getContext('2d'), f = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      f.addColorStop(0, 'rgba(' + rgb + ',1)'); f.addColorStop(0.55, 'rgba(' + rgb + ',.9)'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = f; g.fillRect(0, 0, 32, 32);
      return c;
    }
    function flake(y) {
      var big = Math.random() < 0.07, r = big ? 5 + Math.random() * 3.5 : 1.2 + Math.random() * Math.random() * 2.8;
      return { x: Math.random() * W, y: y, r: r, v: 22 + r * 12 + Math.random() * 14, a: 8 + Math.random() * 22, f: 0.4 + Math.random() * 0.9, p: Math.random() * 6.3, big: big };
    }
    function crystal(f, color) {
      var k, a, c, s, r = f.r, rot = t * 0.35 + f.p;
      ctx.strokeStyle = color; ctx.lineWidth = 1.1; ctx.beginPath();
      for (k = 0; k < 6; k++) {
        a = rot + k * Math.PI / 3; c = Math.cos(a); s = Math.sin(a);
        ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + c * r, f.y + s * r);
        ctx.moveTo(f.x + c * r * 0.55, f.y + s * r * 0.55); ctx.lineTo(f.x + Math.cos(a + 0.5) * r * 0.9, f.y + Math.sin(a + 0.5) * r * 0.9);
        ctx.moveTo(f.x + c * r * 0.55, f.y + s * r * 0.55); ctx.lineTo(f.x + Math.cos(a - 0.5) * r * 0.9, f.y + Math.sin(a - 0.5) * r * 0.9);
      }
      ctx.stroke();
    }
    function paint(dt) {
      t += dt;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.v * dt;
        f.x += (Math.sin(t * f.f + f.p) * f.a + 9) * dt;
        if (f.y > H + 10) flakes[i] = f = flake(-10);
        if (f.x > W + 10) f.x -= W + 20; else if (f.x < -10) f.x += W + 20;
        var below = f.y > line, onPage = below && !dark;
        if (!on && below) continue;
        // yazıların üstünde taneler soluk, gece gökyüzünde parlak
        ctx.globalAlpha = below ? (dark ? 0.35 : 0.55) : Math.min(1, 0.45 + f.r * 0.18);
        if (f.big) crystal(f, onPage ? '#969daa' : '#fff');
        else ctx.drawImage(onPage ? grey : white, f.x - f.r * 1.4, f.y - f.r * 1.4, f.r * 2.8, f.r * 2.8);
      }
      ctx.globalAlpha = 1;
    }
    function skyline() { line = hero ? hero.getBoundingClientRect().bottom - 40 : 0; }
    function measure() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      sky.width = Math.round(W * dpr); sky.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var bg = getComputedStyle(d.body).backgroundColor.match(/\d+/g);
      dark = !!bg && Number(bg[0]) < 128;
      var want = Math.round(Math.min(230, Math.max(80, W * H / 4000)));
      while (flakes.length < want) flakes.push(flake(Math.random() * H));
      flakes.length = want;
      skyline();
      if (!on && !stopped) paint(0);
    }
    function frame(now) {
      var dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      paint(dt);
      raf = on ? requestAnimationFrame(frame) : 0;
    }
    function set(state) {
      on = state; stopped = !state;
      if (btn) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
      else { if (raf) cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, W, H); }
    }
    try { stopped = localStorage.getItem('kar') === 'kapali'; } catch (e) { /* depolama kapalı */ }
    measure();
    // Hareket azaltma açıksa taneler durur; kar düğmesine basılırsa yağmaya başlar.
    if (stopped) set(false);
    else if (calm) { if (btn) btn.setAttribute('aria-pressed', 'false'); }
    else set(true);
    if (btn) btn.addEventListener('click', function () {
      set(!on);
      try { localStorage.setItem('kar', on ? 'acik' : 'kapali'); } catch (e) { /* depolama kapalı */ }
    });
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', function () { skyline(); if (!on && !stopped) paint(0); }, { passive: true });
  }

  // Gece manzarasının zemini: karlı çamlar ve üç kat kar tepesi. En öndeki tepe sayfanın rengindedir.
  var PINE = '<symbol id="pine" viewBox="0 0 100 160"><path fill="#17181a" d="M45 128h10v32H45zM50 4 74 44H62l22 40H68l28 48H4l28-48H16l22-40H26z"/>' +
    '<path fill="#e6e7ea" d="M50 4 63 26q-7-4-10 2-4-7-8-1-3-5-8-1zM62 44l12 0 5 10q-8-2-10 1-4-7-11-5zM38 44H26l-5 10q8-2 10 1 4-7 11-5zM68 84h16l6 10q-9-1-11 3-5-8-15-6zM32 84H16l-6 10q9-1 11 3 5-8 15-6zM82 108l14 24q-9-4-14 0-3-9-14-9zM18 108 4 132q9-4 14 0 3-9 14-9z"/></symbol>';
  var GROUND = '<div class="ground" aria-hidden="true">' +
    ['p1', 'p2', 'p3', 'p4'].map(function (n) { return '<svg class="pine ' + n + '" viewBox="0 0 100 160"><use href="#pine"/></svg>'; }).join('') +
    '<svg class="drift" viewBox="0 0 1440 120" preserveAspectRatio="none">' +
    '<path style="fill:var(--s1)" d="M0 66C180 28 360 40 520 62S860 94 1040 64 1320 30 1440 50V120H0Z"/>' +
    '<path style="fill:var(--s2)" d="M0 86C150 62 300 58 460 80S760 102 940 82 1240 56 1440 80V120H0Z"/>' +
    '<path style="fill:var(--bg)" d="M0 102C200 82 340 90 540 100S900 82 1100 96 1340 110 1440 94V120H0Z"/></svg></div>';

  var FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%230b0b0b'/%3E%3Cpath fill='%23f4f4f4' d='M10 28H38V38H22V45H52V55H22V62H38V72H10Z'/%3E%3Cpath fill='%23f4f4f4' fill-rule='evenodd' d='M50 72V38L60 28H80L90 38V72H78V55H62V72ZM62 38H78V45H62Z'/%3E%3C/svg%3E";

  var EA_SYMBOL = '<symbol id="ea" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" style="fill:var(--lg-bg,#0b0b0b)"/>' +
    '<path style="fill:var(--lg-fg,#f4f4f4)" d="M10 28H38V38H22V45H52V55H22V62H38V72H10Z"/>' +
    '<path style="fill:var(--lg-fg,#f4f4f4)" fill-rule="evenodd" d="M50 72V38L60 28H80L90 38V72H78V55H62V72ZM62 38H78V45H62Z"/></symbol>';

  // opts.photoSrc: fotoğrafın adresi (admin önizlemesi), opts.base: dosya adreslerinin başına eklenir (önizlemede "../").
  function renderSite(c, opts) {
    c = c || {};
    opts = opts || {};
    var base = String(opts.base || '');
    var name = String(c.name || '').trim() || 'Ad Soyad';
    var words = name.split(/\s+/);
    var first = words[0];
    var rest = words.slice(1).join(' ');
    var brand = name.toLocaleLowerCase('tr').replace(/\s+/g, '');
    var domain = String(c.domain || '').trim();
    var email = String(c.email || '').trim();
    var intro = String(c.intro || '').trim();
    var loc = String(c.location || '').trim();
    var contactText = String(c.contactText || '').trim();
    var credit = String(c.credit || '').trim() || domain;   // alt bilgideki yazı, örneğin "made by arslan"
    var photo = opts.photoSrc || (base + 'foto.jpg?v=' + encodeURIComponent(c.photoVersion || '1'));
    // photoCut: arka planı kaldırılmış portre (foto-kesik.webp). Admin panelinden yeni fotoğraf yüklenince silinir.
    var cut = c.photoCut && typeof c.photoCut === 'object' && c.photoCut.v ? c.photoCut : null;
    var social = arr(c.social).filter(function (s) { return s && safeUrl(s.url); });
    var about = arr(c.about).filter(function (p) { return String(p || '').trim(); });
    var exp = arr(c.experience).filter(function (e) { return e && (e.title || e.org || e.desc); });
    var edu = arr(c.education).filter(function (e) { return e && (e.title || e.org); });
    var langs = arr(c.languages).filter(function (l) { return l && String(l.name || '').trim(); });
    var skills = arr(c.skills).filter(function (s) { return s && (s.label || s.text); });

    var used = {};
    social.forEach(function (s) { used[icon(s.platform)] = 1; });
    var symbols = EA_SYMBOL + PINE +
      Object.keys(used).map(function (k) { return '<symbol id="i-' + k + '" viewBox="0 0 24 24"><path fill="currentColor" d="' + ICONS[k].d + '"/></symbol>'; }).join('') +
      Object.keys(UI).map(function (k) { return '<symbol id="u-' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + UI[k] + '</symbol>'; }).join('');

    // Sekme içerikleri: [adres, sekme adı, içerik]
    var panels = [];

    var factRows = [];
    if (exp[0]) factRows.push([NOW.test(exp[0].when || '') ? 'Şu an' : 'Son deneyim', [exp[0].title, exp[0].org].filter(Boolean).join(', ')]);
    if (edu.length) factRows.push(['Eğitim', edu.slice(0, 2).map(function (e) { return e.title || e.org; }).join(', ')]);
    if (langs.length) factRows.push(['Diller', langs.map(langText).join(', ')]);
    var facts = factRows.length ? '<aside class="inv facts"><h3>Kısaca</h3><dl>' +
      factRows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (exp.length || edu.length ? '<a class="more-link" href="#ozgecmis">Özgeçmişin tamamı →</a>' : '') + '</aside>' : '';
    if (about.length || facts) {
      panels.push(['hakkimda', 'Hakkımda', '<div class="cols ab">' +
        (about.length ? '<div class="about">' + about.map(function (p, i) { return '<p' + (i ? '' : ' class="lead"') + '>' + esc(p) + '</p>'; }).join('') + '</div>' : '') + facts + '</div>']);
    }

    var cv = (exp.length ? '<div><h3>İş deneyimi</h3>' + timeline(exp, true) + '</div>' : '') +
      (edu.length ? '<div><h3>Eğitim</h3>' + timeline(edu, false) + '</div>' : '');
    if (cv) panels.push(['ozgecmis', 'Özgeçmiş', '<div class="cols">' + cv + '</div>']);

    var langHtml = langs.map(function (l) {
      var n = levelCount(l.level), bars = '';
      for (var i = 0; i < 6; i++) bars += i < n ? '<i class="on"></i>' : '<i></i>';
      return '<div class="lang"><span class="ln">' + esc(l.name) + '</span><span class="lv">' + esc(l.level) + '</span>' +
        '<span class="meter" role="img" aria-label="' + esc(l.name + ': ' + l.level) + '">' + bars + '</span></div>';
    }).join('');
    var sk = (langs.length ? '<div><h3>Yabancı diller</h3><div class="langs">' + langHtml + '</div>' +
        '<div class="scale" aria-hidden="true">' + LEVELS.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div></div>' : '') +
      (skills.length ? '<div><h3>Yetenekler ve belgeler</h3><dl class="list">' + skills.map(function (s) {
        return '<div><dt>' + esc(s.label) + '</dt><dd>' + linkHandles(s.text, social) + '</dd></div>';
      }).join('') + '</dl></div>' : '');
    if (sk) panels.push(['yetenekler', 'Yetenekler', '<div class="cols">' + sk + '</div>']);

    var mail = email ? '<a class="mail" href="mailto:' + esc(email) + '">' + esc(email) + '</a>' +
      '<div class="row"><a class="btn" href="mailto:' + esc(email) + '">' + svg('u-mail') + 'E-posta gönder</a>' +
      '<button class="btn ghost" type="button" id="copy">' + svg('u-copy') + 'Adresi kopyala</button></div>' +
      '<p class="status" id="copy-status" aria-live="polite"></p>' : '';
    var cards = social.map(function (s) {
      var k = icon(s.platform);
      return '<a class="soc" href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener"><span class="ico">' + svg('i-' + k) + '</span>' +
        '<span class="st"><b>' + esc(ICONS[k].label) + '</b>' + (s.handle ? '<span>' + esc(s.handle) + '</span>' : '') +
        (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</span>' + svg('u-arrow', 'ic go') + '</a>';
    }).join('');
    panels.push(['iletisim', 'İletişim', '<div class="cols">' +
      '<div class="inv contact"><h3 class="big">' + esc(String(c.contactTitle || '').trim() || 'Bana yaz.') + '</h3>' +
      (contactText ? '<p>' + esc(contactText) + '</p>' : '') + mail + '</div>' +
      (cards ? '<div class="socs">' + cards + '</div>' : '') + '</div>']);

    var has = function (id) { return panels.some(function (p) { return p[0] === id; }); };
    var heroSocial = social.length ? '<div class="social">' + social.map(function (s) {
      var k = icon(s.platform);
      return '<a href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener" aria-label="' + esc(ICONS[k].label + (s.handle ? ': ' + s.handle : '')) + '">' + svg('i-' + k) + '</a>';
    }).join('') + '</div>' : '';
    var alt = esc(name) + ' portre fotoğrafı';
    var figure = '<div class="figure ' + (cut ? 'cut' : 'rect') + '"><span class="moon" aria-hidden="true"></span>';
    var bust = cut
      ? '<img class="bust cut" src="' + esc(base + 'foto-kesik.webp?v=' + encodeURIComponent(cut.v)) + '" width="' + (Math.round(Number(cut.w)) || 720) + '" height="' + (Math.round(Number(cut.h)) || 822) + '" alt="' + alt + '" fetchpriority="high" decoding="async">'
      : '<img class="bust rect" src="' + esc(photo) + '" width="720" height="900" alt="' + alt + '" fetchpriority="high" decoding="async">';

    var tabsHtml = '<nav class="tabs" aria-label="Bölümler"><div class="wrap"><div class="tablist" role="tablist">' + panels.map(function (p, i) {
      return '<a class="tab" role="tab" id="t-' + p[0] + '" href="#' + p[0] + '" aria-controls="' + p[0] + '" aria-selected="' + (i === 0) + '">' + esc(p[1]) + '</a>';
    }).join('') + '</div></div></nav>';
    var panelsHtml = '<main class="wrap panels">' + panels.map(function (p, i) {
      return '<section class="panel' + (i ? '' : ' on') + '" id="' + p[0] + '" role="tabpanel" aria-labelledby="t-' + p[0] + '" tabindex="0">' +
        '<h2 class="ph">' + esc(p[1]) + (DE[p[0]] ? ' <span lang="de">' + esc(DE[p[0]]) + '</span>' : '') + '</h2>' + p[2] + '</section>';
    }).join('\n') + '</main>';

    var script = 'const EMAIL = ' + JSON.stringify(email).replace(/</g, '\\u003c') + ';\n' + SCRIPT + '\n(' + winter.toString() + ')();';

    return '<!DOCTYPE html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + esc(name) + '</title>\n' +
      '<meta name="claude:search" content="Kişisel tanıtım ve özgeçmiş sayfası, kış temalı. Kar yağan gece gökyüzünde dev harflerle yazılmış ismin üstüne kar birikmiş, önünde renkli bir portre duruyor; altında Hakkımda, Özgeçmiş, Yetenekler ve İletişim sekmeleri var. Siyah-beyaz, karlı yılbaşı havasında kişisel web sitesi, CV ve portfolyo sayfası.">\n' +
      '<!-- Bu sayfa render.js ile content.json dosyasından üretilir. Elle düzenleme; admin panelini kullan. -->\n' +
      (intro ? '<meta name="description" content="' + esc(intro) + '">\n' : '') +
      '<meta name="theme-color" content="#0b0b0b">\n' +
      '<meta property="og:type" content="website">\n' +
      '<meta property="og:title" content="' + esc(name) + '">\n' +
      (intro ? '<meta property="og:description" content="' + esc(intro) + '">\n' : '') +
      (domain ? '<meta property="og:url" content="https://' + esc(domain) + '/">\n<meta property="og:image" content="https://' + esc(domain) + '/foto.jpg">\n' : '') +
      '<link rel="icon" href="' + FAVICON + '">\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Instrument+Sans:wght@400..700&family=Instrument+Serif:ital@0;1&display=swap">\n' +
      '<script>document.documentElement.className += " js";</script>\n' +
      '<style>\n' + PLAN + CSS + '\n</style>\n</head>\n<body>\n\n' +
      '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + symbols + '</defs></svg>\n\n' +
      '<header class="hero" id="top"><div class="wrap">' +
      '<div class="topbar"><a class="brand" href="#top" aria-label="' + esc(name) + ', başa dön">' + svg('ea', 'logo') + '<b>' + esc(brand) + '</b></a>' +
      '<span class="tools">' + (loc ? '<span class="where">' + svg('u-pin') + esc(loc) + '</span>' : '') +
      '<button class="snow-btn" type="button" aria-pressed="true" aria-label="Kar yağışını aç veya kapat" title="Kar yağışı">' + svg('u-snow') + '</button></span></div>' +
      '<div class="stage"><h1 class="name"><span class="w">' + esc(first) + '<i class="bl"></i></span>' + (rest ? ' <span class="w">' + esc(rest) + '<i class="bl"></i></span>' : '') + '<canvas class="caps" aria-hidden="true"></canvas></h1>' +
      figure + bust + '</div>' +
      (intro ? '<p class="lede">' + esc(intro) + '</p>' : '') +
      '<div class="act"><div class="cta"><a class="btn" href="#iletisim">Bana yaz</a>' + (has('ozgecmis') ? '<a class="btn ghost" href="#ozgecmis">Özgeçmişim</a>' : '') + '</div>' +
      heroSocial + '</div></div></div>' + GROUND + '</header>\n\n' +
      tabsHtml + '\n\n' + panelsHtml + '\n\n' +
      '<footer class="foot"><div class="wrap">' +
      '<span class="fb">' + svg('ea', 'logo sm') + '<span>© <span id="year">' + new Date().getFullYear() + '</span> ' + esc(name) + '</span></span>' +
      (credit ? '<span>' + esc(credit) + '</span>' : '') +
      '<a href="#top">Başa dön ↑</a></div></footer>\n\n' +
      '<canvas class="snow" aria-hidden="true"></canvas>\n' +
      '<script>\n' + script + '\n</script>\n</body>\n</html>\n';
  }

  var api = { renderSite: renderSite, ICONS: ICONS, LEVELS: LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SiteRender = api;
})(this);
