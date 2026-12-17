// Maintenance mode: while MAINTENANCE_MODE is on, every public page returns one
// bilingual holding page with a 503 status, so search engines keep the existing
// index and come back later. Admin, the API and static files keep working.

const DEFAULT_RETRY_AFTER_SECONDS = 172800; // 2 days

export function isMaintenanceOn(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? '').trim());
}

export function shouldServeMaintenance(pathname) {
  if (pathname === '/admin' || pathname === '/admin.html') return false;
  if (pathname === '/api' || pathname.startsWith('/api/')) return false;
  const lastSegment = pathname.split('/').pop();
  const extension = lastSegment.includes('.') ? lastSegment.split('.').pop().toLowerCase() : '';
  // Pages have no extension or end in .html; everything else is a static file.
  return extension === '' || extension === 'html';
}

export function retryAfterSeconds(value) {
  const seconds = Number.parseInt(value, 10);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_SECONDS;
}

export function maintenanceResponse({ method = 'GET', retryAfter } = {}) {
  return new Response(method === 'HEAD' ? null : maintenanceHtml, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Retry-After': String(retryAfterSeconds(retryAfter)),
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex'
    }
  });
}

export const maintenanceHtml = `<!doctype html>
<html lang="en-AU" data-language="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Back shortly | Academy One</title>
  <link rel="icon" href="/assets/academy-one-crest.png">
  <script>
    (()=>{
      let language;
      try{language=localStorage.getItem('academy-one-language');}catch{}
      if(language!=='zh'&&language!=='en'){
        const systemLanguage=navigator.languages?.[0]||navigator.language||'en';
        language=/^zh(?:-|$)/i.test(systemLanguage)?'zh':'en';
      }
      document.documentElement.lang=language==='zh'?'zh-Hans-AU':'en-AU';
      document.documentElement.dataset.language=language;
    })();
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Libre+Baskerville:wght@400;700&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@500;700&display=swap" rel="stylesheet">
  <style>
    html[data-language="en"] [data-copy="zh"],html[data-language="zh"] [data-copy="en"]{display:none}
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;background:#FFFCF7;color:#2B2422;font-family:Figtree,'Noto Sans SC',system-ui,sans-serif}
    header{display:flex;align-items:center;justify-content:space-between;width:min(1080px,calc(100% - 40px));margin:0 auto;padding:22px 0}
    .brand{display:flex;align-items:center;gap:12px;color:inherit;text-decoration:none}
    .brand img{height:48px;width:auto}
    .brand strong{display:block;font:700 19px/1.1 'Libre Baskerville',Georgia,serif}
    .brand small{display:block;margin-top:3px;font-size:8px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#6B615C}
    .language-switch{border:1px solid #E3DAD0;border-radius:999px;background:transparent;color:inherit;padding:8px 16px;font:600 14px Figtree,'Noto Sans SC',sans-serif;cursor:pointer}
    .language-switch:hover{border-color:#9C2A2B;color:#9C2A2B}
    main{flex:1;display:flex;align-items:center;width:min(1080px,calc(100% - 40px));margin:0 auto;padding:6vh 0 10vh}
    .copy{max-width:640px;animation:arrive .7s cubic-bezier(.2,.8,.2,1) both}
    .eyebrow{margin:0 0 18px;color:#9C2A2B;font-size:12px;font-weight:800;letter-spacing:.17em;text-transform:uppercase}
    h1{margin:0;font:400 clamp(40px,6vw,72px)/1.06 'Libre Baskerville','Noto Serif SC',Georgia,serif;letter-spacing:-.04em;text-wrap:balance}
    html[lang^="zh"] h1{letter-spacing:-.02em}
    .lede{margin:24px 0 0;max-width:34em;color:#5C534E;font-size:18px;line-height:1.75}
    .contact{display:grid;gap:14px;margin:36px 0 0;padding:24px 26px;background:#F3EBE1;border-radius:12px}
    .contact p{margin:0;font-size:15px;line-height:1.6;color:#5C534E}
    .contact strong{display:block;margin-bottom:2px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#2B2422}
    .contact a{color:#9C2A2B;font-weight:600;text-decoration-color:rgba(156,42,43,.35);text-underline-offset:3px}
    @keyframes arrive{from{opacity:0;transform:translateY(20px)}}
    @media(prefers-reduced-motion:reduce){.copy{animation:none}}
    @media(max-width:600px){.brand img{height:40px}.lede{font-size:16px}.contact{padding:20px}}
  </style>
</head>
<body>
  <header>
    <span class="brand">
      <img src="/assets/academy-one-crest.png" alt="">
      <span><strong>Academy One</strong><small>Private Tuition</small></span>
    </span>
    <button class="language-switch" type="button" aria-label="Switch language">
      <span data-copy="en">中文</span><span data-copy="zh">EN</span>
    </button>
  </header>
  <main>
    <div class="copy">
      <p class="eyebrow"><span data-copy="en">Scheduled maintenance</span><span data-copy="zh">网站维护中</span></p>
      <h1><span data-copy="en">We'll be back shortly.</span><span data-copy="zh">网站正在更新，很快回来。</span></h1>
      <p class="lede"><span data-copy="en">Our website is being updated for the new year. Lessons and enrolments continue as usual, so please get in touch directly in the meantime.</span><span data-copy="zh">我们正在为新学年更新网站。课程与报名照常进行，期间如有需要请直接联系我们。</span></p>
      <div class="contact">
        <p><strong><span data-copy="en">Email</span><span data-copy="zh">邮箱</span></strong><a href="mailto:operations@academyone.com.au">operations@academyone.com.au</a></p>
        <p><strong><span data-copy="en">Phone</span><span data-copy="zh">电话</span></strong><a href="tel:+61486017931">0486 017 931</a></p>
        <p><strong><span data-copy="en">Visit</span><span data-copy="zh">地址</span></strong>Suite 1, Level 11, 815 Pacific Highway, Chatswood NSW 2067</p>
      </div>
    </div>
  </main>
  <script>
    document.querySelector('.language-switch').addEventListener('click',()=>{
      const language=document.documentElement.dataset.language==='zh'?'en':'zh';
      document.documentElement.dataset.language=language;
      document.documentElement.lang=language==='zh'?'zh-Hans-AU':'en-AU';
      try{localStorage.setItem('academy-one-language',language);}catch{}
    });
  </script>
</body>
</html>
`;
