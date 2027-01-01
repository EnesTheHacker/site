/* Sitenin tasarımı: content.json'daki bilgilerden index.html sayfasını üretir.
   Admin paneli (admin/index.html) ve build.js bu dosyayı kullanır.
   index.html'i elle düzenleme; her kayıtta bu dosyadan yeniden üretilir.

   Tasarım Apple'ın diliyle kuruldu; her bölüm içeriğine uyan bir Apple biçimini kullanır:
   - Açılış: iPhone kişi posteri. Dev isim başın arkasında durur, zemin katmanlı mavi bir duvar kâğıdıdır.
   - Hakkımda: "merhaba" karşılama yazısı, content.json'daki dillerin her birinde.
   - Özgeçmiş: Ayarlar uygulamasındaki gibi renkli simgeli satırlar.
   - Yetenekler: siyah zeminde kutucuklar. Diller halka grafik, belgeler Cüzdan kartı olur.
   - İletişim: aynı duvar kâğıdı üstünde cam liste.
   Açık ve siyah tema vardır: renkler CSS değişkenlerindedir, siyah temanınkiler NIGHT içindedir.
   Yazı tipi Apple cihazlarında sistemin kendi yazı tipi (SF Pro), diğerlerinde Inter'dir. */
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

  // Uygulama simgelerinin zemini: markaların kendi renkleri.
  var BRAND = {
    instagram: 'radial-gradient(circle at 28% 108%,#fdf497 0 6%,#fd5949 44%,#d6249f 62%,#285aeb 96%)',
    tiktok: '#000', github: '#1f2328', youtube: '#f03', x: '#000', linkedin: '#0a66c2', facebook: '#0866ff',
    whatsapp: '#1faa53', telegram: '#229ed9', threads: '#000', website: 'linear-gradient(#45b6ff,#0a74f0)'
  };

  var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var NOW = /günümüz|devam|halen/i;
  // Bölüm başlıklarının Almanca karşılıkları: Almanca öğretmeninin sayfasına küçük bir imza.
  var DE = { hakkimda: 'Über mich', ozgecmis: 'Lebenslauf', yetenekler: 'Fähigkeiten', iletisim: 'Kontakt' };
  // Dil adı → [kısa kod, karşılama sözü]. Listede olmayan bir dil eklenirse yalnızca halkası görünür.
  var LANG = {
    'türkçe': ['TR', 'merhaba'], 'almanca': ['DE', 'hallo'], 'ingilizce': ['EN', 'hello'], 'fransızca': ['FR', 'bonjour'],
    'ispanyolca': ['ES', 'hola'], 'italyanca': ['IT', 'ciao'], 'felemenkçe': ['NL', 'hallo'], 'hollandaca': ['NL', 'hallo']
  };
  // Dillerin rengi, listedeki sıraya göre. Siyah zeminde renk körlüğünde de ayrışacak şekilde seçildi.
  var TINT = ['#f5386b', '#d28f00', '#2a8cff', '#1fa35c', '#9a86ff'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return ESC[ch]; });
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    return /^(https?:\/\/|mailto:)/i.test(u) ? u : '';
  }
  function arr(a) { return Array.isArray(a) ? a : []; }
  function str(s) { return String(s == null ? '' : s).trim(); }
  // Metindeki @kullanıcıadı, sosyal medya listesindeki aynı hesabın bağlantısı olur.
  function linkHandles(text, social) {
    var map = Object.create(null);
    social.forEach(function (s) {
      var h = str(s.handle).replace(/^@/, '').toLowerCase();
      if (h && !map[h]) map[h] = safeUrl(s.url);
    });
    return esc(text).replace(/(^|[^\w@])@([\w.]*\w)/g, function (m, pre, h) {
      var u = map[h.toLowerCase()];
      return u ? pre + '<a href="' + esc(u) + '" target="_blank" rel="noopener">@' + h + '</a>' : m;
    });
  }
  function levelCount(level) {
    var l = str(level).toUpperCase();
    if (l.indexOf('ANA') === 0) return 6;
    return LEVELS.indexOf(l) + 1;
  }
  function icon(p) { return ICONS[p] ? p : 'website'; }
  function langInfo(l) {
    var name = str(l.name), hit = LANG[name.toLocaleLowerCase('tr')];
    return { code: hit ? hit[0] : name.slice(0, 2).toLocaleUpperCase('tr'), hi: hit ? hit[1] : '' };
  }

  // Dev ismin genişliği (em): harflerin ortalama genişlikleri, sıkı harf aralığı düşülmüş. Yazı boyu bundan hesaplanır.
  var EM = [[' .\'ıijlIİ', .25], ['frt-', .38], ['aceéksvxyzâçşJL', .56], ['EFPTZ', .63], ['ABCÇDGĞHIKNOÖQRSŞUÜVXY', .72], ['mw', .87], ['MW', .95]];
  function wide(s) {
    return s.split('').reduce(function (sum, ch) {
      var hit = EM.filter(function (g) { return g[0].indexOf(ch) >= 0; })[0];
      return sum + (hit ? hit[1] : .61) - .052;
    }, 0);
  }
  // İsmi telefonda iki satıra böler: satırların en uzunu en kısa olacak yerden.
  function twoLines(name) {
    var w = name.split(/\s+/), best = [name, ''], size = Infinity, i, a, b, m;
    for (i = 1; i < w.length; i++) {
      a = w.slice(0, i).join(' '); b = w.slice(i).join(' '); m = Math.max(wide(a), wide(b));
      if (m < size) { size = m; best = [a, b]; }
    }
    return best;
  }

  // Çizgi simgeler (24×24). Özgeçmiş satırları ve kutucuklar konusuna göre bunlardan birini alır.
  var UI = {
    arrow: '<path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 5.7 8-5.7"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="3"/><path d="M15 9V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3h2"/>',
    shield: '<path d="m12 3 7.5 2.7v5.5c0 4.7-3.1 8.2-7.5 9.8-4.4-1.6-7.5-5.1-7.5-9.8V5.7z"/><path d="m8.7 12 2.4 2.4 4.4-4.8"/>',
    book: '<path d="M12 6.6C10.2 5.1 7.6 4.5 4 4.6v12.9c3.6-.1 6.2.5 8 2 1.8-1.5 4.4-2.1 8-2V4.6c-3.6-.1-6.2.5-8 2zM12 6.6v12.9"/>',
    suitcase: '<rect x="3.5" y="8" width="17" height="11.5" rx="2.8"/><path d="M9 8V6.3c0-1 .8-1.8 1.8-1.8h2.4c1 0 1.8.8 1.8 1.8V8M8 8v11.5M16 8v11.5"/>',
    bell: '<path d="M3.5 18.5h17M5 15.5a7 7 0 0 1 14 0zM12 8.5V6M10 6h4"/>',
    briefcase: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.8"/><path d="M9 7.5V6.3c0-1 .8-1.8 1.8-1.8h2.4c1 0 1.8.8 1.8 1.8v1.2M3.5 12.5c5.4 2 11.6 2 17 0"/>',
    box: '<path d="m12 3.2 7.8 4.3v9L12 20.8l-7.8-4.3v-9zM4.2 7.5 12 11.9l7.8-4.4M12 11.9v8.9M8 5.4l7.9 4.4"/>',
    board: '<rect x="3.5" y="4.5" width="17" height="11" rx="2.4"/><path d="M12 15.5v2M8.5 20.5l3.5-3 3.5 3M7.5 11.5l3-3 2.3 2.2 3.7-3.6"/>',
    cap: '<path d="M2.5 9.6 12 5l9.5 4.6L12 14.2zM6.5 11.7v4.1c0 1.3 2.5 2.7 5.5 2.7s5.5-1.4 5.5-2.7v-4.1M21.5 9.6v5"/>',
    code: '<path d="m8.3 8-4.3 4 4.3 4M15.7 8l4.3 4-4.3 4M13.4 5.5l-2.8 13"/>',
    seal: '<path d="m12 3 2.2 1.6 2.7-.1.8 2.6 2.2 1.6-.9 2.6.9 2.6-2.2 1.6-.8 2.6-2.7-.1L12 19.6 9.8 18l-2.7.1-.8-2.6-2.2-1.6.9-2.6-.9-2.6 2.2-1.6.8-2.6 2.7.1z"/><path d="m9 11.4 2.2 2.2 3.9-4.2"/>',
    wheel: '<circle cx="12" cy="12" r="8.7"/><circle cx="12" cy="12" r="2.1"/><path d="M3.6 10.3c2.6-.9 5.4-1.3 8.4-1.3s5.8.4 8.4 1.3M12 14.1v6.5M9.9 12.5l-5.6 2.9M14.1 12.5l5.6 2.9"/>',
    moon: '<path fill="currentColor" d="M20.2 13.8A8.4 8.4 0 1 1 10.2 3.8a7.1 7.1 0 0 0 10 10z"/>',
    sun: '<circle cx="12" cy="12" r="4.1" fill="currentColor"/><path d="M12 2.7v2M12 19.3v2M2.7 12h2M19.3 12h2M5.4 5.4l1.4 1.4M17.2 17.2l1.4 1.4M18.6 5.4l-1.4 1.4M6.8 17.2l-1.4 1.4"/>',
    spark: '<path d="M12 3.5c.7 4.7 3.6 7.6 8.5 8.5-4.9.9-7.8 3.8-8.5 8.5-.7-4.7-3.6-7.6-8.5-8.5 4.9-.9 7.8-3.8 8.5-8.5z"/>'
  };
  // Metindeki kelimelere göre [simge, renk].
  var JOBS = [
    [/güvenlik|koruma/i, 'shield', '#0a7aff'], [/eğitmen|öğretmen|almanca|kurs/i, 'book', '#f08c00'],
    [/turizm|otel|seyahat/i, 'suitcase', '#0a9c8c'], [/danışma|resepsiyon|müşteri/i, 'bell', '#5b5bd6'],
    [/yazılım|geliştirici|veri/i, 'code', '#1d1d1f'], [/./, 'briefcase', '#6e6e73']
  ];
  var EDU = [
    [/ticaret|lojistik|işletme|ekonomi/i, 'box', '#0a9c8c'], [/pedagoj|formasyon|öğretmen/i, 'board', '#5b5bd6'],
    [/dil|edebiyat|tercüman/i, 'book', '#f08c00'], [/./, 'cap', '#0a7aff']
  ];
  function pick(list, text) {
    for (var i = 0; i < list.length; i++) if (list[i][0].test(text)) return list[i];
    return list[list.length - 1];
  }

  function svg(id, cls) { return '<svg class="' + (cls || 'ic') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function app(platform) {
    var k = icon(platform);
    return '<span class="app" style="background:' + BRAND[k] + '">' + svg('i-' + k) + '</span>';
  }

  // Duvar kâğıdı: üst kenarı ışık alan saydam dalgalar. Renkler CSS değişkenlerinden gelir, gece sürümü kendiliğinden oluşur.
  function stops(list) {
    return list.map(function (s) { return '<stop offset="' + s[0] + '" style="stop-color:var(--' + s[1] + ')' + (s[2] == null ? '' : ';stop-opacity:' + s[2]) + '"/>'; }).join('');
  }
  var WAVES = ['M0 250C190 210 330 330 560 330S940 130 1160 130 1370 190 1440 250', 'M0 470C220 520 420 470 640 380S1100 250 1440 380',
    'M0 430C160 400 330 470 540 560S1020 640 1440 500', 'M0 690C260 590 520 700 760 690S1240 560 1440 640'];
  var WALL = '<linearGradient id="g1" x2=".25" y2="1">' + stops([[0, 'wb', .95], [.55, 'wa', .55], [1, 'wa', 0]]) + '</linearGradient>' +
    '<linearGradient id="g2" x1="1" x2=".7" y2="1">' + stops([[0, 'wc', .95], [.5, 'wb', .6], [1, 'wb', 0]]) + '</linearGradient>' +
    '<linearGradient id="g3" x2=".2" y2="1">' + stops([[0, 'wc', .9], [.7, 'wd', .55], [1, 'wd', .1]]) + '</linearGradient>' +
    '<linearGradient id="g4" x2="0" y2="1">' + stops([[0, 'we', 0], [1, 'we']]) + '</linearGradient>' +
    '<linearGradient id="g5">' + stops([[0, 'wh', 0], [.35, 'wh', .75], [.7, 'wh', .2], [1, 'wh', .6]]) + '</linearGradient>' +
    '<linearGradient id="g6" x2="0" y2="1">' + stops([[0, 'wf'], [.5, 'we'], [1, 'we']]) + '</linearGradient>' +
    '<symbol id="wall" viewBox="0 0 1440 900" preserveAspectRatio="none">' +
    WAVES.map(function (d, i) {
      return '<path fill="url(#g' + [1, 2, 3, 3][i] + ')" d="' + d + 'V900H0Z"/>' +
        (i < 3 ? '<path fill="none" stroke="url(#g5)" stroke-width="1.5" vector-effect="non-scaling-stroke" d="' + d + '"/>' : '');
    }).join('') + '<path fill="url(#g4)" d="M0 500H1440V900H0z"/></symbol>';

  // Öndeki dalgalar. CREST portrenin önündedir: ortası çukur, omuzların iki yanını kapatır, genişliği portrenin beş katıdır.
  // SHORE iletişim bölümünü alt bilgiye bağlar.
  var CREST = 'M0 96C70 60 150 84 230 62S330 6 396 14 470 92 512 92 574 22 622 14 720 44 790 60 930 92 1000 52';
  var SHORE = 'M0 128C120 70 250 20 400 26S690 150 820 150 940 120 1000 96';
  function front(cls, d) {
    return '<div class="' + cls + '" aria-hidden="true"><svg viewBox="0 0 1000 200" preserveAspectRatio="none"><path fill="url(#g6)" d="' + d + 'V200H0Z"/>' +
      '<path fill="none" style="stroke:var(--wh)" stroke-opacity=".6" stroke-width="1.5" vector-effect="non-scaling-stroke" d="' + d + '"/></svg></div>';
  }

  var FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='23' fill='%230071e3'/%3E%3Cpath fill='%23fff' d='M10 28H38V38H22V45H52V55H22V62H38V72H10Z'/%3E%3Cpath fill='%23fff' fill-rule='evenodd' d='M50 72V38L60 28H80L90 38V72H78V55H62V72ZM62 38H78V45H62Z'/%3E%3C/svg%3E";
  var EA = '<symbol id="ea" viewBox="6 20 88 60"><path fill="currentColor" d="M10 28H38V38H22V45H52V55H22V62H38V72H10Z"/>' +
    '<path fill="currentColor" fill-rule="evenodd" d="M50 72V38L60 28H80L90 38V72H78V55H62V72ZM62 38H78V45H62Z"/></symbol>';

  var SANS = '-apple-system,BlinkMacSystemFont,Inter,"Helvetica Neue",Arial,sans-serif';
  var NIGHT = '--bg:#000;--bg2:#0c0c0e;--card:#1c1c1e;--ink:#f5f5f7;--soft:#a1a1a6;--faint:#77777c;--line:rgba(255,255,255,.15);--link:#2997ff;' +
    '--glass:rgba(38,42,54,.55);--bar:rgba(32,36,48,.76);--sheet:rgba(28,28,30,.76);--rim:rgba(255,255,255,.2);--lens:rgba(255,255,255,.17);--n2:#9cc9ff;' +
    '--w0:#010512;--w1:#04194a;--w2:#07296b;--wa:#020a22;--wb:#0b3f9e;--wc:#1a6fe6;--wd:#0a2c6b;--we:#000;--wh:#8cc8ff;--wf:#0b2f74;--pane:#1c1c1e';

  var CSS = `
:root{color-scheme:light dark;--blue:#0071e3;--bg:#fff;--bg2:#f5f5f7;--card:#fff;--ink:#1d1d1f;--soft:#6e6e73;--faint:#8e8e93;--line:rgba(0,0,0,.13);--link:#0066cc;
--glass:rgba(255,255,255,.6);--bar:rgba(255,255,255,.66);--sheet:rgba(255,255,255,.74);--rim:rgba(255,255,255,.8);--lens:rgba(0,0,0,.085);--n2:rgba(255,255,255,.76);
--w0:#0758d6;--w1:#1f86fb;--w2:#7cc3ff;--wa:#0a4fc4;--wb:#3fa2ff;--wc:#a9dcff;--wd:#fff;--we:#fff;--wh:#fff;--wf:#d3ebff;--pane:#f5f5f7;
--g:max(clamp(20px,4vw,56px),env(safe-area-inset-left,0px),env(safe-area-inset-right,0px));--r:28px}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${NIGHT}}}
:root[data-theme=dark]{color-scheme:dark;${NIGHT}}
:root[data-theme=light]{color-scheme:light}
*,*::before,*::after{box-sizing:border-box;min-width:0}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.47 ${SANS};letter-spacing:-.01em;-webkit-font-smoothing:antialiased;overflow-x:clip}
h1,h2,h3,p,ul,ol,pre{margin:0;padding:0}
ul,ol{list-style:none}
img,svg{display:block;max-width:100%}
a{color:var(--link);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:.15em}
:focus-visible{outline:3px solid #4aa3ff;outline-offset:3px}
h2{font-size:clamp(44px,6.3vw,80px);line-height:1.04;font-weight:700;letter-spacing:-.036em;text-wrap:balance}
h3{font-size:clamp(22px,2vw,26px);line-height:1.18;font-weight:600;letter-spacing:-.018em}
p{text-wrap:pretty}
.wrap{width:min(1204px,100% - 2*var(--g));margin-inline:auto}
.sec{position:relative;isolation:isolate;padding-block:clamp(84px,10.5vw,152px);overflow-x:hidden;overflow-x:clip}
.top{margin-bottom:clamp(32px,4.4vw,60px)}
.brow{margin-bottom:.4em;color:var(--soft);font-size:clamp(19px,1.8vw,24px);line-height:1.3;font-weight:600;letter-spacing:-.015em}
.ic{width:24px;height:24px;flex:none;stroke-width:1.8}
.app{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:23%;color:#fff;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.28)}
.app .ic{width:58%;height:58%}
.glass{background:var(--glass);-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);
box-shadow:inset 0 0 0 .5px var(--rim),inset 0 1px 0 var(--rim),inset 0 -12px 24px -18px var(--rim),0 12px 40px rgba(0,20,60,.16)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:50px;padding:0 26px;border:0;border-radius:99px;background:var(--blue);color:#fff;font:inherit;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color .2s,transform .2s}
.btn:hover{background:#0a7ff5;text-decoration:none}
.btn:active{transform:scale(.97)}
.btn .ic{width:21px;height:21px}
.btn.line{background:transparent;color:var(--link);box-shadow:inset 0 0 0 1.5px currentColor}
.btn.line:hover{background:var(--blue);color:#fff}

/* Üst çubuk: yüzen cam kapsül. Seçili bölümün altındaki mercek JavaScript ile kayar. */
.bar{position:fixed;z-index:50;top:max(12px,env(safe-area-inset-top,0px));left:0;right:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding-inline:var(--g);pointer-events:none}
.bar>*{pointer-events:auto}
.bar .glass{background:var(--bar)}
.bar .glass,.bar .btn{transition:background-color .35s,color .35s,transform .2s}
.round{display:grid;place-items:center;flex:none;width:48px;height:48px;padding:0;border:0;border-radius:50%;color:var(--ink);cursor:pointer}
.home{justify-self:start}
.home svg{width:28px;height:19px}
.side{justify-self:end;display:flex;gap:8px}
/* Siyah tema düğmesi: açık temada ay, siyah temada güneş görünür. */
#tema .ic{grid-area:1/1;transition:transform .5s cubic-bezier(.3,1.3,.5,1),opacity .25s}
#tema[aria-pressed=true] .ic:first-child{opacity:0;transform:rotate(80deg) scale(.4)}
#tema:not([aria-pressed=true]) .ic:last-child{opacity:0;transform:rotate(-80deg) scale(.4)}
#tema:active{transform:scale(.94)}
.tabs{position:relative;display:flex;height:48px;padding:4px;border-radius:99px;color:var(--ink)}
.tabs a{position:relative;display:grid;place-items:center;height:40px;padding:0 19px;border-radius:99px;color:inherit;font-size:15px;font-weight:500;white-space:nowrap}
.tabs a:hover{text-decoration:none}
.lens{position:absolute;top:4px;left:0;height:calc(100% - 8px);width:var(--w,60px);border-radius:99px;background:var(--lens);opacity:0;transform:translateX(var(--x,4px));transition:transform .5s cubic-bezier(.3,1.3,.5,1),width .5s cubic-bezier(.3,1.3,.5,1),opacity .3s,background-color .35s}
.lens.on{opacity:1}
.bar .btn{min-height:48px;padding:0 21px;font-size:15px}
.bar[data-tone=sky] .btn{background:#fff;color:#0058c4}
.bar[data-tone=dark]{--bar:rgba(46,46,52,.8);--rim:rgba(255,255,255,.22);--lens:rgba(255,255,255,.18);--ink:#f5f5f7}
@media (max-width:759px){.bar{grid-template-columns:auto minmax(0,1fr) auto;padding-inline:max(10px,env(safe-area-inset-left,0px)) max(10px,env(safe-area-inset-right,0px))}.bar .btn{display:none}.round{width:52px;height:52px}
.tabs{height:52px}.tabs a{flex:1 1 auto;height:44px;padding:0 3px;font-size:13.5px}}
@media (max-width:427px){.home{display:none}.bar{grid-template-columns:minmax(0,1fr) auto}}
@media (max-width:359px){.tabs a{padding:0 1px;font-size:12.5px}}

/* Açılış: kişi posteri. --c ismin genişliği, --m telefondaki en uzun satırın genişliği (em).
   --p portrenin yüksekliği: tanıtım yazısı ve düğmeler ilk ekrana sığacak kadar. */
.hero{--n:min(83vw/var(--c),27svh,300px);--p:clamp(310px,(100svh - 268px - var(--n)*.72)/.835,700px);position:relative;isolation:isolate;overflow:hidden;overflow:clip;padding-top:calc(max(12px,env(safe-area-inset-top,0px)) + 48px + clamp(10px,2.6svh,26px));color:#fff;background:linear-gradient(var(--w0),var(--w1) 42%,var(--w2));text-align:center}
.wall{position:absolute;z-index:-1;left:0;top:0;width:100%;height:100%;max-width:none}
.place{font-size:clamp(17px,1.5vw,21px);font-weight:600}
.name{font-size:var(--n);line-height:.95;font-weight:700;letter-spacing:-.052em;white-space:nowrap;padding-bottom:.18em;color:transparent;background:linear-gradient(#fff .32em,var(--n2) .88em);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 10px 28px rgba(0,40,110,.24))}
.bust{position:relative;z-index:1;width:fit-content;max-width:100%;margin:calc(var(--n)*-.41) auto 0}
.bust img{height:var(--p);width:auto;max-width:none}
.front{position:absolute;left:50%;top:65%;width:max(500%,101vw);height:300vh;transform:translateX(-50%);background:linear-gradient(var(--we),var(--we)) 0 calc(var(--p)*.3 - 1px)/100% 100% no-repeat}
.front svg{width:100%;height:calc(var(--p)*.3);max-width:none}
/* Panelden yeni yüklenen, arka planı duran fotoğraf: dalga arkasından geçer. */
.bust.rect{margin-top:calc(18px - var(--n)*.18)}
.bust.rect .front{z-index:-1;top:56%}
.bust.rect img{height:max(230px,var(--p)*.835 - var(--n)*.23 - 46px);border-radius:clamp(30px,4vw,44px);box-shadow:0 30px 80px rgba(0,30,90,.3)}
.intro{position:relative;z-index:2;margin-top:calc(var(--p)*-.165);padding:0 var(--g) clamp(40px,6svh,72px);color:var(--ink)}
.bust.rect+.intro{margin-top:32px}
.lede{max-width:40em;margin-inline:auto;font-size:clamp(19px,1.55vw,22px);line-height:1.38;font-weight:500;letter-spacing:-.016em;text-wrap:balance}
.cta{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:22px}
.wd{display:flex;flex-direction:column;align-items:flex-start;flex:1;width:180px;min-height:180px;padding:18px;border-radius:32px;color:var(--ink);text-align:left}
.wd .sq{margin-bottom:auto}
.wd b{margin-top:14px;-webkit-line-clamp:3}
.wd b,.wd small{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.wd b{font-size:17px;line-height:1.2;font-weight:600;letter-spacing:-.018em}
.wd small{margin-top:3px;-webkit-line-clamp:1;color:var(--ink);opacity:.72;font-size:14px}
a.wd:hover{text-decoration:none}
.dock{display:grid;grid-template-columns:1fr 1fr;place-items:center;gap:0}
.dock .app{width:64px;height:64px;transition:transform .2s}
.dock a:hover .app{transform:scale(1.07)}
.wds figcaption{margin-top:9px;color:var(--ink);font-size:14px;font-weight:500}
.wds figure{display:flex;flex-direction:column;margin:0}
@media (min-width:1100px){.wds figure{position:absolute;z-index:2;top:calc(74px + var(--n)*.95 + var(--p)*.36)}.wds figure:first-child{left:var(--g)}.wds figure:last-child{right:var(--g)}}
@media (min-width:1316px){.wds figure:first-child{left:calc(50% - 602px)}.wds figure:last-child{right:calc(50% - 602px)}}
@media (max-width:1099px){.wds{position:relative;z-index:2;display:flex;justify-content:center;gap:16px;padding:0 var(--g) 56px}.wds .glass{background:var(--pane);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}}
@media (max-width:759px){.hero{--n:min(79vw/var(--m),30vw,15.5svh);--p:clamp(min(330px,100vw),(100svh - 302px - var(--n)*1.63)/.85,min(106vw,500px));padding-top:calc(max(12px,env(safe-area-inset-top,0px)) + 52px + 12px)}.name{line-height:.9;background-image:linear-gradient(#fff .6em,var(--n2) 1.66em)}.name span{display:block}.bust{margin-top:calc(var(--n)*-.35)}.intro{margin-top:calc(var(--p)*-.15)}
.wd{width:min(166px,41vw);min-height:min(166px,41vw);padding:15px;border-radius:30px}.dock .app{width:min(58px,14.5vw);height:min(58px,14.5vw)}}

/* Hakkımda */
.about .wrap{display:grid;gap:44px clamp(40px,6vw,92px);align-items:center}
.hi{display:grid;gap:clamp(0px,1vw,10px);font:400 min(19vw,92px)/1.5 "Playwrite DE SAS","Snell Roundhand",cursive;letter-spacing:0}
.hi span{width:max-content;margin-left:calc(var(--i)*9% - .36em);padding:0 .36em;color:transparent;background:linear-gradient(95deg,var(--a),var(--b));-webkit-background-clip:text;background-clip:text}
.say{margin-top:26px;font-size:clamp(25px,2.7vw,34px);line-height:1.24;font-weight:600;letter-spacing:-.022em}
.lit{margin-top:22px;font-size:clamp(19px,1.75vw,23px);line-height:1.46;font-weight:500;letter-spacing:-.014em}
@media (min-width:900px){.hi{font-size:min(7.6vw,92px)}.about .wrap{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}.about .wrap.solo{grid-template-columns:minmax(0,1fr)}}

/* Özgeçmiş */
.cv{--bg:var(--bg2);background:var(--bg)}
.cv h3{margin:0 0 16px}
.cv .list+h3{margin-top:clamp(44px,5vw,64px)}
.sq{display:grid;place-items:center;flex:none;width:52px;height:52px;border-radius:23%;background:var(--c);color:#fff}
.sq .ic{width:30px;height:30px;stroke-width:1.7}
.jobs,.edu{border-radius:var(--r);background:var(--card)}
.jobs li,.edu li{position:relative;display:grid;grid-template-columns:46px minmax(0,1fr);gap:0 16px;padding:22px 20px}
.jobs li+li::before,.edu li+li::before{content:"";position:absolute;top:0;left:82px;right:20px;height:1px;background:var(--line)}
.jobs .sq,.edu .sq{width:46px;height:46px}
.jobs b,.edu b{display:block;font-size:clamp(20px,1.8vw,23px);line-height:1.2;font-weight:600;letter-spacing:-.02em}
.jobs .meta{margin-top:4px;color:var(--soft)}
.jobs li>p{grid-column:2;margin-top:8px}
.live{display:inline-flex;align-items:center;gap:7px;color:var(--ink);font-weight:500}
.live::before{content:"";width:9px;height:9px;border-radius:50%;background:#30c759;box-shadow:0 0 0 4px rgba(48,199,89,.22)}
.edu li>:not(.sq){grid-column:2}
.edu .sq{grid-row:span 3}
.edu span:not(.sq){margin-top:4px;color:var(--soft)}
.edu .when{margin-top:0}
@media (min-width:760px){.edu{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:20px;background:none}
.edu li{display:flex;flex-direction:column;align-items:flex-start;padding:28px;border-radius:var(--r);background:var(--card)}
.edu li+li::before{display:none}.edu .sq{margin-bottom:clamp(28px,5vw,64px)}.edu b{text-wrap:balance}.jobs .sq,.edu .sq{width:52px;height:52px}
.jobs li{grid-template-columns:52px minmax(0,1fr);gap:0 24px;padding:30px 36px}.jobs li+li::before{left:112px;right:36px}}
@media (min-width:900px){.jobs li{grid-template-columns:52px minmax(0,5fr) minmax(0,6fr);align-items:center}.jobs li>p{grid-column:3;margin-top:0}}

/* Yetenekler: gece ya da gündüz, bu bölüm hep siyah */
.skills{--bg:#000;--ink:#f5f5f7;--soft:#a1a1a6;--link:#4aa9ff;background:#000;color:var(--ink)}
.bento{display:grid;grid-template-columns:minmax(0,1fr);gap:20px}
.tile{--pad:clamp(24px,2.6vw,34px);container-type:inline-size;position:relative;isolation:isolate;display:flex;flex-direction:column;padding:var(--pad);border-radius:var(--r);overflow:hidden;overflow:clip;background:linear-gradient(180deg,#1d1d20,#141416);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
.tile p{margin-top:10px;color:var(--soft)}
.tile .big{width:56px;height:56px;margin-bottom:auto;color:var(--link);stroke-width:1.3}
@media (min-width:760px){.bento{grid-template-columns:repeat(12,minmax(0,1fr))}.tile{grid-column:span 12;min-height:330px}.half{grid-column:span 6}}
@media (min-width:1000px){.lang{grid-column:span 5;grid-row:span 2}.lang.one{grid-row:auto}.wide{grid-column:span 7}}
.lang{align-items:stretch}
.rings{width:min(100%,400px);margin:auto;padding-block:20px}
.rings text{fill:#a1a1a6;font:500 14px ${SANS};text-anchor:middle;dominant-baseline:central}
.rings .code{fill:#0b0b0c;font-weight:800;font-size:12.5px}
@media (max-width:619px){.rings text{font-size:17px}.rings .code{font-size:14.5px}}
.key{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:14px}
.key li{display:grid;gap:1px;color:var(--soft);font-size:15px}
.key b{color:var(--ink);font-size:clamp(20px,1.9vw,25px);line-height:1.2;font-weight:600;letter-spacing:-.02em}
.key li::before{content:"";width:28px;height:5px;margin-bottom:9px;border-radius:9px;background:var(--c)}
/* Resimli kutucuk: resim dar kutuda yazının altında, geniş kutuda yanında durur. */
.has>h3{margin-bottom:10px}
.has>p{margin:0 0 24px}
.win{width:calc(100% + 50px);height:246px;margin:auto 0 calc(-1*var(--pad));border-radius:14px;background:#1f2027;box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.12);color:#dfdfe0;text-align:left;overflow:hidden;overflow:clip}
.tb{display:flex;align-items:center;gap:8px;height:38px;padding:0 14px;color:#9a9aa2;font-size:13px;box-shadow:inset 0 -1px 0 rgba(255,255,255,.07)}
.tb i{width:12px;height:12px;border-radius:50%;background:#ff5f57}.tb i+i{background:#febc2e}.tb i+i+i{margin-right:8px;background:#28c840}
.win pre{padding:16px 18px;font:13.5px/1.75 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:0;white-space:pre}
.win em,.win u,.win s,.win q{font-style:normal;text-decoration:none;quotes:none}
.win em{color:#ff7ab2}.win s{color:#ff8170}.win u{color:#6bdfff}.win q{color:#d0a8ff}
.reel{position:relative;height:292px;margin:auto 0 calc(-1*var(--pad))}
.phone{position:absolute;z-index:-1;left:calc(50% - 108px);top:0;width:216px;height:440px;border-radius:46px;padding:9px;background:#3a3a3e;box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 0 0 1.5px #6b6b70,inset 0 0 0 4px #0b0b0c}
.scr{position:relative;height:100%;padding-top:50px;border-radius:38px;background:linear-gradient(170deg,#ffe066,#ffb52e);color:#1d1d1f;text-align:center;overflow:hidden;overflow:clip}
.scr::before{content:"";position:absolute;left:50%;top:11px;width:62px;height:18px;margin-left:-31px;border-radius:20px;background:#0b0b0c}
.scr svg{width:118px;margin:0 auto}
.scr b{display:block;margin-top:10px;font-size:30px;line-height:1.1;font-weight:700;letter-spacing:-.03em}
.scr b em{font-style:normal;color:#0064d2}
.scr small{display:block;font-size:18px;font-weight:500}
.cuts{position:absolute;z-index:-2;left:0;right:-60px;bottom:64px;width:auto;max-width:none;height:120px}
@container (min-width:520px){.has>h3,.has>p{max-width:44%}.win{position:absolute;z-index:-1;left:47%;right:-30px;top:34px;bottom:-24px;width:auto;height:auto;margin:0}
.reel{position:static;height:auto;margin:0}.phone{left:auto;right:9%;top:38px}.cuts{left:var(--pad);right:-10px;bottom:26px}}
.pass{position:relative;overflow:hidden;overflow:clip;height:214px;padding:17px 20px;border-radius:20px;background:linear-gradient(135deg,var(--a),var(--b));box-shadow:0 -8px 26px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.45)}
.pass+.pass{margin-top:-150px}
.pass b{display:flex;align-items:center;gap:11px;font-size:19px;line-height:1.2;font-weight:600;letter-spacing:-.016em}
.pass b .ic{width:28px;height:28px;stroke-width:1.7}
.who{display:block;max-width:75%;margin-top:26px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:20px;line-height:1.25;font-weight:500;letter-spacing:-.016em}
.who small{display:block;font-size:13px;font-weight:500;letter-spacing:0}
.pass .mark{position:absolute;right:-22px;top:34px;width:170px;height:170px;stroke-width:.9;opacity:.24}
.passes{margin:auto 0 -96px;padding-top:30px}
@media (max-width:759px){.pass{padding-inline:17px}.pass+.pass{margin-top:-142px}.pass b{gap:9px;font-size:17px}.pass b .ic{width:25px;height:25px}.who{margin-top:22px;font-size:18px}}

/* İletişim: duvar kâğıdı geri döner */
.contact{padding-bottom:calc(clamp(64px,8vw,110px) + clamp(96px,13vw,190px));color:#fff;background:linear-gradient(var(--w0) 30%,var(--w1) 112%);overflow:hidden;overflow:clip}
.contact .wall{left:50%;top:58%;width:max(100%,1000px);height:68%;transform:translateX(-50%) scaleX(-1)}
.shore{position:absolute;z-index:-1;left:50%;bottom:-1px;width:max(100%,820px);height:clamp(96px,13vw,190px);transform:translateX(-50%)}
.shore svg{width:100%;height:100%;max-width:none}
.contact .wrap{display:grid;gap:44px clamp(40px,6vw,92px);align-items:center}
.contact .brow{color:#fff;opacity:.86}
.contact h2{font-size:clamp(42px,5vw,68px)}
.contact .text{margin-top:20px;max-width:30em;font-size:clamp(19px,1.6vw,21px);line-height:1.42;font-weight:500}
.contact .cta{justify-content:flex-start;margin-top:28px}
.contact .btn{background:#fff;color:#0058c4}
.contact .btn:hover{background:#eaf4ff}
.contact .btn.line{background:rgba(0,26,84,.16);color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.75)}
.contact .btn.line:hover{background:rgba(0,26,84,.34)}
.status{min-height:1.5em;margin-top:12px;font-weight:500}
.links{border-radius:32px;padding:8px 0;background:var(--sheet);color:var(--ink)}
.links a{position:relative;display:grid;grid-template-columns:52px minmax(0,1fr) 22px;gap:16px;align-items:center;min-height:80px;padding:12px 22px;color:inherit}
.links a:hover{text-decoration:none}
.links a:hover>.ic{transform:translate(2px,-2px)}
.links li+li a::before{content:"";position:absolute;top:0;left:90px;right:22px;height:1px;background:var(--line)}
.links .app{width:52px;height:52px}
.links b{display:block;font-size:18px;line-height:1.3;font-weight:600}
.links small{display:block;color:var(--ink);opacity:.74;font-size:15px;line-height:1.35;overflow-wrap:anywhere}
.links a>.ic{width:22px;height:22px;opacity:.55;transition:transform .2s}
@media (max-width:759px){.links a{grid-template-columns:48px minmax(0,1fr) 20px;gap:14px;padding:12px 16px}.links .app{width:48px;height:48px}.links li+li a::before{left:78px;right:16px}}
@media (min-width:900px){.contact .wrap{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}

/* Alttaki boşluk, Netlify'ın sağ alt köşeye koyduğu etiket "Başa dön" bağlantısını kapatmasın diye var. */
.foot{background:var(--bg);color:var(--soft);font-size:14px}
.foot .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 24px;padding-block:20px calc(76px + env(safe-area-inset-bottom,0px))}
.foot .me{display:inline-flex;align-items:center;gap:12px}
.foot svg{width:28px;height:19px;color:var(--ink)}
.foot a{display:inline-flex;align-items:center;min-height:44px}
@media (max-width:759px){.foot .by{order:1;flex-basis:100%}}
html:not(.js) :is(#copy,#tema){display:none}

/* Hareket: yalnızca kaydırmaya bağlı ve kısa. Hareketi azalt açıksa hiçbiri çalışmaz; desteklemeyen tarayıcıda sayfa durağandır. */
@media (prefers-reduced-motion:no-preference){
html{scroll-behavior:smooth}
@keyframes rise{from{opacity:0;translate:0 44px}}
.name{animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes emerge{from{translate:0 22%}}
.bust.cut img{animation:emerge 1.1s .05s cubic-bezier(.2,.8,.2,1) both}
@supports (animation-timeline:view()){
@keyframes sink{to{transform:translateY(24%)}}
.name{animation:rise .9s cubic-bezier(.2,.8,.2,1) both,sink linear both;animation-timeline:auto,scroll();animation-range:normal,0 90svh}
@keyframes up{from{transform:translateY(60px) scale(.96)}}
.jobs,.edu li,.tile,.links{animation:up linear both;animation-timeline:view();animation-range:entry 0% entry 70%}
@keyframes write{from{-webkit-mask-position:100% 0;mask-position:100% 0}to{-webkit-mask-position:0 0;mask-position:0 0}}
.hi span{-webkit-mask:linear-gradient(100deg,#000 47%,transparent 53%) 0 0/220% 100% no-repeat;mask:linear-gradient(100deg,#000 47%,transparent 53%) 0 0/220% 100% no-repeat;animation:write linear both;animation-timeline:view();animation-range:entry 30% cover 42%}
@keyframes draw{from{stroke-dashoffset:var(--d)}}
.arc{animation:draw linear both;animation-timeline:view();animation-range:entry 30% cover 46%}
.lit{view-timeline:--lit block}
@keyframes lit{from{color:var(--faint)}}
.lit span{animation:lit linear both;animation-timeline:--lit;animation-range:cover calc(16% + var(--i)/var(--k)*32%) cover calc(22% + var(--i)/var(--k)*32%)}
}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (prefers-reduced-transparency:reduce){.glass,.bar .glass{background:var(--card);-webkit-backdrop-filter:none;backdrop-filter:none}}
/* Yazdırma: renkler ekrandaki gibi kalır; menü ve süsler çıkmaz. */
@media print{*{animation:none!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bar,.wds,.hi{display:none}.hero{break-after:page}.tile,.jobs li,.edu li,.links{break-inside:avoid}h3,.top{break-after:avoid}}
`;

  // ---------- Resimler ----------
  // Dil halkaları: tam tur C2 (ya da ana dil), her altıda bir tur bir seviye. Yayın ucu tam seviyenin çizgisinde biter.
  // Renk sayısı kadar dil halka olur; fazlası yalnızca alttaki listede görünür.
  function rings(langs) {
    langs = langs.slice(0, TINT.length);
    var n = langs.length, gap = 5, R = 142, C = 190, t = Math.min(31, (R - 40 - (n - 1) * gap) / n), out = '';
    LEVELS.forEach(function (l, i) {
      var a = (i + 1) * Math.PI / 3, s = Math.sin(a), c = Math.cos(a);
      out += '<path stroke="#55555a" stroke-width="1.5" d="M' + (C + s * 147).toFixed(1) + ' ' + (C - c * 147).toFixed(1) + 'L' + (C + s * 153).toFixed(1) + ' ' + (C - c * 153).toFixed(1) + '"/>' +
        '<text x="' + (C + s * 170).toFixed(1) + '" y="' + (C - c * 170).toFixed(1) + '">' + l + '</text>';
    });
    langs.forEach(function (l, i) {
      var r = R - t / 2 - i * (t + gap), len = 2 * Math.PI * r, v = levelCount(l.level) / 6, color = TINT[i], a = t / 2 / r;
      var on = v >= 1 ? len : Math.max(v * len - t, .01);
      out += '<circle cx="190" cy="190" r="' + r.toFixed(1) + '" fill="none" stroke="' + color + '" stroke-opacity=".24" stroke-width="' + t + '"/>';
      if (v > 0) out += '<circle class="arc" style="--d:' + on.toFixed(1) + '" cx="190" cy="190" r="' + r.toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="' + t +
        '" stroke-linecap="round" stroke-dasharray="' + on.toFixed(1) + ' ' + (len + 1).toFixed(1) + '" transform="rotate(' + (a * 180 / Math.PI - 90).toFixed(2) + ' 190 190)"/>';
      if (t > 15) out += '<text class="code" x="' + (C + r * Math.sin(a)).toFixed(1) + '" y="' + (C - r * Math.cos(a) + .5).toFixed(1) + '">' + esc(langInfo(l).code) + '</text>';
    });
    return '<svg class="rings" viewBox="0 0 380 380" aria-hidden="true">' + out + '</svg>';
  }
  var CODE = '<div class="win" aria-hidden="true"><div class="tb"><i></i><i></i><i></i>app.py</div><pre>' + [
    '<em>import</em> sqlite3', '<em>from</em> flask <em>import</em> Flask, render_template', '', 'app = <u>Flask</u>(__name__)', '',
    '<q>@app.route</q>(<s>"/"</s>)', '<em>def</em> <u>ana_sayfa</u>():', '    db = sqlite3.<u>connect</u>(<s>"veri.db"</s>)',
    '    kayitlar = db.<u>execute</u>(', '        <s>"SELECT * FROM kayitlar"</s>', '    ).<u>fetchall</u>()',
    '    <em>return</em> <u>render_template</u>(', '        <s>"index.html"</s>, kayitlar=kayitlar', '    )'
  ].join('\n') + '</pre></div>';
  // Kısa video: telefonda bir kelime kartı ("der Apfel", elma), arkasında kurgu şeridi.
  var APFEL = '<svg viewBox="0 0 120 124"><path fill="#e0263a" d="M60 36C46 23 16 26 12 60c-4 33 21 62 36 60 5-.7 8-2.600 12-2.600s7 1.900 12 2.600c15 2 40-27 36-60-4-34-34-37-48-24z"/>' +
    '<path fill="#b3152c" d="M93 28c9 30-3 69-44 91.900 4.400-.4 7.300-2.500 11-2.500 4 0 7 1.900 12 2.600 15 2 40-27 36-60-1.800-15.500-7.900-25.500-15-32z"/>' +
    '<path fill="#ff8f8f" d="M24 56c1.500-11 8-18 16-19.500 3-.5 4 3 1.500 4.500-6 3.500-9 9-10 16-.6 4.500-8 4-7.500-1z"/>' +
    '<path fill="none" stroke="#6b3a1e" stroke-width="5" stroke-linecap="round" d="M60 40c0-10 2-18 9-25"/><path fill="#36a852" d="M67 24C70 8 88 2 104 6 100 21 84 30 67 24z"/><path fill="#237a3a" d="M67 24C80 20 92 13 104 6 100 21 84 30 67 24z"/></svg>';
  function cuts() {
    var out = '', x = 0, seed = 11, i;
    [[120, '#2f6fde'], [84, '#2a8cff'], [150, '#2f6fde'], [96, '#2a8cff'], [170, '#2f6fde']].forEach(function (c) {
      out += '<rect x="' + x + '" width="' + (c[0] - 4) + '" height="52" rx="9" fill="' + c[1] + '"/><rect x="' + (x + 9) + '" y="9" width="' + (c[0] - 22) + '" height="5" rx="2.500" fill="#fff" opacity=".35"/>';
      x += c[0];
    });
    out += '<rect y="60" width="616" height="44" rx="9" fill="#17603a"/>';
    for (i = 0; i < 100; i++) { seed = seed * 16807 % 2147483647; var h = 5 + seed % 25; out += '<rect x="' + (8 + i * 6) + '" y="' + (82 - h / 2) + '" width="3" height="' + h + '" rx="1.500" fill="#4fd483"/>'; }
    return '<svg class="cuts" viewBox="0 -8 616 120" preserveAspectRatio="xMinYMin slice">' + out + '<path stroke="#fff" stroke-width="2.500" d="M228 0V112"/><circle cx="228" cy="-1" r="6" fill="#fff"/></svg>';
  }
  var REEL = '<div class="reel" aria-hidden="true">' + cuts() + '<div class="phone"><div class="scr">' + APFEL + '<b><em>der</em> Apfel</b><small>elma</small></div></div></div>';
  // "X sınıfı ve Y sınıfı" gibi aynı kelimeyle biten ikililer de ayrılır; "Satış ve Pazarlama Belgesi" bölünmez.
  function parts(text) {
    var out = [];
    str(text).split(/\s*[,;]\s*/).forEach(function (p) {
      var two = p.split(/\s+ve\s+/), end = function (s) { return s.split(/\s+/).pop(); };
      if (two.length === 2 && end(two[0]) === end(two[1])) out.push(two[0], two[1]); else if (p) out.push(p);
    });
    return out;
  }
  // Kart zemini [üst köşe, alt köşe, yazı]: yazı rengi her zeminde en az 4,5:1 kontrast verir.
  var PASS = [['#0a6be0', '#0844a0', '#fff'], ['#0b8276', '#055850', '#fff'], ['#d62d5c', '#9c1a41', '#fff'], ['#ffb83d', '#f59300', '#2b1500']];
  function passes(items, sign, from, who) {
    return '<ul class="passes" role="list">' + items.map(function (p, i) {
      var c = PASS[(from + i) % PASS.length];
      return '<li class="pass" style="--a:' + c[0] + ';--b:' + c[1] + ';color:' + c[2] + '"><b>' + svg('u-' + sign) + esc(p) + '</b>' +
        (i === items.length - 1 ? '<span class="who" aria-hidden="true"><small>Sahibi</small>' + esc(who) + '</span>' + svg('u-' + sign, 'ic mark') : '') + '</li>';
    }).join('') + '</ul>';
  }

  // Sayfadaki JavaScript. Bu fonksiyonun kendisi sayfaya yazılır (page.toString()).
  // JavaScript kapalıysa bağlantılar yine çalışır ve tema cihazın ayarını izler; yalnızca menüdeki mercek, tema düğmesi ve adres kopyalama olmaz.
  function page(email) {
    const d = document, root = d.documentElement, bar = d.querySelector('.bar'), lens = d.querySelector('.lens'), tint = d.querySelector('meta[name=theme-color]');
    const tabs = Array.from(d.querySelectorAll('.tabs a')), secs = Array.from(d.querySelectorAll('[data-tone]'));
    let now = null, queued = 0;
    const place = a => { if (a) { lens.style.setProperty('--x', a.offsetLeft + 'px'); lens.style.setProperty('--w', a.offsetWidth + 'px'); } lens.classList.toggle('on', !!a); };
    function spy() {
      queued = 0;
      const line = innerHeight * .42, end = scrollY + innerHeight > root.scrollHeight - 4;
      let on = null, under = secs[0];
      for (const s of secs) {
        const top = s.getBoundingClientRect().top;
        if (top <= line) on = s;
        if (top <= 36) under = s;
      }
      if (end && scrollY > 0) on = secs[secs.length - 1];
      bar.dataset.tone = under.dataset.tone;
      tint.content = getComputedStyle(under).getPropertyValue(under.dataset.tone === 'sky' ? '--w0' : '--bg').trim();
      const a = tabs.find(t => on && t.hash === '#' + on.id) || null;
      if (a === now) return;
      now = a;
      tabs.forEach(t => { if (t === a) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      place(a);
    }
    const later = () => { if (!queued) queued = requestAnimationFrame(spy); };
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', () => { place(now); later(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => place(now));
    spy();
    // Tema: seçim yapılmadıysa cihazın ayarı geçerlidir. Seçim cihazınkiyle aynıysa kayıt silinir, site yine cihazı izler.
    const sys = matchMedia('(prefers-color-scheme: dark)'), mode = d.getElementById('tema');
    const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : sys.matches;
    const mark = () => { mode.setAttribute('aria-pressed', dark()); later(); };
    mode.addEventListener('click', () => {
      const t = dark() ? 'light' : 'dark', auto = (t === 'dark') === sys.matches;
      try { if (auto) localStorage.removeItem('tema'); else localStorage.setItem('tema', t); } catch (e) {}
      const set = () => { if (auto) delete root.dataset.theme; else root.dataset.theme = t; mark(); };
      if (d.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) d.startViewTransition(set); else set();
    });
    sys.addEventListener('change', mark);
    new MutationObserver(mark).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    mark();
    d.getElementById('year').textContent = new Date().getFullYear();
    const copy = d.getElementById('copy'), say = d.getElementById('copy-status');
    if (copy) copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(email); say.textContent = 'Adres kopyalandı.'; }
      catch (e) { say.textContent = 'Kopyalanamadı. Adresi basılı tutup kopyalayabilirsin.'; }
    });
  }

  // opts.photoSrc: fotoğrafın adresi (admin önizlemesi), opts.base: dosya adreslerinin başına eklenir (önizlemede "../").
  function renderSite(c, opts) {
    c = c || {};
    opts = opts || {};
    var base = str(opts.base), name = str(c.name) || 'Ad Soyad', two = twoLines(name), first = two[0], rest = two[1];
    var domain = str(c.domain), email = str(c.email), intro = str(c.intro), loc = str(c.location);
    var credit = str(c.credit) || domain;   // alt bilgideki yazı, örneğin "made by arslan"
    var photo = opts.photoSrc || (base + 'foto.jpg?v=' + encodeURIComponent(c.photoVersion || '1'));
    // photoCut: arka planı kaldırılmış portre (foto-kesik.webp). Admin panelinden yeni fotoğraf yüklenince silinir.
    var cut = c.photoCut && typeof c.photoCut === 'object' && c.photoCut.v ? c.photoCut : null;
    var social = arr(c.social).filter(function (s) { return s && safeUrl(s.url); });
    var about = arr(c.about).map(str).filter(Boolean);
    var exp = arr(c.experience).filter(function (e) { return e && (e.title || e.org || e.desc); });
    var edu = arr(c.education).filter(function (e) { return e && (e.title || e.org); });
    var langs = arr(c.languages).filter(function (l) { return l && str(l.name); });
    var skills = arr(c.skills).filter(function (s) { return s && (s.label || s.text); });

    // Bölümler: [adres, menüdeki ad, sınıf, zemin tonu, içerik]
    var secs = [];
    function top(id, title) { return '<header class="top"><p class="brow" lang="de">' + DE[id] + '</p><h2>' + esc(title) + '</h2></header>'; }

    if (about.length) {
      var seen = {}, hi = langs.map(function (l, i) { var w = langInfo(l); return { t: w.hi, l: w.code.toLowerCase(), c: i % TINT.length }; })
        .filter(function (w) { return w.t && !seen[w.t] && (seen[w.t] = 1); }).slice(0, 3);
      var ink = [['#ff2d55', '#ff7a45'], ['#ffb000', '#ff7a00'], ['#0a7aff', '#2fbdf2'], ['#1fa35c', '#7bd34a'], ['#7a5cff', '#b58cff']];
      secs.push(['hakkimda', 'Hakkımda', 'about', 'light', '<div class="wrap' + (hi.length ? '' : ' solo') + '">' +
        (hi.length ? '<div class="hi" aria-hidden="true">' + hi.map(function (w, i) {
          return '<span lang="' + w.l + '" style="--i:' + i + ';--a:' + ink[w.c][0] + ';--b:' + ink[w.c][1] + '">' + w.t + '</span>';
        }).join('') + '</div>' : '') +
        '<div><p class="brow" lang="de">' + DE.hakkimda + '</p><h2>Hakkımda</h2><p class="say">' + esc(about[0]) + '</p>' +
        about.slice(1).map(function (p) {
          var w = p.split(/\s+/);
          return '<p class="lit" style="--k:' + w.length + '">' + w.map(function (x, i) { return '<span style="--i:' + i + '">' + esc(x) + '</span>'; }).join(' ') + '</p>';
        }).join('') + '</div></div>']);
    }

    var cv = (exp.length ? '<h3>İş deneyimi</h3><ol class="jobs list" role="list">' + exp.map(function (e) {
      var k = pick(JOBS, str(e.title) + ' ' + str(e.org)), live = NOW.test(str(e.when));
      return '<li><span class="sq" style="--c:' + k[2] + '">' + svg('u-' + k[1]) + '</span><div><b>' + esc(e.title || e.org) + '</b>' +
        (e.title && e.org ? '<p class="meta">' + esc(e.org) + '</p>' : '') + (e.when ? '<p class="meta">' + (live ? '<span class="live">' + esc(e.when) + '</span>' : esc(e.when)) + '</p>' : '') + '</div>' +
        (e.desc ? '<p>' + esc(e.desc) + '</p>' : '') + '</li>';
    }).join('') + '</ol>' : '') +
      (edu.length ? '<h3>Eğitim</h3><ol class="edu" role="list">' + edu.map(function (e) {
        var k = pick(EDU, str(e.title));
        return '<li><span class="sq" style="--c:' + k[2] + '">' + svg('u-' + k[1]) + '</span><b>' + esc(e.title || e.org) + '</b>' +
          (e.title && e.org ? '<span>' + esc(e.org) + '</span>' : '') + (e.when ? '<span class="when">' + esc(e.when) + '</span>' : '') + '</li>';
      }).join('') + '</ol>' : '');
    if (cv) secs.push(['ozgecmis', 'Özgeçmiş', 'cv', 'light', '<div class="wrap">' + top('ozgecmis', 'Özgeçmiş') + cv + '</div>']);

    if (langs.length || skills.length) {
      var used = {}, tint = 0, n = skills.length, lead = langs.length ? Math.min(n, 2) : 0;
      var tiles = langs.length ? '<article class="tile lang' + (n < 2 ? ' one' : '') + '"><h3>Diller</h3>' + rings(langs) + '<ul class="key" role="list">' + langs.map(function (l, i) {
        return '<li style="--c:' + (TINT[i] || '#6b6b70') + '">' + esc(l.name) + '<b>' + esc(l.level) + '</b></li>';
      }).join('') + '</ul></article>' : '';
      tiles += skills.map(function (s, i) {
        var t = str(s.label) + ' ' + str(s.text), list = parts(s.text);
        var size = i < lead ? 'wide' : (n - lead) % 2 && i === n - 1 ? '' : 'half';
        var open = '<article class="tile ' + size, text = '<h3>' + esc(s.label || s.text) + '</h3>', para = s.label && s.text ? '<p>' + linkHandles(s.text, social) + '</p>' : '';
        if (!used.code && /python|flask|yazılım|programlama|kodlama/i.test(t)) { used.code = 1; return open + ' has">' + text + para + CODE + '</article>'; }
        if (!used.reel && /video|sosyal medya|içerik|kurgu/i.test(t)) { used.reel = 1; return open + ' has">' + text + para + REEL + '</article>'; }
        if (/sertifika|belge|ehliyet|sürücü|kimlik/i.test(t) && list.length && list.length < 5) {
          tint += list.length;
          return open + '">' + text + passes(list, /sürücü|ehliyet/i.test(t) ? 'wheel' : 'seal', tint - list.length, name) + '</article>';
        }
        return open + '">' + svg('u-spark', 'ic big') + text + para + '</article>';
      }).join('');
      secs.push(['yetenekler', 'Yetenekler', 'skills', 'dark', '<div class="wrap">' + top('yetenekler', 'Yetenekler') + '<div class="bento">' + tiles + '</div></div>']);
    }

    function row(box, title, lines, href, out) {
      return '<li><a href="' + esc(href) + '"' + (out ? ' target="_blank" rel="noopener"' : '') + '>' + box + '<span><b>' + esc(title) + '</b>' +
        lines.filter(Boolean).map(function (l) { return '<small>' + esc(l).replace(/(.)@/, '$1<wbr>@') + '</small>'; }).join('') + '</span>' + svg('u-arrow') + '</a></li>';
    }
    var rows = (email ? row('<span class="app" style="background:linear-gradient(#3fb0ff,#0a6cf0)">' + svg('u-mail') + '</span>', 'E-posta', [email], 'mailto:' + email) : '') +
      social.map(function (s) { return row(app(s.platform), ICONS[icon(s.platform)].label, [str(s.handle), str(s.note)], safeUrl(s.url), true); }).join('');
    secs.push(['iletisim', 'İletişim', 'contact', 'sky', '<svg class="wall" aria-hidden="true"><use href="#wall"/></svg>' + front('shore', SHORE) + '<div class="wrap"><div>' +
      '<p class="brow" lang="de">' + DE.iletisim + '</p><h2>' + esc(str(c.contactTitle) || 'Bana yaz.') + '</h2>' +
      (str(c.contactText) ? '<p class="text">' + esc(str(c.contactText)) + '</p>' : '') +
      (email ? '<div class="cta"><a class="btn" href="mailto:' + esc(email) + '">' + svg('u-mail') + 'E-posta gönder</a>' +
        '<button class="btn line" type="button" id="copy">' + svg('u-copy') + 'Adresi kopyala</button></div><p class="status" id="copy-status" aria-live="polite"></p>' : '') + '</div>' +
      (rows ? '<ul class="links glass" role="list">' + rows + '</ul>' : '') + '</div>']);

    // Açılış
    var alt = esc(name) + ' portre fotoğrafı', hasCv = secs.some(function (s) { return s[0] === 'ozgecmis'; });
    var bust = cut
      ? '<div class="bust cut"><img src="' + esc(base + 'foto-kesik.webp?v=' + encodeURIComponent(cut.v)) + '" width="' + (Math.round(Number(cut.w)) || 720) + '" height="' + (Math.round(Number(cut.h)) || 822) + '" alt="' + alt + '" fetchpriority="high" decoding="async">' + front('front', CREST) + '</div>'
      : '<div class="bust rect"><img src="' + esc(photo) + '" width="720" height="900" alt="' + alt + '" fetchpriority="high" decoding="async">' + front('front', CREST) + '</div>';
    var wds = '';
    if (exp[0]) {
      var k0 = pick(JOBS, str(exp[0].title) + ' ' + str(exp[0].org));
      wds += '<figure><a class="wd glass" href="#ozgecmis"><span class="sq" style="--c:' + k0[2] + '">' + svg('u-' + k0[1]) + '</span><b>' + esc(exp[0].title || exp[0].org) + '</b>' +
        (exp[0].title && exp[0].org ? '<small>' + esc(exp[0].org) + '</small>' : '') + '</a><figcaption>' + (NOW.test(str(exp[0].when)) ? 'Şu an' : 'Son deneyim') + '</figcaption></figure>';
    }
    if (social.length) {
      wds += '<figure><div class="wd dock glass">' + social.slice(0, 4).map(function (s) {
        return '<a href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener" aria-label="' + esc(ICONS[icon(s.platform)].label + (s.handle ? ': ' + s.handle : '')) + '">' + app(s.platform) + '</a>';
      }).join('') + '</div><figcaption>Sosyal medya</figcaption></figure>';
    }

    var defs = WALL + EA;
    var icons = {};
    social.forEach(function (s) { icons[icon(s.platform)] = 1; });
    Object.keys(icons).forEach(function (k) { defs += '<symbol id="i-' + k + '" viewBox="0 0 24 24"><path fill="currentColor" d="' + ICONS[k].d + '"/></symbol>'; });
    var body = secs.map(function (s) {
      return '<section class="sec ' + s[2] + '" id="' + s[0] + '" data-tone="' + s[3] + '" aria-label="' + esc(s[1]) + '">' + s[4] + '</section>';
    }).join('\n\n');
    var hero = '<header class="hero" id="top" data-tone="sky" style="--c:' + wide(name).toFixed(2) + ';--m:' + Math.max(wide(first), wide(rest), 1).toFixed(2) + '">' +
      '<svg class="wall" aria-hidden="true"><use href="#wall"/></svg>' + (loc ? '<p class="place">' + esc(loc) + '</p>' : '') +
      '<h1 class="name"><span>' + esc(first) + '</span>' + (rest ? ' <span>' + esc(rest) + '</span>' : '') + '</h1>' + bust +
      '<div class="intro">' + (intro ? '<p class="lede">' + esc(intro) + '</p>' : '') +
      '<div class="cta"><a class="btn" href="#iletisim">Bana yaz</a>' + (hasCv ? '<a class="btn line" href="#ozgecmis">Özgeçmişim</a>' : '') + '</div></div>' +
      (wds ? '<div class="wds">' + wds + '</div>' : '') + '</header>';
    var bar = '<div class="bar"><a class="home round glass" href="#top" aria-label="' + esc(name) + ', başa dön">' + svg('ea', '') + '</a>' +
      '<nav class="tabs glass" aria-label="Bölümler"><i class="lens"></i>' + secs.map(function (s) { return '<a href="#' + s[0] + '">' + esc(s[1]) + '</a>'; }).join('') + '</nav>' +
      '<div class="side"><button class="round glass" type="button" id="tema" aria-label="Siyah tema" title="Siyah tema" aria-pressed="false">' + svg('u-moon') + svg('u-sun') + '</button>' +
      '<a class="btn" href="#iletisim">Bana yaz</a></div></div>';
    var html = bar + '\n\n' + hero + '\n\n<main>\n' + body + '\n</main>';
    // Yalnızca sayfada geçen çizgi simgeler eklenir.
    Object.keys(UI).forEach(function (k) {
      if (html.indexOf('#u-' + k + '"') > 0) defs += '<symbol id="u-' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="inherit" stroke-linecap="round" stroke-linejoin="round">' + UI[k] + '</symbol>';
    });
    var script = '(' + page.toString() + ')(' + JSON.stringify(email).replace(/</g, '\\u003c') + ');';
    var greet = langs.map(function (l) { return langInfo(l).hi; }).join('').split('').filter(function (x, i, all) { return all.indexOf(x) === i; }).sort().join('');

    return '<!DOCTYPE html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
      '<title>' + esc(name) + '</title>\n' +
      '<meta name="claude:search" content="Kişisel tanıtım ve özgeçmiş sayfası, Apple tarzı tasarım, açık ve siyah tema. Mavi dalgalı duvar kâğıdının önünde dev isim ve portre, üstte yüzen cam menü var. Altında Hakkımda, Özgeçmiş, Yetenekler ve İletişim bölümleri gelir: dil seviyeleri halka grafik, belgeler cüzdan kartı, sosyal medya hesapları liste olarak görünür. Kişisel web sitesi, CV ve portfolyo sayfası.">\n' +
      '<!-- Bu sayfa render.js ile content.json dosyasından üretilir. Elle düzenleme; admin panelini kullan. -->\n' +
      (intro ? '<meta name="description" content="' + esc(intro) + '">\n' : '') +
      '<meta name="theme-color" content="#0758d6">\n' +
      '<meta property="og:type" content="website">\n' +
      '<meta property="og:title" content="' + esc(name) + '">\n' +
      (intro ? '<meta property="og:description" content="' + esc(intro) + '">\n' : '') +
      (domain ? '<meta property="og:url" content="https://' + esc(domain) + '/">\n<meta property="og:image" content="https://' + esc(domain) + '/foto.jpg">\n' : '') +
      '<link rel="icon" href="' + FAVICON + '">\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&amp;display=swap">\n' +
      (greet ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playwrite+DE+SAS:wght@400&amp;text=' + encodeURIComponent(greet) + '&amp;display=swap">\n' : '') +
      // Kayıtlı tema sayfa çizilmeden uygulanır; yoksa açık tema bir an görünürdü.
      '<script>(function (r) { r.className += " js"; try { var t = localStorage.getItem("tema"); if (t === "dark" || t === "light") r.setAttribute("data-theme", t); } catch (e) {} })(document.documentElement);</script>\n' +
      '<style>' + CSS + '</style>\n</head>\n<body>\n\n' +
      '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + defs + '</defs></svg>\n\n' +
      html + '\n\n' +
      '<footer class="foot"><div class="wrap"><span class="me">' + svg('ea', '') + '<span>© <span id="year">' + new Date().getFullYear() + '</span> ' + esc(name) + '</span></span>' +
      (credit ? '<span class="by">' + esc(credit) + '</span>' : '') + '<a href="#top">Başa dön ↑</a></div></footer>\n\n' +
      '<script>\n' + script + '\n</script>\n</body>\n</html>\n';
  }

  var api = { renderSite: renderSite, ICONS: ICONS, LEVELS: LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SiteRender = api;
})(this);
