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

  var CSS = [
    ':root{color-scheme:light dark;--bg:#ffffff;--ink:#17130d;--soft:#6b604e;--line:#ebe3d3;--card:#fbf8f2;--sun:#ffc21a;--on-sun:#17130d;--link:#94530a;--now:#d4371c;--bar:rgba(255,255,255,.9)}',
    '@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#12100c;--ink:#f6f0e4;--soft:#b3a891;--line:#2e2920;--card:#1b1813;--sun:#f2b90f;--link:#ffcd57;--now:#ff7b5e;--bar:rgba(18,16,12,.88)}}',
    ':root[data-theme=dark]{--bg:#12100c;--ink:#f6f0e4;--soft:#b3a891;--line:#2e2920;--card:#1b1813;--sun:#f2b90f;--link:#ffcd57;--now:#ff7b5e;--bar:rgba(18,16,12,.88)}',
    ':root[data-theme=light]{color-scheme:light}',
    ':root[data-theme=dark]{color-scheme:dark}',
    '*{box-sizing:border-box;min-width:0}',
    'html{scroll-padding-top:80px;-webkit-text-size-adjust:100%}',
    '@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}',
    'body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 "Red Hat Text",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:clip}',
    'img{max-width:100%;display:block}',
    'a{color:var(--link);text-underline-offset:.18em}',
    'h1,h2,h3{margin:0;font-family:"Red Hat Display",system-ui,sans-serif;letter-spacing:-.02em;line-height:1.1}',
    'p{margin:0}',
    ':focus-visible{outline:3px solid var(--link);outline-offset:3px}',
    '.hero :focus-visible,.sunbox :focus-visible{outline-color:var(--on-sun)}',
    '.wrap{max-width:1120px;margin:0 auto;padding-left:max(20px,env(safe-area-inset-left,0px));padding-right:max(20px,env(safe-area-inset-right,0px))}',
    '.ic{width:20px;height:20px;flex:none}',
    '.hero{background:var(--sun);color:var(--on-sun);border-radius:0 0 28px 28px}',
    '.topbar{display:flex;align-items:center;min-height:64px}',
    '.brand{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:inherit;text-decoration:none;font:800 19px/1 "Red Hat Display",system-ui,sans-serif;letter-spacing:-.01em}',
    '.logo{width:36px;height:36px;flex:none}',
    '.head{display:grid;grid-template-columns:128px minmax(0,1fr);grid-template-areas:"pic id" "more more";gap:18px;align-items:end;padding:6px 0 28px}',
    '.portrait{grid-area:pic;margin:0;border-radius:20px;overflow:hidden;background:#e6e4df;aspect-ratio:4/5}',
    '.portrait img{width:100%;height:100%;object-fit:cover}',
    '.id{grid-area:id;padding-bottom:2px}',
    'h1{font-size:clamp(36px,9.5vw,40px);font-weight:800;line-height:1}',
    'h1 span{display:block}',
    '.loc{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:15px;font-weight:600}',
    '.loc .ic{width:18px;height:18px}',
    '.more{grid-area:more;display:grid;gap:16px;justify-items:start}',
    '.lede{font-size:17px;line-height:1.55;max-width:58ch}',
    '.cta,.row{display:flex;flex-wrap:wrap;gap:10px}',
    '.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 20px;border:0;border-radius:999px;background:var(--on-sun);color:var(--sun);font:700 16px/1 "Red Hat Display",system-ui,sans-serif;text-decoration:none;cursor:pointer}',
    '.btn:hover{background:#30281c}',
    '.btn.ghost{background:transparent;color:var(--on-sun);box-shadow:inset 0 0 0 2px var(--on-sun)}',
    '.btn.ghost:hover{background:rgba(23,19,13,.08)}',
    '.social{display:flex;flex-wrap:wrap;gap:10px}',
    '.social a{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--on-sun);color:var(--sun)}',
    '.social a:hover{background:#30281c}',
    '.tabs{position:sticky;top:0;z-index:20;background:var(--bar);border-bottom:1px solid var(--line);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px)}',
    '.tablist{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 0}',
    '.tablist::-webkit-scrollbar{display:none}',
    '.tab{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;color:var(--soft);font:700 15px/1 "Red Hat Display",system-ui,sans-serif;text-decoration:none;transition:background-color .2s,color .2s}',
    '.tab:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 7%,transparent)}',
    '.tab[aria-selected=true]{background:var(--sun);color:var(--on-sun)}',
    '.panels{padding-top:24px;padding-bottom:64px}',
    '.panel{display:grid;gap:20px;margin-top:48px;outline:none}',
    '.panel:first-child,.js .panel{margin-top:0}',
    '.js .panel:not(.on){display:none}',
    '.ph{font-size:clamp(26px,5vw,34px)}',
    '.js .ph{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '@keyframes rise{from{opacity:0;transform:translateY(8px)}}',
    '@media (prefers-reduced-motion:no-preference){.js .panel.on{animation:rise .28s ease-out}}',
    '.cols{display:grid;gap:20px}',
    '.box{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:clamp(20px,3vw,28px)}',
    '.box h3{font-size:20px;margin-bottom:16px}',
    '.about{display:grid;gap:14px;font-size:17px;line-height:1.7}',
    '.facts dl{display:grid;gap:14px;margin:0}',
    '.facts dt{font-size:14px;font-weight:600;color:var(--soft)}',
    '.facts dd{margin:2px 0 0;font-weight:600}',
    '.go-cv{display:inline-flex;align-items:center;min-height:44px;margin-top:10px;font-weight:700;text-decoration:none}',
    '.go-cv:hover{text-decoration:underline}',
    '.tl{list-style:none;margin:0;padding:0}',
    '.tl li{position:relative;padding:0 0 24px 28px}',
    '.tl li:last-child{padding-bottom:0}',
    '.tl li::before{content:"";position:absolute;left:6px;top:20px;bottom:0;width:2px;background:var(--line)}',
    '.tl li:last-child::before{display:none}',
    '.tl li::after{content:"";position:absolute;left:0;top:5px;width:14px;height:14px;border-radius:50%;background:var(--sun);box-shadow:0 0 0 4px var(--card)}',
    '.tl li.now::after{background:var(--now)}',
    '.when{display:block;font-size:14px;font-weight:700;color:var(--link)}',
    '.what{display:block;margin-top:2px;font:700 18px/1.3 "Red Hat Display",system-ui,sans-serif}',
    '.org{display:block;margin-top:2px;font-size:15px;color:var(--soft)}',
    '.tl p{margin-top:8px}',
    '.langs{display:grid;gap:18px}',
    '.lang{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:baseline}',
    '.ln,.lv{font-weight:700}',
    '.lv{color:var(--link);white-space:nowrap}',
    '.meter,.scale{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}',
    '.meter i{height:10px;border-radius:5px;background:var(--line)}',
    '.meter i.on{background:var(--sun)}',
    '.scale{margin-top:12px;font-size:13px;color:var(--soft);text-align:center}',
    '.list{margin:0}',
    '.list div{padding:14px 0;border-top:1px solid var(--line)}',
    '.list div:first-child{padding-top:0;border-top:0}',
    '.list div:last-child{padding-bottom:0}',
    '.list dt{font-weight:700}',
    '.list dd{margin:4px 0 0}',
    '.sunbox{background:var(--sun);border-color:transparent;color:var(--on-sun)}',
    '.sunbox .mail{color:var(--on-sun)}',
    '.big{font-size:clamp(26px,4.5vw,34px);line-height:1.1;margin-bottom:12px}',
    '.box .big{font-size:clamp(26px,4.5vw,34px)}',
    '.sunbox p{max-width:52ch}',
    '.mail{display:block;margin:20px 0 16px;font:800 clamp(19px,4.6vw,26px)/1.2 "Red Hat Display",system-ui,sans-serif;overflow-wrap:anywhere;text-decoration:none}',
    '.mail:hover{text-decoration:underline}',
    '.status{min-height:1.5em;margin-top:10px;font-size:15px;font-weight:600}',
    '.socs{display:grid;gap:12px;align-content:start}',
    '.soc{display:grid;grid-template-columns:48px minmax(0,1fr) 20px;gap:14px;align-items:center;padding:14px 16px;border:1px solid var(--line);border-radius:18px;background:var(--card);color:var(--ink);text-decoration:none;transition:border-color .2s}',
    '.soc:hover{border-color:var(--ink)}',
    '.ico{display:grid;place-items:center;width:48px;height:48px;border-radius:14px;background:var(--ink);color:var(--bg)}',
    '.ico .ic{width:22px;height:22px}',
    '.st{display:grid}',
    '.st b{font:700 17px/1.25 "Red Hat Display",system-ui,sans-serif}',
    '.st span{font-size:15px;color:var(--soft);overflow-wrap:anywhere}',
    '.st small{font-size:14px;color:var(--soft)}',
    '.go{color:var(--soft)}',
    '.foot{border-top:1px solid var(--line)}',
    '.foot .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 24px;padding-top:18px;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px));font-size:15px;color:var(--soft)}',
    '.fb{display:inline-flex;align-items:center;gap:10px;color:var(--ink);font-weight:600}',
    '.logo.sm{width:28px;height:28px}',
    '.foot a{display:inline-flex;align-items:center;min-height:44px;color:var(--ink);font-weight:600}',
    '@media (max-width:719px){.tabs .wrap{padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px))}.tablist{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}.tab{justify-content:center;padding:0 4px;font-size:14px}}',
    '@media (min-width:720px){.hero{border-radius:0 0 36px 36px}.head{grid-template-columns:220px minmax(0,1fr);grid-template-areas:"pic id" "pic more";align-items:start;column-gap:36px;row-gap:16px;padding:10px 0 44px}.id{align-self:end}.more{align-self:start}h1{font-size:clamp(44px,6vw,64px)}h1 span{display:inline}.cols{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start;gap:24px}.cols.even{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media (min-width:1024px){.head{grid-template-columns:272px minmax(0,1fr)}}'
  ].join('\n');

  var PLAN = '/* VOICE   everyday: a young professional\'s own page, friendly and tidy\n' +
    '   IDEA    a polished app profile screen: brand-yellow header with portrait and name, tabs attached under it\n' +
    '   PICTURE the portrait on the yellow header beside the name\n' +
    '   COLOUR  white ground (night: warm charcoal), warm ink, EA yellow for the header and contact fields, dark amber links, tomato for "now"\n' +
    '   TYPE    Red Hat Display 800 for the name and headings, Red Hat Text for text\n' +
    '   LAYOUT  laptop: portrait left, name, intro and buttons right, sticky tabs, two-column panels; phone: portrait beside the name, then intro, buttons, tabs, one column */\n';

  // Arayüz simgeleri (çizgi): konum, ok, e-posta, kopyala.
  var UI = {
    pin: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    arrow: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/>'
  };
  var NOW = /günümüz|devam|halen/i;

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
  var SCRIPT = [
    '{',
    '  const d = document, tabs = Array.from(d.querySelectorAll(".tab")), list = d.querySelector(".tablist");',
    '  const ids = tabs.map(t => t.getAttribute("aria-controls")), bar = d.querySelector(".tabs"), main = d.querySelector(".panels");',
    '  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;',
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

  var FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%231b130c'/%3E%3Cpath fill='%23ffc21a' d='M10 28H38V38H22V45H52V55H22V62H38V72H10Z'/%3E%3Cpath fill='%23ffc21a' fill-rule='evenodd' d='M50 72V38L60 28H80L90 38V72H78V55H62V72ZM62 38H78V45H62Z'/%3E%3C/svg%3E";

  var EA_SYMBOL = '<symbol id="ea" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" style="fill:var(--lg-bg,#1b130c)"/>' +
    '<path style="fill:var(--lg-fg,#ffc21a)" d="M10 28H38V38H22V45H52V55H22V62H38V72H10Z"/>' +
    '<path style="fill:var(--lg-fg,#ffc21a)" fill-rule="evenodd" d="M50 72V38L60 28H80L90 38V72H78V55H62V72ZM62 38H78V45H62Z"/></symbol>';

  function renderSite(c, opts) {
    c = c || {};
    opts = opts || {};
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
    var photo = opts.photoSrc || ('foto.jpg?v=' + encodeURIComponent(c.photoVersion || '1'));
    var social = arr(c.social).filter(function (s) { return s && safeUrl(s.url); });
    var about = arr(c.about).filter(function (p) { return String(p || '').trim(); });
    var exp = arr(c.experience).filter(function (e) { return e && (e.title || e.org || e.desc); });
    var edu = arr(c.education).filter(function (e) { return e && (e.title || e.org); });
    var langs = arr(c.languages).filter(function (l) { return l && String(l.name || '').trim(); });
    var skills = arr(c.skills).filter(function (s) { return s && (s.label || s.text); });

    var used = {};
    social.forEach(function (s) { used[icon(s.platform)] = 1; });
    var symbols = EA_SYMBOL +
      Object.keys(used).map(function (k) { return '<symbol id="i-' + k + '" viewBox="0 0 24 24"><path fill="currentColor" d="' + ICONS[k].d + '"/></symbol>'; }).join('') +
      Object.keys(UI).map(function (k) { return '<symbol id="u-' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + UI[k] + '</symbol>'; }).join('');

    // Sekme içerikleri: [adres, sekme adı, içerik]
    var panels = [];

    var factRows = [];
    if (exp[0]) factRows.push([NOW.test(exp[0].when || '') ? 'Şu an' : 'Son deneyim', [exp[0].title, exp[0].org].filter(Boolean).join(', ')]);
    if (edu.length) factRows.push(['Eğitim', edu.slice(0, 2).map(function (e) { return e.title || e.org; }).join(', ')]);
    if (langs.length) factRows.push(['Diller', langs.map(langText).join(', ')]);
    var facts = factRows.length ? '<aside class="box facts"><h3>Kısaca</h3><dl>' +
      factRows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (exp.length || edu.length ? '<a class="go-cv" href="#ozgecmis">Özgeçmişin tamamı →</a>' : '') + '</aside>' : '';
    if (about.length || facts) {
      panels.push(['hakkimda', 'Hakkımda', '<div class="cols">' +
        (about.length ? '<div class="box about">' + about.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' : '') + facts + '</div>']);
    }

    var cv = (exp.length ? '<div class="box"><h3>İş deneyimi</h3>' + timeline(exp, true) + '</div>' : '') +
      (edu.length ? '<div class="box"><h3>Eğitim</h3>' + timeline(edu, false) + '</div>' : '');
    if (cv) panels.push(['ozgecmis', 'Özgeçmiş', '<div class="cols">' + cv + '</div>']);

    var langHtml = langs.map(function (l) {
      var n = levelCount(l.level), bars = '';
      for (var i = 0; i < 6; i++) bars += i < n ? '<i class="on"></i>' : '<i></i>';
      return '<div class="lang"><span class="ln">' + esc(l.name) + '</span><span class="lv">' + esc(l.level) + '</span>' +
        '<span class="meter" role="img" aria-label="' + esc(l.name + ': ' + l.level) + '">' + bars + '</span></div>';
    }).join('');
    var sk = (langs.length ? '<div class="box"><h3>Yabancı diller</h3><div class="langs">' + langHtml + '</div>' +
        '<div class="scale" aria-hidden="true">' + LEVELS.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div></div>' : '') +
      (skills.length ? '<div class="box"><h3>Yetenekler ve belgeler</h3><dl class="list">' + skills.map(function (s) {
        return '<div><dt>' + esc(s.label) + '</dt><dd>' + linkHandles(s.text, social) + '</dd></div>';
      }).join('') + '</dl></div>' : '');
    if (sk) panels.push(['yetenekler', 'Yetenekler', '<div class="cols even">' + sk + '</div>']);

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
      '<div class="box sunbox"><h3 class="big">' + esc(String(c.contactTitle || '').trim() || 'Bana yaz.') + '</h3>' +
      (contactText ? '<p>' + esc(contactText) + '</p>' : '') + mail + '</div>' +
      (cards ? '<div class="socs">' + cards + '</div>' : '') + '</div>']);

    var has = function (id) { return panels.some(function (p) { return p[0] === id; }); };
    var heroSocial = social.length ? '<div class="social">' + social.map(function (s) {
      var k = icon(s.platform);
      return '<a href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener" aria-label="' + esc(ICONS[k].label + (s.handle ? ': ' + s.handle : '')) + '">' + svg('i-' + k) + '</a>';
    }).join('') + '</div>' : '';

    var tabsHtml = '<nav class="tabs" aria-label="Bölümler"><div class="wrap"><div class="tablist" role="tablist">' + panels.map(function (p, i) {
      return '<a class="tab" role="tab" id="t-' + p[0] + '" href="#' + p[0] + '" aria-controls="' + p[0] + '" aria-selected="' + (i === 0) + '">' + esc(p[1]) + '</a>';
    }).join('') + '</div></div></nav>';
    var panelsHtml = '<main class="wrap panels">' + panels.map(function (p, i) {
      return '<section class="panel' + (i ? '' : ' on') + '" id="' + p[0] + '" role="tabpanel" aria-labelledby="t-' + p[0] + '" tabindex="0">' +
        '<h2 class="ph">' + esc(p[1]) + '</h2>' + p[2] + '</section>';
    }).join('\n') + '</main>';

    var script = 'const EMAIL = ' + JSON.stringify(email).replace(/</g, '\\u003c') + ';\n' + SCRIPT;

    return '<!DOCTYPE html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + esc(name) + '</title>\n' +
      '<meta name="claude:search" content="Kişisel tanıtım ve özgeçmiş sayfası. Sarı başlıkta portre, isim ve kısa tanıtım; altında Hakkımda, Özgeçmiş, Yetenekler ve İletişim sekmeleri var. Deneyim ve eğitim zaman çizelgesi, dil seviyesi çubukları, e-posta ve sosyal medya kartları içerir. Kartvizit, CV veya portfolyo sitesi gibi.">\n' +
      '<!-- Bu sayfa render.js ile content.json dosyasından üretilir. Elle düzenleme; admin panelini kullan. -->\n' +
      (intro ? '<meta name="description" content="' + esc(intro) + '">\n' : '') +
      '<meta name="theme-color" content="#ffc21a">\n' +
      '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#f2b90f">\n' +
      '<meta property="og:type" content="website">\n' +
      '<meta property="og:title" content="' + esc(name) + '">\n' +
      (intro ? '<meta property="og:description" content="' + esc(intro) + '">\n' : '') +
      (domain ? '<meta property="og:image" content="https://' + esc(domain) + '/foto.jpg">\n' : '') +
      '<link rel="icon" href="' + FAVICON + '">\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@500;700;800&family=Red+Hat+Text:wght@400;500;600;700&display=swap">\n' +
      '<script>document.documentElement.className += " js";</script>\n' +
      '<style>\n' + PLAN + CSS + '\n</style>\n</head>\n<body>\n\n' +
      '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + symbols + '</defs></svg>\n\n' +
      '<header class="hero" id="top"><div class="wrap">' +
      '<div class="topbar"><a class="brand" href="#top" aria-label="' + esc(name) + ', başa dön">' + svg('ea', 'logo') + '<b>' + esc(brand) + '</b></a></div>' +
      '<div class="head">' +
      '<figure class="portrait"><img src="' + esc(photo) + '" width="720" height="900" alt="' + esc(name) + ' portre fotoğrafı" decoding="async"></figure>' +
      '<div class="id"><h1><span>' + esc(first) + '</span>' + (rest ? ' <span>' + esc(rest) + '</span>' : '') + '</h1>' +
      (loc ? '<p class="loc">' + svg('u-pin') + esc(loc) + '</p>' : '') + '</div>' +
      '<div class="more">' + (intro ? '<p class="lede">' + esc(intro) + '</p>' : '') +
      '<div class="cta"><a class="btn" href="#iletisim">Bana yaz</a>' + (has('ozgecmis') ? '<a class="btn ghost" href="#ozgecmis">Özgeçmişim</a>' : '') + '</div>' +
      heroSocial + '</div></div></div></header>\n\n' +
      tabsHtml + '\n\n' + panelsHtml + '\n\n' +
      '<footer class="foot"><div class="wrap">' +
      '<span class="fb">' + svg('ea', 'logo sm') + '<span>© <span id="year">' + new Date().getFullYear() + '</span> ' + esc(name) + '</span></span>' +
      (domain ? '<span>' + esc(domain) + '</span>' : '') +
      '<a href="#top">Başa dön ↑</a></div></footer>\n\n' +
      '<script>\n' + script + '\n</script>\n</body>\n</html>\n';
  }

  var api = { renderSite: renderSite, ICONS: ICONS, LEVELS: LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SiteRender = api;
})(this);
