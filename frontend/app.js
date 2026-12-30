/* KrishiBharat All-India — Pure Vanilla JS Frontend connected to Python FastAPI ML & SQLite Backend */
const API_BASE =
  window.location.port === '8010' ? '/api' : 'http://127.0.0.1:8010/api';

const STATE = {
  user: null,
  lang: localStorage.getItem('krishibharat_lang') || 'en',
  theme: localStorage.getItem('krishibharat_theme') || 'default',
  textSize: parseInt(localStorage.getItem('krishibharat_textsize') || '16', 10),
  font: localStorage.getItem('krishibharat_font') || 'Inter',
  glassCursorGlow: localStorage.getItem('krishibharat_glass_glow') !== 'false',
  glassTint: localStorage.getItem('krishibharat_glass_tint') || 'aurora',
  smokePalette: localStorage.getItem('krishibharat_smoke_palette') || 'cyber',
  leavesPalette: localStorage.getItem('krishibharat_leaves_palette') || 'emerald',
  authMode: 'login',
  states: [],
  stateDistricts: {},
  yieldStates: [],
  yieldCrops: [],
  yieldSeasons: [],
  selectedState: 'Punjab',
  selectedDistrict: 'Ludhiana',
  districtProfile: null,
  cropTrendView: 'current',
  weather: null,
  farmData: null,
  farmTasks: [],
  health: null,
  activeSimTab: 'planning',
  simCharts: {},
  marketChart: null,
  commGroup: null,
  commType: '',
  pestTimeline: [],
  pestDayIdx: 10,
  pestTimer: null,
  editingProfile: false,
  mapShape: 'orbit',
  mapZoom: 1,
  mapPan: { x: 0, y: 0 },
  mapEnlarged: false,
  bannerWeatherIdx: 0,
};

const SPEECH_LANGS = {
  en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', mr: 'mr-IN', ta: 'ta-IN', te: 'te-IN', pa: 'pa-IN',
  bn: 'bn-IN', gu: 'gu-IN', ml: 'ml-IN', or: 'or-IN',
};

const FONT_OPTIONS = [
  { id: 'Inter', label: 'Inter', sample: 'Clean Modern UI', css: "'Inter', system-ui, sans-serif", heading: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta', sample: 'Geometric SaaS', css: "'Plus Jakarta Sans', system-ui, sans-serif", heading: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { id: 'Poppins', label: 'Poppins', sample: 'Friendly Rounded', css: "'Poppins', system-ui, sans-serif", heading: "'Poppins', system-ui, sans-serif" },
  { id: 'Roboto', label: 'Roboto', sample: 'Classic Android', css: "'Roboto', system-ui, sans-serif", heading: "'Roboto', system-ui, sans-serif" },
  { id: 'Space Grotesk', label: 'Space Grotesk', sample: 'Tech Editorial', css: "'Space Grotesk', system-ui, sans-serif", heading: "'Space Grotesk', system-ui, sans-serif" },
  { id: 'Outfit', label: 'Outfit', sample: 'Crisp Minimal', css: "'Outfit', system-ui, sans-serif", heading: "'Outfit', system-ui, sans-serif" },
  { id: 'Merriweather', label: 'Merriweather', sample: 'Classic Serif', css: "'Merriweather', Georgia, serif", heading: "'Merriweather', Georgia, serif" },
  { id: 'JetBrains Mono', label: 'JetBrains Mono', sample: 'Developer Mono', css: "'JetBrains Mono', monospace", heading: "'JetBrains Mono', monospace" },
];

const I18N = {
  en: { navDashboard: 'Dashboard', navAi: 'AI Tools', navSim: 'Simulators', navComm: 'Community', rec: 'Recommend Crops', scan: 'Scan Leaf Disease', sim: 'Interactive Simulators', pdf: 'Download Farm PDF', alerts: '⚠️ Weather-Aware Field Alerts', fc: '🌤️ 5-Day Local Forecast', cal: '📅 Smart Crop Task Calendar', prof: '🌿 My Farm Profile (SQLite)', plots: '🌾 Active Crop Plots', listen: '🔊 Listen' },
  hi: { navDashboard: 'डैशबोर्ड', navAi: 'AI उपकरण', navSim: 'सिम्युलेटर', navComm: 'किसान समुदाय', rec: 'फसल सुझाव', scan: 'पत्ती रोग जांच', sim: 'फार्म सिम्युलेटर', pdf: '📄 फार्म PDF डाउनलोड', alerts: '⚠️ मौसम अलर्ट', fc: '🌤️ 5-दिन मौसम पूर्वानुमान', cal: '📅 फसल कार्य कैलेंडर', prof: '🌿 मेरी खेत प्रोफ़ाइल', plots: '🌾 सक्रिय फसल प्लॉट', listen: '🔊 सुनें' },
  kn: { navDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', navAi: 'AI ಸಾಧನಗಳು', navSim: 'ಸಿಮ್ಯುಲೇಟರ್', navComm: 'ರೈತ ಸಮುದಾಯ', rec: 'ಬೆಳೆ ಸಲಹೆ', scan: 'ಎಲೆ ರೋಗ ಪತ್ತೆ', sim: 'ಕೃಷಿ ಸಿಮ್ಯುಲೇಟರ್', pdf: '📄 ಫಾರ್ಮ್ PDF', alerts: '⚠️ ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ', fc: '🌤️ 5-ದಿನದ ಮುನ್ಸೂಚನೆ', cal: '📅 ಬೆಳೆ ಕಾರ್ಯ ಕ್ಯಾಲೆಂಡರ್', prof: '🌿 ನನ್ನ ಜಮೀನು', plots: '🌾 ಸಕ್ರಿಯ ಬೆಳೆ ಪ್ಲಾಟ್‌ಗಳು', listen: '🔊 ಕೇಳಿಸಿ' },
  mr: { navDashboard: 'डॅशबोर्ड', navAi: 'AI साधने', navSim: 'सिम्युलेटर', navComm: 'शेतकरी समुदाय', rec: 'पीक शिफारस', scan: 'पान रोग तपासणी', sim: 'शेत सिम्युलेटर', pdf: '📄 फार्म PDF', alerts: '⚠️ हवामान सूचना', fc: '🌤️ 5-दिवस हवामान', cal: '📅 पीक कार्य कॅलेंडर', prof: '🌿 माझे शेत', plots: '🌾 सक्रिय पीक प्लॉट', listen: '🔊 ऐका' },
  ta: { navDashboard: 'முகப்பு', navAi: 'AI கருவிகள்', navSim: 'சிமுலேட்டர்', navComm: 'விவசாயிகள் சமூகம்', rec: 'பயிர் பரிந்துரை', scan: 'இலை நோய் கண்டறிதல்', sim: 'பண்ணை சிமுலேட்டர்', pdf: '📄 பண்ணை PDF', alerts: '⚠️ வானிலை எச்சரிக்கை', fc: '🌤️ 5-நாள் வானிலை', cal: '📅 பயிர் பணி அட்டவணை', prof: '🌿 என் பண்ணை', plots: '🌾 செயலில் உள்ள பயிர்கள்', listen: '🔊 கேளுங்கள்' },
  te: { navDashboard: 'డ్యాష్‌ಬోర్డ్', navAi: 'AI సాధనాలు', navSim: 'సిమ్యులేటర్', navComm: 'రైతు కమ్యూనిటీ', rec: 'పంట సూచనలు', scan: 'ఆకు వ్యాధి తనిఖీ', sim: 'ఫార్మ్ సిమ్యులేటర్', pdf: '📄 ఫార్మ్ PDF', alerts: '⚠️ వాతావరణ హెచ్చరికలు', fc: '🌤️ 5-రోజుల వాతావరణం', cal: '📅 పంట పనుల క్యಾಲెಂಡర్', prof: '🌿 నా పొలం', plots: '🌾 ప్రస్తుత పంటలు', listen: '🔊 వినండి' },
  pa: { navDashboard: 'ਡੈਸ਼ਬੋਰਡ', navAi: 'AI ਟੂਲ', navSim: 'ਸਿਮੂਲੇਟਰ', navComm: 'ਕਿਸਾਨ ਕਮਿਊਨਿਟੀ', rec: 'ਫ਼ਸਲ ਸੁਝਾਅ', scan: 'ਪੱਤਾ ਰੋਗ ਜਾਂਚ', sim: 'ਫਾਰਮ ਸਿਮੂਲੇਟਰ', pdf: '📄 ਫਾਰਮ PDF', alerts: '⚠️ ਮੌਸਮ ਚੇਤਾਵਨੀਆਂ', fc: '🌤️ 5-ਦਿਨ ਮੌਸਮ', cal: '📅 ਫ਼ਸਲ ਕੰਮ ਕੈਲੰਡਰ', prof: '🌿 ਮੇਰਾ ਖੇਤ', plots: '🌾 ਸਰਗਰਮ ਪਲਾਟ', listen: '🔊 ਸੁਣੋ' },
  bn: { navDashboard: 'ড্যাশবোর্ড', navAi: 'AI টুলস', navSim: 'সিমুলেটর', navComm: 'কৃষক সমাজ', rec: 'ফসল পরামর্শ', scan: 'পাতার রোগ নির্ণয়', sim: 'ফার্ম সিমুলেটর', pdf: '📄 ফার্ম PDF', alerts: '⚠️ আবহাওয়া সতর্কতা', fc: '🌤️ ৫-দিনের পূর্বাভাস', cal: '📅 ফসল কাজের ক্যালেন্ডার', prof: '🌿 আমার খামার', plots: '🌾 সক্রিয় জমি', listen: '🔊 শুনুন' },
  gu: { navDashboard: 'ડેશબોર્ડ', navAi: 'AI સાધનો', navSim: 'સિમ્યુલેટર', navComm: 'ખેડૂત સમુદાય', rec: 'પાક ભલામણ', scan: 'પાન રોગ તપાસ', sim: 'ફાર્મ સિમ્યુલેટર', pdf: '📄 ફાર્મ PDF', alerts: '⚠️ હવામાન ચેતવણી', fc: '🌤️ 5-દિવસની આગાહી', cal: '📅 પાક કાર્ય કેલેન્ડર', prof: '🌿 મારું ખેતર', plots: '🌾 સક્રિય પ્લોટ', listen: '🔊 સાંભળો' },
  ml: { navDashboard: 'ഡാഷ്‌ബോർഡ്', navAi: 'AI ഉപകരണങ്ങൾ', navSim: 'സിമുലേറ്ററുകൾ', navComm: 'കർഷക സമൂഹം', rec: 'വിള നിർദ്ദേശം', scan: 'ഇല രോഗ പരിശോധന', sim: 'ഫാം സിമുലേറ്റർ', pdf: '📄 ഫാം PDF', alerts: '⚠️ കാലാവസ്ഥ മുന്നറിയിപ്പ്', fc: '🌤️ 5-ദിവസത്തെ പ്രവചനം', cal: '📅 വിള കലണ്ടർ', prof: '🌿 എന്റെ കൃഷിയിടം', plots: '🌾 സജീവ പ്ലോട്ടുകൾ', listen: '🔊 കേൾക്കുക' },
  or: { navDashboard: 'ଡ୍ୟାସବୋର୍ଡ', navAi: 'AI ଉପକରଣ', navSim: 'ସିମୁଲେଟର', navComm: 'କୃଷକ ସମାଜ', rec: 'ଫସଲ ପରାମର୍ଶ', scan: 'ପତ୍ର ରୋଗ ପରୀକ୍ଷା', sim: 'ଫାର୍ମ ସିମୁଲେଟର', pdf: '📄 ଫାର୍ମ PDF', alerts: '⚠️ ପାଣିପାଗ ସତର୍କତା', fc: '🌤️ 5-ଦିନର ପୂର୍ବାନୁମାନ', cal: '📅 ଫସଲ କ୍ୟାଲେଣ୍ଡର', prof: '🌿 ମୋ କ୍ଷେତ', plots: '🌾 ସକ୍ରିୟ ପ୍ଲଟ୍', listen: '🔊 ଶୁଣନ୍ତୁ' },
};

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try { const e = await res.json(); msg = e.detail || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderReportsHtml(reports = []) {
  if (!reports || !reports.length) return '';
  return `
    <div class="reports-box">
      <strong>📚 Verified Official Reports &amp; Articles Used</strong>
      <div class="reports-grid">
        ${reports.map((r) => `
          <a href="${esc(r.url)}" target="_blank" rel="noreferrer" class="news-item">
            <div><strong>${esc(r.title)}</strong><div class="muted-xs">${esc(r.org)}</div></div>
            <span>↗</span>
          </a>`).join('')}
      </div>
    </div>`;
}

// ---------------- INIT & AUTH ----------------
function applyTheme(theme) {
  const valid = ['default', 'dark', 'green', 'leaves', 'glass', 'live'];
  const t = valid.includes(theme) ? theme : 'default';
  STATE.theme = t;
  document.documentElement.setAttribute('data-theme', t);
  const s2 = document.getElementById('login-theme-select');
  if (s2) s2.value = t;
  document.querySelectorAll('.theme-card[data-theme-opt]').forEach((c) => c.classList.toggle('active', c.dataset.themeOpt === t));
  const glowOpt = document.getElementById('glass-glow-option');
  if (glowOpt) glowOpt.classList.toggle('hidden', t !== 'glass' && t !== 'live' && t !== 'leaves');
  const tintSec = document.getElementById('glass-tint-section');
  if (tintSec) tintSec.classList.toggle('hidden', t !== 'glass');
  const smokeSec = document.getElementById('live-smoke-section');
  if (smokeSec) smokeSec.classList.toggle('hidden', t !== 'live');
  const leavesSec = document.getElementById('live-leaves-section');
  if (leavesSec) leavesSec.classList.toggle('hidden', t !== 'leaves');
  applyGlassTint(STATE.glassTint);
  applySmokePalette(STATE.smokePalette);
  applyLeavesPalette(STATE.leavesPalette);
  updateGlassGlowVisibility();
  updateLiveSmokeState();
  updateLiveLeavesState();
  if (typeof Chart !== 'undefined') {
    const isLight = t === 'default';
    Chart.defaults.color = isLight ? '#475569' : (t === 'glass' ? 'rgba(255,255,255,0.82)' : '#94a3b8');
    Chart.defaults.borderColor = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.14)';
    [STATE.marketChart, ...Object.values(STATE.simCharts || {})].forEach((ch) => { if (ch) ch.update(); });
  }
}

function updateGlassGlowVisibility() {
  const glow = document.getElementById('glass-cursor-glow');
  if (!glow) return;
  glow.style.opacity = ((STATE.theme === 'glass' || STATE.theme === 'live' || STATE.theme === 'leaves') && STATE.glassCursorGlow) ? '1' : '0';
}

function toggleGlassCursorGlow(enabled) {
  STATE.glassCursorGlow = !!enabled;
  localStorage.setItem('krishibharat_glass_glow', STATE.glassCursorGlow ? 'true' : 'false');
  updateGlassGlowVisibility();
}

function applyGlassTint(tint) {
  const valid = ['aurora', 'plain', 'dark-tint', 'ocean', 'emerald', 'sunset'];
  const gt = valid.includes(tint) ? tint : 'aurora';
  STATE.glassTint = gt;
  document.documentElement.setAttribute('data-glass-tint', gt);
  document.querySelectorAll('#glass-tint-grid .theme-card').forEach((c) => c.classList.toggle('active', c.dataset.tint === gt));
}

function setGlassTint(tint) {
  localStorage.setItem('krishibharat_glass_tint', tint);
  applyGlassTint(tint);
  showToast(`Glass style: ${tint}`, 'info');
}

function setTextSize(px) {
  const size = Math.min(20, Math.max(13, parseInt(px, 10) || 16));
  STATE.textSize = size;
  localStorage.setItem('krishibharat_textsize', String(size));
  document.documentElement.style.fontSize = `${size}px`;
  const r = document.getElementById('text-size-range');
  const l = document.getElementById('text-size-lbl');
  if (r) r.value = size;
  if (l) l.textContent = `${size}px (${Math.round((size / 16) * 100)}%)`;
}

function adjustTextSize(delta) {
  setTextSize(STATE.textSize + delta);
}

function applyFont(fontId) {
  const f = FONT_OPTIONS.find((x) => x.id === fontId) || FONT_OPTIONS[0];
  STATE.font = f.id;
  localStorage.setItem('krishibharat_font', f.id);
  document.documentElement.style.setProperty('--font-body', f.css);
  document.documentElement.style.setProperty('--font-heading', f.heading);
  document.querySelectorAll('.font-opt').forEach((b) => b.classList.toggle('active', b.dataset.font === f.id));
}

function renderFontOptions() {
  const grid = document.getElementById('font-options-grid');
  if (!grid) return;
  grid.innerHTML = FONT_OPTIONS.map((f) => `
    <button type="button" class="font-opt ${STATE.font === f.id ? 'active' : ''}" data-font="${esc(f.id)}" onclick="applyFont('${esc(f.id)}')" style="font-family:${f.css}">
      <div class="font-opt-name">${esc(f.label)}</div>
      <div class="font-opt-sample">${esc(f.sample)}</div>
    </button>`).join('');
}

function changeTheme(theme) {
  localStorage.setItem('krishibharat_theme', theme);
  applyTheme(theme);
  showToast(`Theme switched to ${theme}`, 'info');
}

function initGlassCursorGlow() {
  const glow = document.getElementById('glass-cursor-glow');
  if (!glow || glow.dataset.bound) return;
  glow.dataset.bound = '1';
  let tx = window.innerWidth * 0.5, ty = window.innerHeight * 0.4;
  let cx = tx, cy = ty;
  let rafId = null;

  const tick = () => {
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;
    glow.style.setProperty('--cx', `${cx.toFixed(1)}px`);
    glow.style.setProperty('--cy', `${cy.toFixed(1)}px`);
    document.documentElement.style.setProperty('--cx', `${cx.toFixed(1)}px`);
    document.documentElement.style.setProperty('--cy', `${cy.toFixed(1)}px`);
    if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  window.addEventListener('pointermove', (e) => {
    if ((STATE.theme !== 'glass' && STATE.theme !== 'live' && STATE.theme !== 'leaves') || !STATE.glassCursorGlow) return;
    tx = e.clientX;
    ty = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(tick);
  }, { passive: true });
}

const SMOKE_PALETTES = {
  cyber: ['rgba(79, 70, 229, 0.48)', 'rgba(6, 182, 212, 0.46)', 'rgba(56, 189, 248, 0.44)', 'rgba(99, 102, 241, 0.42)'],
  emerald: ['rgba(5, 150, 105, 0.48)', 'rgba(16, 185, 129, 0.44)', 'rgba(45, 212, 191, 0.42)', 'rgba(20, 184, 166, 0.40)'],
  crimson: ['rgba(225, 29, 72, 0.46)', 'rgba(244, 63, 94, 0.44)', 'rgba(245, 158, 11, 0.40)', 'rgba(251, 113, 133, 0.38)'],
  violet: ['rgba(124, 58, 237, 0.48)', 'rgba(139, 92, 246, 0.45)', 'rgba(168, 85, 247, 0.44)', 'rgba(192, 132, 252, 0.36)'],
  silver: ['rgba(148, 163, 184, 0.34)', 'rgba(203, 213, 225, 0.28)', 'rgba(100, 116, 139, 0.36)', 'rgba(226, 232, 240, 0.24)'],
  multi: [
    'rgba(99, 102, 241, 0.50)', 'rgba(6, 182, 212, 0.48)', 'rgba(236, 72, 153, 0.46)',
    'rgba(16, 185, 129, 0.44)', 'rgba(245, 158, 11, 0.40)', 'rgba(139, 92, 246, 0.48)',
  ],
};

function applySmokePalette(pal) {
  const key = SMOKE_PALETTES[pal] ? pal : 'cyber';
  STATE.smokePalette = key;
  document.querySelectorAll('#live-smoke-grid .theme-card').forEach((c) => c.classList.toggle('active', c.dataset.smoke === key));
  const colors = SMOKE_PALETTES[key];
  LIVE_SMOKE.blobs.forEach((b, i) => { b.color = colors[i % colors.length]; });
}

function setSmokePalette(pal) {
  localStorage.setItem('krishibharat_smoke_palette', pal);
  applySmokePalette(pal);
  showToast(`Smoke color: ${pal}`, 'info');
}

const LIVE_SMOKE = { raf: null, mx: -9999, my: -9999, scrollY: 0, scrollVel: 0, blobs: [] };

function updateLiveSmokeState() {
  const canvas = document.getElementById('live-smoke-canvas');
  if (!canvas) return;
  if (STATE.theme !== 'live') {
    if (LIVE_SMOKE.raf) { cancelAnimationFrame(LIVE_SMOKE.raf); LIVE_SMOKE.raf = null; }
    return;
  }
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  if (!canvas.dataset.bound) {
    canvas.dataset.bound = '1';
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      LIVE_SMOKE.mx = e.clientX;
      LIVE_SMOKE.my = e.clientY;
    }, { passive: true });
    window.addEventListener('pointerleave', () => {
      LIVE_SMOKE.mx = -9999;
      LIVE_SMOKE.my = -9999;
    });

    const palette = SMOKE_PALETTES[STATE.smokePalette] || SMOKE_PALETTES.cyber;
    LIVE_SMOKE.blobs = Array.from({ length: 20 }, (_, i) => {
      const bx = 0.08 + ((i * 37) % 85) / 100;
      const by = 0.08 + ((i * 53) % 85) / 100;
      return {
        bx, by,
        x: window.innerWidth * bx,
        y: window.innerHeight * by,
        vx: 0, vy: 0,
        r: 120 + (i % 5) * 38,
        phase: i * 0.9,
        speed: 0.0007 + (i % 4) * 0.00022,
        swirlDir: i % 2 === 0 ? 1 : -1,
        color: palette[i % palette.length],
      };
    });
  }
  if (!LIVE_SMOKE.raf) {
    const ctx = canvas.getContext('2d');
    const step = (t) => {
      if (STATE.theme !== 'live') { LIVE_SMOKE.raf = null; return; }
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'screen';

      for (const b of LIVE_SMOKE.blobs) {
        const depth = 0.12 + (b.r % 5) * 0.05;
        const scrollShift = -(LIVE_SMOKE.scrollY * depth) % (h * 0.45);
        const homeX = b.bx * w + Math.sin(t * b.speed + b.phase) * (w * 0.11);
        const homeY = b.by * h + Math.cos(t * b.speed * 1.2 + b.phase) * (h * 0.11) + scrollShift;

        // Scroll turbulence impulse
        b.vy -= LIVE_SMOKE.scrollVel * depth * 0.35;
        b.vx += Math.sin(b.phase + LIVE_SMOKE.scrollY * 0.005) * Math.abs(LIVE_SMOKE.scrollVel) * 0.08;

        // Push & swirl smoke AWAY from cursor (never following it)
        const dx = b.x - LIVE_SMOKE.mx;
        const dy = b.y - LIVE_SMOKE.my;
        const dist = Math.hypot(dx, dy);
        const repelRadius = 290;
        if (dist < repelRadius && dist > 1) {
          const strength = Math.pow(1 - dist / repelRadius, 1.4);
          const nx = dx / dist, ny = dy / dist;
          b.vx += nx * strength * 22.0 + (-ny * b.swirlDir) * strength * 10.0;
          b.vy += ny * strength * 22.0 + (nx * b.swirlDir) * strength * 10.0;
        }

        // Elastic drift back toward ambient orbit
        b.vx += (homeX - b.x) * 0.022;
        b.vy += (homeY - b.y) * 0.022;
        b.vx *= 0.86;
        b.vy *= 0.86;
        b.x += b.vx;
        b.y += b.vy;

        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        grad.addColorStop(0, b.color);
        grad.addColorStop(0.45, b.color.replace(/[\d.]+\)$/, '0.20)'));
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      LIVE_SMOKE.scrollVel *= 0.85;
      ctx.globalCompositeOperation = 'source-over';
      LIVE_SMOKE.raf = requestAnimationFrame(step);
    };
    LIVE_SMOKE.raf = requestAnimationFrame(step);
  }
}

const LEAVES_PALETTES = {
  emerald: ['rgba(16, 185, 129, 0.42)', 'rgba(52, 211, 153, 0.36)', 'rgba(132, 204, 22, 0.30)', 'rgba(22, 163, 74, 0.38)', 'rgba(45, 212, 191, 0.30)'],
  autumn: ['rgba(245, 158, 11, 0.44)', 'rgba(234, 88, 12, 0.42)', 'rgba(225, 29, 72, 0.38)', 'rgba(251, 191, 36, 0.36)', 'rgba(180, 83, 9, 0.40)'],
  sakura: ['rgba(244, 114, 182, 0.44)', 'rgba(251, 113, 133, 0.38)', 'rgba(249, 168, 212, 0.40)', 'rgba(236, 72, 153, 0.34)', 'rgba(253, 164, 175, 0.38)'],
  mint: ['rgba(45, 212, 191, 0.42)', 'rgba(56, 189, 248, 0.36)', 'rgba(110, 231, 183, 0.38)', 'rgba(6, 182, 212, 0.34)', 'rgba(20, 184, 166, 0.40)'],
  harvest: ['rgba(234, 179, 8, 0.42)', 'rgba(132, 204, 22, 0.38)', 'rgba(250, 204, 21, 0.34)', 'rgba(101, 163, 13, 0.40)', 'rgba(217, 119, 6, 0.36)'],
  mystic: ['rgba(139, 92, 246, 0.42)', 'rgba(16, 185, 129, 0.38)', 'rgba(45, 212, 191, 0.36)', 'rgba(168, 85, 247, 0.38)', 'rgba(52, 211, 153, 0.34)'],
};

function applyLeavesPalette(pal) {
  const key = LEAVES_PALETTES[pal] ? pal : 'emerald';
  STATE.leavesPalette = key;
  document.querySelectorAll('#live-leaves-grid .theme-card').forEach((c) => c.classList.toggle('active', c.dataset.leaves === key));
  const colors = LEAVES_PALETTES[key];
  LIVE_LEAVES.stems.forEach((st, i) => { st.color = colors[i % colors.length]; });
  LIVE_LEAVES.items.forEach((lf, i) => { lf.color = colors[i % colors.length]; });
}

function setLeavesPalette(pal) {
  localStorage.setItem('krishibharat_leaves_palette', pal);
  applyLeavesPalette(pal);
  showToast(`Leaves palette: ${pal}`, 'info');
}

const LIVE_LEAVES = { raf: null, items: [], stems: [], mx: -9999, my: -9999 };

function updateLiveLeavesState() {
  const canvas = document.getElementById('live-leaves-canvas');
  if (!canvas) return;
  if (STATE.theme !== 'leaves') {
    if (LIVE_LEAVES.raf) { cancelAnimationFrame(LIVE_LEAVES.raf); LIVE_LEAVES.raf = null; }
    return;
  }
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  if (!canvas.dataset.bound) {
    canvas.dataset.bound = '1';
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      LIVE_LEAVES.mx = e.clientX;
      LIVE_LEAVES.my = e.clientY;
    }, { passive: true });
    window.addEventListener('pointerleave', () => {
      LIVE_LEAVES.mx = -9999;
      LIVE_LEAVES.my = -9999;
    });

    const leafColors = LEAVES_PALETTES[STATE.leavesPalette] || LEAVES_PALETTES.emerald;
    LIVE_LEAVES.stems = Array.from({ length: 10 }, (_, i) => ({
      xPct: 0.05 + i * 0.105,
      hPct: 0.28 + (i % 3) * 0.14,
      phase: i * 0.85,
      bend: 0,
      color: leafColors[i % leafColors.length],
    }));
    LIVE_LEAVES.items = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      pvx: 0, pvy: 0,
      size: 16 + (i % 5) * 9,
      angle: Math.random() * Math.PI * 2,
      spin: (i % 2 === 0 ? 1 : -1) * (0.005 + (i % 4) * 0.002),
      swirlDir: i % 2 === 0 ? 1 : -1,
      vx: 0.22 + (i % 3) * 0.14,
      vy: 0.35 + (i % 4) * 0.16,
      phase: i * 0.7,
      color: leafColors[i % leafColors.length],
    }));
  }

  if (!LIVE_LEAVES.raf) {
    const ctx = canvas.getContext('2d');
    const drawLeaf = (x, y, size, angle, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.85, -size * 0.2, 0, size);
      ctx.quadraticCurveTo(-size * 0.85, -size * 0.2, 0, -size);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.85);
      ctx.lineTo(0, size * 0.85);
      ctx.stroke();
      ctx.restore();
    };

    const step = (t) => {
      if (STATE.theme !== 'leaves') { LIVE_LEAVES.raf = null; return; }
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Swaying bottom botanical plant fronds that bend away from cursor & scroll wind
      for (const st of LIVE_LEAVES.stems) {
        const bx = st.xPct * w;
        const tipY = h - st.hPct * h;
        const dx = bx - LIVE_LEAVES.mx;
        const dy = (tipY + h * 0.15) - LIVE_LEAVES.my;
        const dist = Math.hypot(dx, dy);
        const targetBend = (dist < 260 && dist > 1) ? Math.sign(dx || 1) * (1 - dist / 260) * 65 : 0;
        st.bend += (targetBend - st.bend) * 0.1;

        const scrollWind = Math.sin(st.phase + LIVE_SMOKE.scrollY * 0.008) * (Math.abs(LIVE_SMOKE.scrollVel) * 0.7);
        const sway = Math.sin(t * 0.0011 + st.phase) * 26 + st.bend + scrollWind;
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx, h + 10);
        ctx.quadraticCurveTo(bx + sway * 0.4, h - st.hPct * h * 0.5, bx + sway, tipY);
        ctx.stroke();
        drawLeaf(bx + sway * 0.55 - 14, h - st.hPct * h * 0.45, 22, -0.5 + sway * 0.008, st.color);
        drawLeaf(bx + sway * 0.78 + 14, h - st.hPct * h * 0.72, 20, 0.5 + sway * 0.008, st.color);
        drawLeaf(bx + sway, tipY, 26, sway * 0.01, st.color);
      }

      // Drifting leaves with smoke-like cursor repel + swirl physics
      for (const lf of LIVE_LEAVES.items) {
        const dx = lf.x - LIVE_LEAVES.mx;
        const dy = lf.y - LIVE_LEAVES.my;
        const dist = Math.hypot(dx, dy);
        const repelRadius = 250;
        if (dist < repelRadius && dist > 1) {
          const strength = Math.pow(1 - dist / repelRadius, 1.4);
          const nx = dx / dist, ny = dy / dist;
          lf.pvx += nx * strength * 4.5 + (-ny * lf.swirlDir) * strength * 2.2;
          lf.pvy += ny * strength * 4.5 + (nx * lf.swirlDir) * strength * 2.2;
          lf.angle += lf.swirlDir * strength * 0.12;
        }
        lf.pvx *= 0.90;
        lf.pvy *= 0.90;
        lf.x += lf.vx + lf.pvx + Math.sin(t * 0.001 + lf.phase) * 0.35 + LIVE_SMOKE.scrollVel * 0.06 * lf.swirlDir;
        lf.y += lf.vy + lf.pvy - LIVE_SMOKE.scrollVel * 0.22;
        lf.angle += lf.spin + LIVE_SMOKE.scrollVel * 0.003 * lf.swirlDir;
        if (lf.y > h + 45) { lf.y = -45; lf.x = Math.random() * w; lf.pvx = 0; lf.pvy = 0; }
        if (lf.x > w + 45) lf.x = -45;
        if (lf.x < -45) lf.x = w + 45;
        drawLeaf(lf.x, lf.y, lf.size, lf.angle, lf.color);
      }

      LIVE_SMOKE.scrollVel *= 0.85;
      LIVE_LEAVES.raf = requestAnimationFrame(step);
    };
    LIVE_LEAVES.raf = requestAnimationFrame(step);
  }
}

async function init() {
  applyTheme(STATE.theme);
  setTextSize(STATE.textSize);
  applyFont(STATE.font);
  renderFontOptions();
  const tg = document.getElementById('toggle-glass-glow');
  if (tg) tg.checked = STATE.glassCursorGlow;
  initGlassCursorGlow();
  initUXEnhancements();
  const ls = document.getElementById('lang-select');
  if (ls) ls.value = STATE.lang;
  applyLanguage();

  try {
    const [health, india, bots] = await Promise.all([
      apiFetch('/health'),
      apiFetch('/india/states'),
      apiFetch('/auth/bots'),
    ]);
    STATE.health = health;
    STATE.states = india.states || [];
    STATE.stateDistricts = india.state_districts || {};
    STATE.yieldStates = india.yield_states || [];
    STATE.yieldCrops = india.yield_crops || [];
    STATE.yieldSeasons = india.yield_seasons || [];
    populateStateSelectors();
    renderBotCards(bots.bots || []);
    updateHealthBadges();
  } catch (e) {
    console.error('Backend connection failed:', e);
    document.getElementById('bot-accounts-grid').innerHTML =
      `<div class="alert-box alert-high">Cannot reach Python backend at ${API_BASE}. Run <code>uvicorn app.main:app --port 8000</code> in <code>india/backend</code>.</div>`;
  }

  const saved = localStorage.getItem('krishibharat_user');
  if (saved) {
    try {
      STATE.user = JSON.parse(saved);
      enterApp();
    } catch {}
  }
}

function renderBotCards(bots) {
  const el = document.getElementById('bot-accounts-grid');
  el.innerHTML = bots.map((b) => `
    <button type="button" class="bot-card" onclick="loginBot('${esc(b.email)}')">
      <div class="bot-name"><span>${esc(b.name)} ${b.role === 'kvk_expert' ? '🛡️' : ''}</span><span>→</span></div>
      <div class="bot-meta">📍 ${esc(b.district)}, ${esc(b.state)} • ${b.total_acres} ac (${esc(b.soil_type)})</div>
      <div class="bot-email">${esc(b.email)}</div>
    </button>`).join('');
}

function setAuthMode(mode) {
  STATE.authMode = mode;
  document.getElementById('tab-login').classList.toggle('active', mode === 'login');
  document.getElementById('tab-register').classList.toggle('active', mode === 'register');
  document.getElementById('register-fields').classList.toggle('hidden', mode !== 'register');
  document.getElementById('auth-submit-btn').textContent = mode === 'login' ? 'Sign In to My Farm' : 'Create Farmer Account';
  document.getElementById('auth-error').classList.add('hidden');
}

async function loginBot(email) {
  try {
    const user = await apiFetch('/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'bot123' }),
    });
    STATE.user = user;
    localStorage.setItem('krishibharat_user', JSON.stringify(user));
    enterApp();
  } catch (e) { showAuthErr(e.message); }
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  try {
    let user;
    if (STATE.authMode === 'login') {
      user = await apiFetch('/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } else {
      user = await apiFetch('/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('auth-name').value.trim(),
          farm_name: document.getElementById('auth-farm').value.trim(),
          state: document.getElementById('auth-state').value,
          district: document.getElementById('auth-district').value.trim(),
          email, password,
        }),
      });
    }
    STATE.user = user;
    localStorage.setItem('krishibharat_user', JSON.stringify(user));
    enterApp();
  } catch (err) { showAuthErr(err.message); }
}

function showAuthErr(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function logout() {
  localStorage.removeItem('krishibharat_user');
  STATE.user = null;
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

async function enterApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  const firstName = STATE.user.name.split(' ')[0];
  document.getElementById('logout-btn').textContent = `↪ Sign Out (${firstName})`;
  const initials = STATE.user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const av = document.getElementById('user-avatar'); if (av) av.textContent = initials || 'KB';
  applyAvatarToUI();
  const un = document.getElementById('sidebar-user-name'); if (un) un.textContent = STATE.user.name;
  const ul = document.getElementById('sidebar-user-loc'); if (ul) ul.textContent = `${STATE.user.district || 'India'}, ${STATE.user.state || ''}`;
  if (typeof Chart !== 'undefined') {
    applyTheme(STATE.theme);
  }
  STATE.selectedState = STATE.user.state || 'Punjab';
  STATE.selectedDistrict = STATE.user.district || 'Ludhiana';

  syncStateDropdowns();
  buildCropSliders();
  bindMapStageInteractions();
  startActivityTracker();
  await Promise.all([loadFarm(), loadWeather(), loadDistrictProfile(), loadDiseaseEngines()]);
  initChatGreeting();
}

function handleQuickJump(e) {
  if (e.key !== 'Enter') return;
  const q = (e.target.value || '').trim().toLowerCase();
  if (!q) return;
  if (q.includes('crop') || q.includes('var')) switchSection('ai', 'crop');
  else if (q.includes('dis') || q.includes('leaf') || q.includes('scan')) switchSection('ai', 'disease');
  else if (q.includes('yield') || q.includes('harv')) switchSection('ai', 'yield');
  else if (q.includes('soil') || q.includes('fert') || q.includes('npk')) switchSection('ai', 'soil');
  else if (q.includes('mark') || q.includes('mandi') || q.includes('price')) switchSection('ai', 'market');
  else if (q.includes('voice') || q.includes('chat') || q.includes('ask')) switchSection('ai', 'assistant');
  else if (q.includes('plan') || q.includes('profit')) switchSection('simulators', 'planning');
  else if (q.includes('irr') || q.includes('water')) switchSection('simulators', 'irrigation');
  else if (q.includes('clim') || q.includes('monsoon')) switchSection('simulators', 'climate');
  else if (q.includes('pest')) switchSection('simulators', 'pest');
  else if (q.includes('poly') || q.includes('green')) switchSection('simulators', 'greenhouse');
  else if (q.includes('what') || q.includes('battle')) switchSection('simulators', 'whatif');
  else if (q.includes('comm') || q.includes('forum')) switchSection('community');
  else switchSection('dashboard');
  e.target.value = '';
}

// ---------------- LANGUAGE ----------------
function changeLanguage(code) {
  STATE.lang = code;
  localStorage.setItem('krishibharat_lang', code);
  applyLanguage();
}

function applyLanguage() {
  const tr = I18N[STATE.lang] || I18N.en;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('nav-dashboard-lbl', tr.navDashboard);
  set('nav-ai-lbl', tr.navAi);
  set('nav-simulators-lbl', tr.navSim);
  set('nav-community-lbl', tr.navComm);
  set('btn-hero-crop', tr.rec);
  set('btn-hero-disease', tr.scan);
  set('btn-hero-sim', tr.sim);
  set('btn-hero-pdf-lbl', tr.pdf.replace(/^📄\s*/, ''));
  set('lbl-weather-alerts', tr.alerts);
  set('lbl-forecast', tr.fc);
  set('lbl-task-calendar', tr.cal);
  set('lbl-farm-profile', tr.prof);
  set('lbl-active-plots', tr.plots);
  set('btn-listen-alerts', tr.listen);
}

// ---------------- NAVIGATION & LOCATION SYNC ----------------
function switchSection(sec, subTab) {
  document.querySelectorAll('.page-section').forEach((s) => s.classList.add('hidden'));
  const target = document.getElementById(`sec-${sec}`);
  if (target) {
    target.classList.remove('hidden');
  }
  document.querySelectorAll('.side-link').forEach((b) => {
    const matchSec = b.dataset.sec === sec;
    const matchSub = !b.dataset.sub || (sec === 'ai' ? b.dataset.sub === (subTab || 'crop') : sec === 'simulators' ? b.dataset.sub === (subTab || STATE.activeSimTab) : true);
    b.classList.toggle('active', matchSec && matchSub);
  });
  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (sec === 'ai' && subTab) switchAiTab(subTab);
  if (sec === 'simulators') {
    if (subTab) STATE.activeSimTab = subTab;
    renderSimulatorTab(STATE.activeSimTab);
  }
  if (sec === 'community') loadCommunity();
  if (sec === 'account') renderAccountPage();
  if (sec === 'settings') renderSettingsPage();
}

function populateStateSelectors() {
  const allStateKeys = Object.keys(STATE.stateDistricts).sort();
  const stateOpts = (allStateKeys.length ? allStateKeys : STATE.states.map((s) => s.name))
    .map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');

  ['auth-state', 'top-state-select', 'map-state-select', 'ai-crop-state', 'y-state', 'cp-state', 'set-state', 'pe-state'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = stateOpts;
  });

  // Default registration state to Karnataka (or Punjab) & immediately sync its real districts!
  const authSt = document.getElementById('auth-state');
  if (authSt) {
    authSt.value = allStateKeys.includes('Karnataka') ? 'Karnataka' : (allStateKeys[0] || 'Punjab');
    syncAuthDistricts();
  }

  const friendlySeasons = ['Monsoon', 'Winter', 'Summer', 'Autumn', 'Spring', 'Whole Year'];
  document.getElementById('y-crop').innerHTML = (STATE.yieldCrops.length ? STATE.yieldCrops : ['Wheat', 'Rice', 'Maize', 'Cotton']).map((c) => `<option>${esc(c)}</option>`).join('');
  document.getElementById('y-season').innerHTML = friendlySeasons.map((s) => `<option>${esc(s)}</option>`).join('');
  mountCustomSelect('ai-crop-season', getSeasonIcon);
  mountCustomSelect('ai-crop-water', () => '💧');
  mountCustomSelect('ai-crop-goal', () => '🎯');
  mountCustomSelect('disease-hint', (l) => String(l).toLowerCase().includes('auto') ? '🔬' : getCropIcon(l));
  mountCustomSelect('y-season', getSeasonIcon);
  mountCustomSelect('y-crop', getCropIcon);
  mountCustomSelect('y-mgmt', () => '⚙️');
  mountCustomSelect('s-soil', () => '🪨');
  mountCustomSelect('s-crop', getCropIcon);
  mountCustomSelect('lang-select', () => '');
  mountStateDistrictSelects();
}

function mountStateDistrictSelects() {
  ['auth-state', 'auth-district', 'map-state-select', 'map-district-select', 'ai-crop-state', 'ai-crop-district', 'y-state', 'y-district', 'cp-state', 'set-state', 'set-district', 'pe-state', 'pe-district']
    .forEach((id) => mountCustomSelect(id, () => ''));
}

function getSeasonIcon(name) {
  const s = String(name || '').toLowerCase();
  if (s.includes('monsoon') || s.includes('rain')) return '🌧️';
  if (s.includes('winter')) return '❄️';
  if (s.includes('summer')) return '☀️';
  if (s.includes('autumn')) return '🍂';
  if (s.includes('spring')) return '🌸';
  if (s.includes('whole') || s.includes('all')) return '🌍';
  return '🌦️';
}

function getCropIcon(name) {
  const c = String(name || '').toLowerCase();
  if (c.includes('rice') || c.includes('paddy') || c.includes('wheat') || c.includes('barley') || c.includes('ragi') || c.includes('jowar') || c.includes('bajra') || c.includes('millet')) return '🌾';
  if (c.includes('maize') || c.includes('corn')) return '🌽';
  if (c.includes('banana')) return '🍌';
  if (c.includes('coconut')) return '🥥';
  if (c.includes('arecanut') || c.includes('palm')) return '🌴';
  if (c.includes('potato') || c.includes('sweet potato') || c.includes('tapioca')) return '🥔';
  if (c.includes('tomato')) return '🍅';
  if (c.includes('onion')) return '🧅';
  if (c.includes('garlic')) return '🧄';
  if (c.includes('chill') || c.includes('pepper')) return '🌶️';
  if (c.includes('groundnut') || c.includes('peanut') || c.includes('cashew')) return '🥜';
  if (c.includes('sunflower') || c.includes('safflower') || c.includes('mustard') || c.includes('rapeseed') || c.includes('sesamum') || c.includes('castor') || c.includes('linseed') || c.includes('niger')) return '🌻';
  if (c.includes('grape')) return '🍇';
  if (c.includes('mango')) return '🥭';
  if (c.includes('apple')) return '🍎';
  if (c.includes('citrus') || c.includes('orange') || c.includes('lemon')) return '🍊';
  if (c.includes('papaya') || c.includes('pineapple') || c.includes('pomegranate')) return '🍈';
  if (c.includes('cotton')) return '☁️';
  if (c.includes('sugarcane')) return '🎋';
  if (c.includes('brinjal') || c.includes('eggplant')) return '🍆';
  if (c.includes('bhindi') || c.includes('beans') || c.includes('peas') || c.includes('mutter') || c.includes('cabbage')) return '🥬';
  if (c.includes('gram') || c.includes('arhar') || c.includes('tur') || c.includes('urad') || c.includes('moong') || c.includes('masoor') || c.includes('soy') || c.includes('cowpea') || c.includes('lentil') || c.includes('pulse')) return '🫘';
  if (c.includes('ginger') || c.includes('turmeric') || c.includes('coriander') || c.includes('cardamom') || c.includes('tea') || c.includes('coffee') || c.includes('tobacco') || c.includes('jute')) return '🌿';
  return '🌱';
}

function mountCustomSelect(selectId, iconFn, selEl) {
  const sel = selEl || document.getElementById(selectId);
  if (!sel) return;
  const resolvedId = sel.id || selectId;
  let wrap = sel.previousElementSibling;
  if (!wrap || !wrap.classList.contains('csel-wrap')) {
    wrap = document.createElement('div');
    wrap.className = `csel-wrap ${sel.classList.contains('input-sm') ? 'sm' : ''}`;
    sel.parentNode.insertBefore(wrap, sel);
    sel.classList.add('hidden');
  }
  const opts = Array.from(sel.options).map((o) => ({ value: o.value, label: o.textContent }));
  const cur = opts.find((o) => o.value === sel.value) || opts[0] || { value: '', label: 'Select' };
  const ico = iconFn(cur.label);

  wrap.innerHTML = `
    <button type="button" class="csel-btn">
      <span class="csel-val">${ico ? `<span>${ico}</span>` : ''}<span>${esc(cur.label)}</span></span>
      <span class="csel-chev">▾</span>
    </button>
    <div class="csel-menu hidden">
      ${opts.map((o) => {
        const oi = iconFn(o.label);
        return `
        <button type="button" class="csel-opt ${o.value === cur.value ? 'active' : ''}" data-val="${esc(o.value)}">
          ${oi ? `<span>${oi}</span>` : ''}<span>${esc(o.label)}</span>
        </button>`;
      }).join('')}
    </div>`;

  const btn = wrap.querySelector('.csel-btn');
  const menu = wrap.querySelector('.csel-menu');
  btn.onclick = (e) => {
    e.stopPropagation();
    const isOpen = !menu.classList.contains('hidden');
    document.querySelectorAll('.csel-wrap.open').forEach((w) => {
      w.classList.remove('open');
      w.querySelector('.csel-menu')?.classList.add('hidden');
    });
    if (!isOpen) {
      wrap.classList.add('open');
      menu.classList.remove('hidden');
    }
  };
  menu.querySelectorAll('.csel-opt').forEach((optBtn) => {
    optBtn.onclick = (e) => {
      e.stopPropagation();
      sel.value = optBtn.dataset.val;
      sel.dispatchEvent(new Event('change'));
      wrap.classList.remove('open');
      menu.classList.add('hidden');
      mountCustomSelect(resolvedId, iconFn, sel);
    };
  });
  if (!document.body.dataset.cselCloseBound) {
    document.body.dataset.cselCloseBound = '1';
    document.addEventListener('click', () => {
      document.querySelectorAll('.csel-wrap.open').forEach((w) => {
        w.classList.remove('open');
        w.querySelector('.csel-menu')?.classList.add('hidden');
      });
    });
  }
}

function syncAuthDistricts() {
  const stEl = document.getElementById('auth-state');
  const distEl = document.getElementById('auth-district');
  if (!stEl || !distEl) return;
  const dists = STATE.stateDistricts[stEl.value] || ['District'];
  distEl.innerHTML = dists.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
  distEl.value = dists[0];
  mountCustomSelect('auth-district', () => '');
}

function syncStateDropdowns() {
  const allStates = Object.keys(STATE.stateDistricts);
  if (allStates.length && !allStates.includes(STATE.selectedState)) {
    const matchSt = allStates.find((s) => s.toLowerCase() === (STATE.selectedState || '').toLowerCase());
    STATE.selectedState = matchSt || allStates[0];
  }
  ['top-state-select', 'map-state-select', 'ai-crop-state', 'y-state', 'cp-state'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = STATE.selectedState;
  });
  const dists = STATE.stateDistricts[STATE.selectedState] || [STATE.selectedDistrict];
  const matchedDist = dists.find((d) => d.toLowerCase() === (STATE.selectedDistrict || '').toLowerCase());
  STATE.selectedDistrict = matchedDist || dists[0];
  const distOpts = dists.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
  ['map-district-select', 'ai-crop-district', 'y-district'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) { el.innerHTML = distOpts; el.value = STATE.selectedDistrict; }
  });
  document.getElementById('lbl-district-count').textContent = `Your District (${dists.length} in ${STATE.selectedState})`;
  renderStateQuickStats();
  mountStateDistrictSelects();
}

async function selectState(st) {
  STATE.selectedState = st;
  const dists = STATE.stateDistricts[st] || ['District'];
  STATE.selectedDistrict = dists[0];
  syncStateDropdowns();
  syncCropSlidersToState();
  await Promise.all([loadWeather(), loadDistrictProfile()]);
  if (!document.getElementById('sec-simulators').classList.contains('hidden')) renderSimulatorTab(STATE.activeSimTab);
}

async function selectDistrict(dist) {
  STATE.selectedDistrict = dist;
  ['map-district-select', 'ai-crop-district', 'y-district'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = dist;
  });
  mountStateDistrictSelects();
  await loadDistrictProfile();
  if (!document.getElementById('sec-simulators').classList.contains('hidden')) renderSimulatorTab(STATE.activeSimTab);
}

function updateHealthBadges() {
  const ev = STATE.health?.evaluation || {};
  if (ev.crop_recommender) document.getElementById('m-crop').textContent = `${(ev.crop_recommender.test_accuracy * 100).toFixed(1)}% test`;
  if (ev.india_yield) document.getElementById('m-yield').textContent = `${ev.india_yield.rows.toLocaleString()} rows`;
  if (ev.fertilizer_advisor) document.getElementById('m-fert').textContent = `${(ev.fertilizer_advisor.test_accuracy * 100).toFixed(1)}% test`;
}

// ---------------- DASHBOARD: WEATHER, NEIGHBORHOOD MAP, TRENDS, TASKS, PROFILE ----------------
async function loadWeather() {
  const w = await apiFetch(`/india/weather/${encodeURIComponent(STATE.selectedState)}?crop_stage=Flowering`);
  STATE.weather = w;
  document.getElementById('weather-state-badge').textContent = w.state;
  document.getElementById('weather-zone').textContent = `${w.hub} • ${w.agro_zone}`;
  document.getElementById('weather-source').textContent = `Source: ${w.source}`;

  document.getElementById('weather-alerts-list').innerHTML = w.alerts.map((a) => `
    <div class="alert-box alert-${esc(a.severity)}">
      <strong>${esc(a.title)}</strong>
      <div style="margin-top:4px">${esc(a.action)}</div>
    </div>`).join('');

  document.getElementById('weather-forecast-grid').innerHTML = w.forecast.map((d) => `
    <div class="fc-day">
      <div class="muted-xs"><strong>${esc(d.date.slice(5) || d.date)}</strong></div>
      <div class="fc-temp">${d.temp_max}°<span class="muted-xs">/${d.temp_min}°</span></div>
      <div style="color:#38bdf8;font-weight:600">💧 ${d.rain_mm} mm</div>
      <div class="muted-xs">RH ${d.humidity}%</div>
    </div>`).join('');

  document.getElementById('weather-reports').innerHTML = renderReportsHtml(w.source_reports);
  STATE.bannerWeatherIdx = 0;
  renderFarmHeroBanner();
}

function cycleBannerWeatherDay() {
  const fc = STATE.weather?.forecast || [];
  if (!fc.length) return;
  STATE.bannerWeatherIdx = (STATE.bannerWeatherIdx + 1) % fc.length;
  renderFarmHeroBanner();
}

function renderFarmHeroBanner() {
  const stInfo = STATE.states.find((s) => s.name === STATE.selectedState);
  const fp = STATE.farmData?.profile || {};
  const dp = STATE.districtProfile || {};
  const w = STATE.weather;
  const fs = friendlySeasonName(dp.current_season || 'Current');

  const pillEl = document.getElementById('banner-loc-pill');
  if (pillEl) pillEl.textContent = `📍 ${STATE.selectedDistrict}, ${STATE.selectedState} • ${fs} Season`;
  const nameEl = document.getElementById('banner-farm-name');
  if (nameEl) nameEl.textContent = fp.farm_name || 'KrishiBharat Farm Hub';
  const metaEl = document.getElementById('banner-meta');
  if (metaEl) {
    const zone = w?.agro_zone || fp.agro_zone || 'All-India Agro-Zone';
    const soil = stInfo?.soil_type || fp.soil_type || 'Local';
    const kvk = stInfo?.kvk_center || 'ICAR-KVK Hub';
    metaEl.textContent = `${zone} · ${soil} Soil · Nearest KVK: ${kvk}`;
  }

  const fc = w?.forecast || [];
  const day = fc[STATE.bannerWeatherIdx] || fc[0];
  if (day) {
    const dayLbl = STATE.bannerWeatherIdx === 0 ? 'Today' : (day.date?.slice(5) || `Day ${STATE.bannerWeatherIdx + 1}`);
    const hubEl = document.getElementById('bhw-hub');
    if (hubEl) hubEl.textContent = `${w.hub || STATE.selectedState} · ${dayLbl}`;
    const tempEl = document.getElementById('bhw-temp');
    if (tempEl) tempEl.textContent = `${day.temp_max}°C`;
    const iconEl = document.getElementById('bhw-icon');
    if (iconEl) iconEl.textContent = day.rain_mm > 5 ? '🌧️' : day.rain_mm > 0 ? '🌦️' : day.temp_max >= 33 ? '☀️' : '⛅';
    const detEl = document.getElementById('bhw-details');
    if (detEl) detEl.textContent = `Min ${day.temp_min}°C · Humidity ${day.humidity}% · Wind ${day.wind_kmh ?? 12} km/h`;
    const rainEl = document.getElementById('bhw-rain');
    if (rainEl) rainEl.textContent = `🌧️ Rain ${dayLbl.toLowerCase()}: ${day.rain_mm} mm · ${w.source || 'Open-Meteo Live Weather API'}`;
  }
}

function speakWeatherAlerts() {
  if (!('speechSynthesis' in window) || !STATE.weather?.alerts?.length) return;
  window.speechSynthesis.cancel();
  const txt = STATE.weather.alerts.map((a) => `${a.title}. ${a.action}`).join(' ');
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = SPEECH_LANGS[STATE.lang] || 'en-IN';
  window.speechSynthesis.speak(u);
}

function renderStateQuickStats() {
  const info = STATE.states.find((s) => s.name === STATE.selectedState);
  const el = document.getElementById('state-quick-stats');
  if (!info) { el.innerHTML = ''; return; }
  el.innerHTML = `
    <div class="stat-mini"><span>Soil &amp; pH</span><strong>${esc(info.soil_type)} (pH ${info.default_npk.ph})</strong></div>
    <div class="stat-mini"><span>Avg Rainfall</span><strong>${info.annual_rainfall_mm} mm/yr</strong></div>
    <div class="stat-mini"><span>ICAR / KVK Hub</span><strong>${esc(info.kvk_center)}</strong></div>`;
}

async function loadDistrictProfile() {
  const p = await apiFetch(`/india/district-profile?state=${encodeURIComponent(STATE.selectedState)}&district=${encodeURIComponent(STATE.selectedDistrict)}`);
  STATE.districtProfile = p;
  document.getElementById('hero-welcome').innerHTML = `Welcome back, <span class="welcome-name">${esc(STATE.user.name)}</span> <span class="welcome-loc">• Ready to grow in ${esc(STATE.selectedDistrict)}, ${esc(STATE.selectedState)}</span>`;
  renderFarmHeroBanner();
  renderNeighborhoodSVG(p);
  renderDistrictCrops();
  renderDistrictNews(p);
}

const MAP_GLOW_PALETTE = [
  ['rgba(99, 102, 241, 0.52)', 'rgba(34, 211, 238, 0.28)'],
  ['rgba(16, 185, 129, 0.48)', 'rgba(56, 189, 248, 0.26)'],
  ['rgba(236, 72, 153, 0.46)', 'rgba(139, 92, 246, 0.28)'],
  ['rgba(6, 182, 212, 0.50)', 'rgba(99, 102, 241, 0.26)'],
  ['rgba(245, 158, 11, 0.44)', 'rgba(236, 72, 153, 0.24)'],
  ['rgba(45, 212, 191, 0.48)', 'rgba(129, 140, 248, 0.26)'],
];

function triggerMapGlow(xPct, yPct, idx = 0) {
  const box = document.getElementById('map-box');
  if (!box) return;
  const [c1, c2] = MAP_GLOW_PALETTE[idx % MAP_GLOW_PALETTE.length];
  const rect = box.getBoundingClientRect();
  const gxPx = Math.round((xPct / 100) * (rect.width || 370));
  const gyPx = Math.round((yPct / 100) * (rect.height || 390));
  box.style.setProperty('--gx-px', `${gxPx}px`);
  box.style.setProperty('--gy-px', `${gyPx}px`);
  box.style.setProperty('--gcolor', c1);
  box.style.setProperty('--gcolor2', c2);
}

function setMapShape(shape) {
  STATE.mapShape = shape;
  document.querySelectorAll('.shape-btn').forEach((b) => b.classList.toggle('active', b.dataset.shape === shape));
  if (STATE.districtProfile) renderNeighborhoodSVG(STATE.districtProfile);
}

function zoomMap(delta) {
  STATE.mapZoom = Math.min(2.4, Math.max(0.7, +(STATE.mapZoom + delta).toFixed(2)));
  applyMapTransform();
}

function resetMapView() {
  STATE.mapZoom = 1;
  STATE.mapPan = { x: 0, y: 0 };
  applyMapTransform();
}

function applyMapTransform() {
  const lbl = document.getElementById('map-zoom-lbl');
  if (lbl) lbl.textContent = `${Math.round(STATE.mapZoom * 100)}%`;
  const svg = document.getElementById('neighbor-svg');
  const tiles = document.getElementById('neighbor-tiles');
  if (svg) svg.style.transform = `translate(${STATE.mapPan.x}px, ${STATE.mapPan.y}px) scale(${STATE.mapZoom})`;
  if (tiles) tiles.style.transform = '';
}

function toggleMapEnlarge(force) {
  STATE.mapEnlarged = typeof force === 'boolean' ? force : !STATE.mapEnlarged;
  const box = document.getElementById('map-box');
  const anchor = document.getElementById('map-box-anchor');
  const bd = document.getElementById('map-modal-backdrop');
  const btn = document.getElementById('btn-map-enlarge');
  if (box) {
    if (STATE.mapEnlarged) {
      document.body.appendChild(box);
      box.classList.add('enlarged');
    } else {
      box.classList.remove('enlarged');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
    }
  }
  if (bd) bd.classList.toggle('hidden', !STATE.mapEnlarged);
  if (btn) btn.textContent = STATE.mapEnlarged ? '✕' : '⛶';
  renderMapDistrictInfo(STATE.districtProfile);
  resetMapView();
}

function renderMapDistrictInfo(p) {
  const infoEl = document.getElementById('map-district-info');
  if (!infoEl || !p) return;
  if (!STATE.mapEnlarged) {
    infoEl.classList.add('hidden');
    return;
  }
  const topCrops = (p.active_season_crops || p.grown_crops || []).slice(0, 3);
  const fs = friendlySeasonName(p.current_season);
  const topNews = (p.articles || [])[0];
  infoEl.classList.remove('hidden', 'flash');
  void infoEl.offsetWidth;
  infoEl.classList.add('flash');
  infoEl.innerHTML = `
    <div class="map-info-head">
      <div class="map-info-title">📍 ${esc(p.district)}, ${esc(p.state)} <span class="badge badge-indigo">${esc(fs)} Season</span></div>
      ${topNews ? `<a href="${esc(topNews.url)}" target="_blank" rel="noreferrer" class="link-btn" style="font-size:0.74rem;max-width:420px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📰 ${esc(topNews.title)} ↗</a>` : ''}
    </div>
    <div class="map-info-crops">
      ${topCrops.map((c) => `
        <div class="map-info-crop-card">
          <div class="flex-row" style="justify-content:space-between">
            <strong>${esc(c.crop)}</strong>
            <span class="badge ${c.trend === 'Rising' ? 'badge-green' : c.trend === 'Declining' ? 'badge-rose' : 'badge-slate'}">${esc(c.trend)}</span>
          </div>
          <div class="map-info-crop-bar"><div class="map-info-crop-fill" style="width:${Math.min(100, Math.max(8, c.area_share_pct))}%"></div></div>
          <div class="flex-row muted-xs" style="justify-content:space-between"><span>${c.area_share_pct}% share</span><span>${c.avg_yield_t_ha} t/ha</span></div>
        </div>`).join('') || '<div class="muted-xs">No seasonal crop data</div>'}
    </div>`;
}

function bindMapStageInteractions() {
  const stage = document.getElementById('map-stage');
  if (!stage || stage.dataset.bound) return;
  stage.dataset.bound = '1';
  stage.addEventListener('wheel', (e) => {
    if (STATE.mapShape === 'tiles') return;
    e.preventDefault();
    zoomMap(e.deltaY < 0 ? 0.15 : -0.15);
  }, { passive: false });

  let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0, moved = false;
  stage.addEventListener('pointerdown', (e) => {
    if (STATE.mapShape === 'tiles' || e.target.closest('.map-node')) return;
    dragging = true; moved = false;
    startX = e.clientX; startY = e.clientY;
    origX = STATE.mapPan.x; origY = STATE.mapPan.y;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
    STATE.mapPan = { x: origX + dx, y: origY + dy };
    applyMapTransform();
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && STATE.mapEnlarged) toggleMapEnlarge(false);
  });
}

function handleMapNodeClick(el, district, xSvg, ySvg, idx) {
  if (el) el.classList.add('clicked');
  const xPct = Math.round((xSvg / 380) * 100);
  const yPct = Math.round((ySvg / 330) * 100);
  triggerMapGlow(xPct, yPct, idx);
  const svg = document.getElementById('neighbor-svg');
  if (svg && STATE.mapShape !== 'tiles') {
    const rip = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    rip.setAttribute('cx', xSvg);
    rip.setAttribute('cy', ySvg);
    rip.setAttribute('r', '22');
    rip.setAttribute('fill', 'none');
    rip.setAttribute('stroke', '#22d3ee');
    rip.setAttribute('class', 'map-ripple');
    svg.appendChild(rip);
    setTimeout(() => rip.remove(), 650);
  }
  const titleEl = document.getElementById('map-title');
  if (titleEl) titleEl.textContent = `📍 Loading ${district}...`;
  selectDistrict(district);
}

function hexPoints(cx, cy, r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

function renderNeighborhoodSVG(p) {
  document.getElementById('map-title').textContent = `📍 ${p.district} & Bordering Districts`;
  document.getElementById('map-hint').textContent = `Click any district to animate & compare ${p.current_season} crops. Scroll or use +/− to zoom.`;
  const neighbors = p.neighboring_districts || [];
  const svg = document.getElementById('neighbor-svg');
  const tilesEl = document.getElementById('neighbor-tiles');

  if (STATE.mapShape === 'tiles') {
    svg.classList.add('hidden');
    tilesEl.classList.remove('hidden');
    tilesEl.innerHTML = `
      <button type="button" class="map-tile center-tile" onclick="triggerMapGlow(50,35,0)">
        <div class="map-tile-name"><span>📍 ${esc(p.district)}</span><span class="badge badge-indigo">YOUR DISTRICT</span></div>
        <div class="map-tile-crop">${esc(p.current_season)} Season • Click any neighboring tile below</div>
      </button>
      ${neighbors.map((n, i) => `
        <button type="button" class="map-tile"
          onmouseenter="triggerMapGlow(${i % 2 ? 75 : 25}, ${Math.min(85, 35 + Math.floor(i / 2) * 22)}, ${i + 1})"
          onclick="this.classList.add('clicked'); triggerMapGlow(${i % 2 ? 75 : 25}, ${Math.min(85, 35 + Math.floor(i / 2) * 22)}, ${i + 1}); selectDistrict('${esc(n.district)}')">
          <div class="map-tile-name"><span>${esc(n.district)}</span><span>→</span></div>
          <div class="map-tile-crop">🌱 ${esc(n.top_crop)}</div>
        </button>`).join('')}`;
    applyMapTransform();
    return;
  }

  tilesEl.classList.add('hidden');
  svg.classList.remove('hidden');

  const cx = 190, cy = 165, r = 114;
  const nodes = neighbors.map((n, i) => {
    const a = (i / Math.max(1, neighbors.length)) * Math.PI * 2 - Math.PI / 2;
    return { ...n, idx: i + 1, x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r) };
  });

  const isHex = STATE.mapShape === 'hex';
  const outerRing = isHex
    ? `<polygon points="${hexPoints(cx, cy, 126)}" fill="none" stroke="#818cf8" stroke-opacity="0.28" stroke-dasharray="5 5"/>
       <polygon points="${hexPoints(cx, cy, 68)}" fill="none" stroke="#22d3ee" stroke-opacity="0.22"/>`
    : `<circle cx="${cx}" cy="${cy}" r="114" fill="none" stroke="#818cf8" stroke-opacity="0.28" stroke-dasharray="4 4"/>
       <circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke="#22d3ee" stroke-opacity="0.2"/>`;

  const centerShape = isHex
    ? `<polygon points="${hexPoints(cx, cy, 40)}" fill="#4f46e5" stroke="#22d3ee" stroke-width="2.5"/>`
    : `<circle cx="${cx}" cy="${cy}" r="36" fill="#4f46e5" stroke="#22d3ee" stroke-width="2.5"/>`;

  svg.innerHTML = `
    ${outerRing}
    ${nodes.map((n) => `<line class="map-conn-line" x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="#818cf8" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="3 3"/>`).join('')}
    ${nodes.map((n) => `
      <g class="map-node"
        onmouseenter="triggerMapGlow(${Math.round((n.x / 380) * 100)}, ${Math.round((n.y / 330) * 100)}, ${n.idx})"
        onclick="handleMapNodeClick(this, '${esc(n.district)}', ${n.x}, ${n.y}, ${n.idx})">
        ${isHex
          ? `<polygon points="${hexPoints(n.x, n.y, 28)}" fill="#131e3a" stroke="#22d3ee" stroke-width="1.6"/>`
          : `<circle cx="${n.x}" cy="${n.y}" r="25" fill="#131e3a" stroke="#22d3ee" stroke-width="1.6"/>`}
        <text x="${n.x}" y="${n.y - 2}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#f1f5f9">${esc(n.district.length > 11 ? n.district.slice(0, 10) + '…' : n.district)}</text>
        <text x="${n.x}" y="${n.y + 9}" text-anchor="middle" font-size="7" fill="#a5b4fc">${esc(n.top_crop.length > 11 ? n.top_crop.slice(0, 10) + '…' : n.top_crop)}</text>
      </g>`).join('')}
    <g class="map-node" onmouseenter="triggerMapGlow(50, 50, 0)" onclick="handleMapNodeClick(this, '${esc(p.district)}', ${cx}, ${cy}, 0)">
      ${centerShape}
      <text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="10" font-weight="800" fill="#ffffff">${esc(p.district.length > 12 ? p.district.slice(0, 11) + '…' : p.district)}</text>
      <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#22d3ee">YOUR DISTRICT</text>
    </g>
  `;
  renderMapDistrictInfo(p);
  applyMapTransform();
}

function setCropTrendView(view) {
  STATE.cropTrendView = view;
  document.getElementById('btn-trend-current').classList.toggle('active', view === 'current');
  document.getElementById('btn-trend-all').classList.toggle('active', view === 'all');
  renderDistrictCrops();
}

const friendlySeasonName = (s) => {
  const low = String(s || '').toLowerCase();
  if (low === 'kharif') return 'Monsoon';
  if (low === 'rabi') return 'Winter';
  return s || 'All Seasons';
};

function renderDistrictCrops() {
  const p = STATE.districtProfile;
  if (!p) return;
  const fs = friendlySeasonName(p.current_season);
  document.getElementById('trend-crops-title').textContent =
    STATE.cropTrendView === 'current'
      ? `Current Trend Crops in ${p.district} (${fs} Season)`
      : `All-Season Crops in ${p.district} (All Seasons)`;
  document.getElementById('btn-trend-current').textContent = `Active (${fs})`;
  const list = STATE.cropTrendView === 'current' ? (p.active_season_crops || []) : (p.grown_crops || []);

  const badge = (tr) =>
    tr === 'Rising' ? `<span class="badge badge-green">↑ Rising</span>`
    : tr === 'Declining' ? `<span class="badge badge-rose">↓ Declining</span>`
    : `<span class="badge badge-slate">→ Stable</span>`;

  document.getElementById('district-crops-grid').innerHTML = list.length
    ? list.slice(0, 6).map((c) => `
      <div class="crop-bar-card">
        <div class="flex-row" style="justify-content:space-between"><strong>${esc(c.crop)}</strong>${badge(c.trend)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.max(8, c.area_share_pct))}%"></div></div>
        <div class="flex-row muted-xs" style="justify-content:space-between"><span>${c.area_share_pct}% recent share</span><span>Avg: ${c.avg_yield_t_ha} t/ha</span></div>
      </div>`).join('')
    : `<p class="muted-xs">No crop records found for this view.</p>`;

  const live = p.live_farmer_reports || [];
  document.getElementById('live-farmer-reports').innerHTML = live.length
    ? `<strong>Farmers growing now:</strong> ${live.map((r) => `<span class="badge badge-green">${esc(r.crop_name)} (${r.reports})</span>`).join('')}`
    : '';
}

async function submitDistrictCropReport(e) {
  e.preventDefault();
  const inp = document.getElementById('report-crop-input');
  if (!inp.value.trim()) return;
  await apiFetch('/india/district-crop-report', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      state: STATE.selectedState,
      district: STATE.selectedDistrict,
      crop_name: inp.value.trim(),
      season: STATE.districtProfile?.current_season || '',
      farmer_name: STATE.user?.name || 'Farmer',
    }),
  });
  inp.value = '';
  loadDistrictProfile();
}

function renderDistrictNews(p) {
  document.getElementById('news-title').textContent = `📰 Live ${p.current_season} News for ${p.district} Crops`;
  document.getElementById('news-source').textContent = p.news_source || '';
  document.getElementById('district-news-list').innerHTML = (p.articles || []).slice(0, 4).map((a) => `
    <a href="${esc(a.url)}" target="_blank" rel="noreferrer" class="news-item">
      <div><strong>${esc(a.title)}</strong><div class="muted-xs">${esc(a.publisher)} ${a.published ? '• ' + esc(a.published) : ''}</div></div>
      <span>↗</span>
    </a>`).join('');
}

async function loadFarm() {
  const [data, tk] = await Promise.all([
    apiFetch(`/farm/profile/${STATE.user.id}`),
    apiFetch(`/farm/tasks/${STATE.user.id}`),
  ]);
  STATE.farmData = data;
  STATE.farmTasks = tk.tasks || [];
  const hft = document.getElementById('hero-farm-title');
  if (hft) hft.textContent = data.profile?.farm_name || 'KrishiBharat Farm Hub';
  const plotsCount = (data.crops || []).length;
  const totalAc = (data.crops || []).reduce((s, c) => s + (parseFloat(c.area_acres) || 0), 0);
  const pendingTasks = STATE.farmTasks.filter((t) => !t.is_done).length;
  const kpiEl = document.getElementById('kpi-plots-tasks');
  const kpiSub = document.getElementById('kpi-tasks-sub');
  if (kpiEl) kpiEl.textContent = `${plotsCount} Plots (${totalAc.toFixed(1)} ac)`;
  if (kpiSub) kpiSub.textContent = `${pendingTasks} pending tasks • ${STATE.farmTasks.length} total`;
  renderFarmHeroBanner();
  renderFarmProfile();
  renderCropPlots();
  renderTasks();
}

function renderTasks() {
  const el = document.getElementById('task-calendar-grid');
  if (!STATE.farmTasks.length) {
    el.innerHTML = `<p class="muted-xs">Add a crop plot and click Sync From Plots to generate your seasonal schedule.</p>`;
    return;
  }
  el.innerHTML = STATE.farmTasks.slice(0, 9).map((tk) => `
    <button type="button" class="task-item ${tk.is_done ? 'done' : ''}" onclick="toggleTask(${tk.id})">
      <input type="checkbox" ${tk.is_done ? 'checked' : ''} readonly style="margin-top:3px"/>
      <div>
        <div class="task-title">${esc(tk.task_title)}</div>
        <div class="muted-xs" style="color:#34d399;font-weight:600">${esc(tk.field_name)} • ${esc(tk.crop_name)}</div>
        <div class="muted-xs">Due: <strong>${esc(tk.due_date)}</strong> • ${esc(tk.stage)}</div>
      </div>
    </button>`).join('');
}

async function toggleTask(id) {
  await apiFetch(`/farm/tasks/${id}/toggle`, { method: 'POST' });
  loadFarm();
}

function toggleAddTaskForm() {
  const form = document.getElementById('add-task-form');
  if (!form) return;
  form.classList.toggle('hidden');
  const due = document.getElementById('nt-due');
  if (due && !due.value) due.value = localIsoDate();
}

async function addCustomTask(e) {
  e.preventDefault();
  const title = document.getElementById('nt-title').value.trim();
  if (!title) return;
  await apiFetch('/farm/tasks', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: STATE.user.id,
      task_title: title,
      crop_name: document.getElementById('nt-crop').value.trim() || 'General',
      field_name: STATE.farmData?.profile?.farm_name || 'My Field',
      due_date: document.getElementById('nt-due').value || localIsoDate(),
      stage: 'Custom Task',
    }),
  });
  document.getElementById('add-task-form').reset();
  document.getElementById('add-task-form').classList.add('hidden');
  await loadFarm();
  showToast('Task added to your schedule');
}

async function regenerateTasks() {
  await apiFetch(`/farm/tasks/regenerate/${STATE.user.id}`, { method: 'POST' });
  await loadFarm();
  const msg = document.getElementById('task-sync-msg');
  if (msg) {
    msg.classList.remove('hidden');
    if ((STATE.farmData?.crops || []).length === 0) {
      msg.style.color = 'var(--amber-400)';
      msg.textContent = 'No active plots yet — add a plot or click "+ Add Task" to create a task.';
    } else {
      msg.style.color = 'var(--emerald-400)';
      msg.textContent = `Synced ${STATE.farmTasks.length} tasks from your active plots.`;
    }
    setTimeout(() => msg.classList.add('hidden'), 4000);
  }
}

function renderFarmProfile() {
  const p = STATE.farmData?.profile;
  if (!p) return;
  const acts = STATE.farmData?.recent_activity || [];
  document.getElementById('farm-profile-view').innerHTML = `
    <div class="row-2">
      <div class="stat-mini"><span>Location</span><strong>${esc(p.district)}, ${esc(p.state)}</strong><div class="muted-xs">${esc(p.agro_zone)}</div></div>
      <div class="stat-mini"><span>Land &amp; Soil</span><strong>${p.total_acres} Acres</strong><div class="muted-xs">${esc(p.soil_type)}</div></div>
    </div>
    <div class="subcard-green mt-3 flex-row" style="justify-content:space-between;font-weight:700;font-size:0.8rem">
      <span>N: ${p.soil_n}</span><span>P: ${p.soil_p}</span><span>K: ${p.soil_k}</span><span>pH: ${p.soil_ph}</span>
    </div>
    <p class="muted-xs mt-2"><strong>Water:</strong> ${esc(p.water_access)} • <strong>Goal:</strong> ${esc(p.primary_goal)}</p>
    ${acts.length ? `<div class="mt-3 pt-3 border-t"><div class="lbl-up">Recent Saved AI Checks</div>${acts.map((a) => `<div class="muted-xs"><strong>[${esc(a.tool_name)}]</strong> ${esc(a.summary)}</div>`).join('')}</div>` : ''}
  `;
}

function toggleProfileEdit() {
  STATE.editingProfile = !STATE.editingProfile;
  const v = document.getElementById('farm-profile-view');
  const f = document.getElementById('farm-profile-form');
  v.classList.toggle('hidden', STATE.editingProfile);
  f.classList.toggle('hidden', !STATE.editingProfile);
  if (STATE.editingProfile) {
    const p = STATE.farmData.profile;
    f.innerHTML = `
      <input id="ep-name" class="input input-sm" value="${esc(p.farm_name)}" placeholder="Farm Name" />
      <div class="row-2">
        <input id="ep-state" class="input input-sm" value="${esc(p.state)}" placeholder="State" />
        <input id="ep-dist" class="input input-sm" value="${esc(p.district)}" placeholder="District" />
      </div>
      <div class="row-3">
        <input id="ep-n" type="number" class="input input-sm" value="${p.soil_n}" placeholder="N" />
        <input id="ep-p" type="number" class="input input-sm" value="${p.soil_p}" placeholder="P" />
        <input id="ep-k" type="number" class="input input-sm" value="${p.soil_k}" placeholder="K" />
      </div>
      <div class="row-2">
        <input id="ep-ph" type="number" step="0.1" class="input input-sm" value="${p.soil_ph}" placeholder="pH" />
        <input id="ep-ac" type="number" step="0.5" class="input input-sm" value="${p.total_acres}" placeholder="Acres" />
      </div>
      <div class="flex-row"><button type="submit" class="btn btn-primary btn-sm flex-1">Save</button><button type="button" class="btn btn-outline btn-sm" onclick="toggleProfileEdit()">Cancel</button></div>`;
  }
}

async function saveFarmProfile(e) {
  e.preventDefault();
  const p = STATE.farmData.profile;
  const newSt = document.getElementById('ep-state').value.trim();
  const newDist = document.getElementById('ep-dist').value.trim();
  await apiFetch('/farm/profile', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...p,
      user_id: STATE.user.id,
      farm_name: document.getElementById('ep-name').value,
      state: newSt,
      district: newDist,
      soil_n: parseFloat(document.getElementById('ep-n').value) || 60,
      soil_p: parseFloat(document.getElementById('ep-p').value) || 40,
      soil_k: parseFloat(document.getElementById('ep-k').value) || 50,
      soil_ph: parseFloat(document.getElementById('ep-ph').value) || 7.0,
      total_acres: parseFloat(document.getElementById('ep-ac').value) || 4.0,
    }),
  });
  STATE.editingProfile = false;
  document.getElementById('farm-profile-view').classList.remove('hidden');
  document.getElementById('farm-profile-form').classList.add('hidden');
  if (newSt && STATE.stateDistricts[newSt]) {
    STATE.selectedState = newSt;
    STATE.selectedDistrict = newDist || STATE.stateDistricts[newSt][0];
    syncStateDropdowns();
    loadWeather();
    loadDistrictProfile();
  }
  loadFarm();
}

function toggleAddCropForm() { document.getElementById('add-crop-form').classList.toggle('hidden'); }

function renderCropPlots() {
  const crops = STATE.farmData?.crops || [];
  document.getElementById('crop-plots-list').innerHTML = crops.map((c) => `
    <div class="plot-card">
      <div>
        <div><strong>${esc(c.field_name)}</strong> <span class="badge badge-green">${esc(c.crop_name)} • ${esc(c.variety)}</span></div>
        <div class="muted-xs">${c.area_acres} ac • Stage: <strong>${esc(c.growth_stage)}</strong> • ${esc(c.irrigation_method)} • Harvest: ${esc(c.expected_harvest)}</div>
      </div>
      <button class="btn btn-outline btn-xs" onclick="deleteCropPlot(${c.id})">🗑️</button>
    </div>`).join('');
}

async function addCropPlot(e) {
  e.preventDefault();
  await apiFetch('/farm/crops', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: STATE.user.id,
      field_name: document.getElementById('nc-field').value,
      crop_name: document.getElementById('nc-crop').value,
      variety: document.getElementById('nc-variety').value,
      area_acres: parseFloat(document.getElementById('nc-acres').value) || 2,
      planting_date: new Date().toISOString().slice(0, 10),
      growth_stage: document.getElementById('nc-stage').value,
      expected_harvest: '2027-04-15',
      irrigation_method: 'Drip',
    }),
  });
  document.getElementById('add-crop-form').reset();
  document.getElementById('add-crop-form').classList.add('hidden');
  await apiFetch(`/farm/tasks/regenerate/${STATE.user.id}`, { method: 'POST' });
  loadFarm();
}

async function deleteCropPlot(id) {
  await apiFetch(`/farm/crops/${id}`, { method: 'DELETE' });
  await apiFetch(`/farm/tasks/regenerate/${STATE.user.id}`, { method: 'POST' });
  loadFarm();
}

// ---------------- PDF FARM ADVISORY EXPORT ----------------
function exportFarmPDF() {
  const win = window.open('', '_blank', 'width=900,height=750');
  if (!win) { alert('Please allow pop-ups to download the Farm Advisory PDF.'); return; }
  const p = STATE.farmData?.profile || {};
  const crops = STATE.farmData?.crops || [];
  const dp = STATE.districtProfile || {};
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  win.document.write(`<!doctype html><html><head><title>KrishiBharat Farm Advisory — ${esc(STATE.selectedDistrict)}</title>
  <style>body{font-family:system-ui,sans-serif;padding:28px;max-width:820px;margin:0 auto;color:#0f172a}h1{color:#0f3626}h2{color:#145338;border-bottom:2px solid #d5ecdf;padding-bottom:4px;margin-top:20px;font-size:16px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #e2e8f0;padding:7px;text-align:left}th{background:#eef7f2}</style></head><body>
  <h1>KrishiBharat — Farm Advisory Report</h1>
  <p style="font-size:12px;color:#475569">Farmer: <strong>${esc(STATE.user?.name)}</strong> • ${esc(STATE.selectedDistrict)}, ${esc(STATE.selectedState)} • ${today}</p>
  <h2>1. Farm & Soil Profile</h2>
  <p style="font-size:13px"><strong>${esc(p.farm_name)}</strong> (${p.total_acres || 0} ac) • Soil: ${esc(p.soil_type)} (pH ${p.soil_ph || '-'}) • N:${p.soil_n || 0} P:${p.soil_p || 0} K:${p.soil_k || 0}</p>
  <h2>2. Weather Alerts</h2>
  <ul>${(STATE.weather?.alerts || []).map((a) => `<li><strong>${esc(a.title)}:</strong> ${esc(a.action)}</li>`).join('')}</ul>
  <h2>3. Current Season (${esc(dp.current_season)}) District Trends — ${esc(STATE.selectedDistrict)}</h2>
  <ul>${(dp.active_season_crops || []).slice(0, 5).map((c) => `<li><strong>${esc(c.crop)}</strong> — ${c.area_share_pct}% share (${esc(c.trend)}) • Avg ${c.avg_yield_t_ha} t/ha</li>`).join('')}</ul>
  <h2>4. Active Plots & Task Schedule</h2>
  <table><thead><tr><th>Due Date</th><th>Field & Crop</th><th>Task</th><th>Status</th></tr></thead><tbody>
  ${STATE.farmTasks.slice(0, 10).map((tk) => `<tr><td>${esc(tk.due_date)}</td><td>${esc(tk.field_name)} (${esc(tk.crop_name)})</td><td>${esc(tk.task_title)}</td><td>${tk.is_done ? 'Done' : 'Upcoming'}</td></tr>`).join('')}
  </tbody></table>
  <script>setTimeout(()=>window.print(),300);</script></body></html>`);
  win.document.close();
}

// ---------------- AI TOOLS ----------------
function switchAiTab(tab) {
  document.querySelectorAll('.ai-panel').forEach((p) => p.classList.add('hidden'));
  document.getElementById(`ai-tab-${tab}`).classList.remove('hidden');
  document.querySelectorAll('#ai-subnav .sub-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.side-link[data-sec="ai"]').forEach((b) => b.classList.toggle('active', b.dataset.sub === tab));
  if (tab === 'market') loadMarket('Wheat');
}

const SLIDER_DEFS = [
  { id: 'cs-n', label: 'Nitrogen (N)', min: 0, max: 140, step: 1, val: 70, unit: 'kg/ha' },
  { id: 'cs-p', label: 'Phosphorus (P)', min: 5, max: 140, step: 1, val: 42, unit: 'kg/ha' },
  { id: 'cs-k', label: 'Potassium (K)', min: 5, max: 200, step: 1, val: 50, unit: 'kg/ha' },
  { id: 'cs-ph', label: 'Soil pH', min: 4.5, max: 9.0, step: 0.1, val: 6.9, unit: '' },
  { id: 'cs-t', label: 'Avg Temp', min: 10, max: 42, step: 0.5, val: 25, unit: '°C' },
  { id: 'cs-h', label: 'Humidity', min: 20, max: 95, step: 1, val: 65, unit: '%' },
  { id: 'cs-r', label: 'Seasonal Rainfall', min: 30, max: 300, step: 5, val: 150, unit: 'mm' },
];

function buildCropSliders() {
  document.getElementById('crop-sliders').innerHTML = SLIDER_DEFS.map((s) => `
    <div>
      <div class="flex-row" style="justify-content:space-between;font-size:0.78rem"><span>${s.label}</span><strong id="${s.id}-v">${s.val} ${s.unit}</strong></div>
      <input id="${s.id}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.val}" oninput="document.getElementById('${s.id}-v').textContent=this.value+' ${s.unit}'" />
    </div>`).join('');
  syncCropSlidersToState();
}

function syncCropSlidersToState() {
  const info = STATE.states.find((s) => s.name === STATE.selectedState);
  if (!info) return;
  const setS = (id, v, u) => {
    const el = document.getElementById(id);
    if (el) { el.value = v; document.getElementById(`${id}-v`).textContent = `${v} ${u}`; }
  };
  setS('cs-n', info.default_npk.N, 'kg/ha');
  setS('cs-p', info.default_npk.P, 'kg/ha');
  setS('cs-k', info.default_npk.K, 'kg/ha');
  setS('cs-ph', info.default_npk.ph, '');
  setS('cs-t', info.avg_temp, '°C');
  setS('cs-h', info.avg_humidity, '%');
  setS('cs-r', Math.min(290, Math.round(info.annual_rainfall_mm / 5)), 'mm');
}

function syncAiCropDistricts() {
  const st = document.getElementById('ai-crop-state').value;
  const dists = STATE.stateDistricts[st] || ['District'];
  document.getElementById('ai-crop-district').innerHTML = dists.map((d) => `<option>${esc(d)}</option>`).join('');
  mountCustomSelect('ai-crop-district', () => '');
}

async function runCropAI() {
  const out = document.getElementById('ai-crop-result');
  out.innerHTML = `<div class="card empty-state">Running 2-Section Crop AI for ${esc(document.getElementById('ai-crop-district').value)}...</div>`;
  try {
    const payload = {
      user_id: STATE.user.id,
      state: document.getElementById('ai-crop-state').value,
      district: document.getElementById('ai-crop-district').value,
      season: document.getElementById('ai-crop-season').value,
      water_availability: document.getElementById('ai-crop-water').value,
      farmer_goal: document.getElementById('ai-crop-goal').value,
      N: parseFloat(document.getElementById('cs-n').value),
      P: parseFloat(document.getElementById('cs-p').value),
      K: parseFloat(document.getElementById('cs-k').value),
      ph: parseFloat(document.getElementById('cs-ph').value),
      temperature: parseFloat(document.getElementById('cs-t').value),
      humidity: parseFloat(document.getElementById('cs-h').value),
      rainfall: parseFloat(document.getElementById('cs-r').value),
    };
    const res = await apiFetch('/ai/recommend-crop', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });

    const sec1 = (res.locally_grown_recommendations || []).map((r, i) => `
      <div class="subcard-white">
        <div class="flex-row" style="justify-content:space-between">
          <div><span class="badge badge-dark">#${i + 1}</span> <strong>${esc(r.crop_name)}</strong> <span class="badge badge-green">${r.area_share_pct}% farmland</span></div>
          <strong style="color:#34d399">${r.india_suitability_score}% Fit</strong>
        </div>
        <div class="muted-xs mt-2"><strong>Varieties:</strong> ${esc((r.recommended_varieties || []).join(', '))}</div>
        <div class="flex-row mt-2" style="justify-content:space-between;font-size:0.78rem">
          <span>Water: <strong>${esc(r.water_need)}</strong> • Est. Profit: <strong>₹${r.est_profit_per_acre_inr.toLocaleString()}/ac</strong></span>
          <button class="link-btn" onclick="switchSection('simulators','planning')">Simulate →</button>
        </div>
      </div>`).join('');

    const sec2 = (res.exploratory_ai_recommendations || []).map((r, i) => `
      <div class="subcard-earth">
        <div class="flex-row" style="justify-content:space-between">
          <div><span class="badge badge-amber">#${i + 1}</span> <strong>${esc(r.crop_name)}</strong> <span class="muted-xs">${esc(r.local_name)}</span></div>
          <strong style="color:#fbbf24">${r.ml_probability_pct}% ML</strong>
        </div>
        <div class="muted-xs mt-2"><strong>Varieties:</strong> ${esc((r.recommended_varieties || []).join(', '))} • Est. Profit: ₹${r.est_profit_per_acre_inr.toLocaleString()}/ac</div>
      </div>`).join('');

    out.innerHTML = `
      <div class="card stack-sm" style="border:1px solid rgba(52,211,153,0.45)">
        <span class="badge badge-dark" style="width:fit-content">Section 1 • Locally Proven in ${esc(res.district)}, ${esc(res.state)}</span>
        <h3>Best Choices From What Farmers Usually Grow Here</h3>
        ${sec1 || '<p class="muted-xs">No local district history — see Section 2.</p>'}
      </div>
      <div class="card stack-sm" style="border:1px solid rgba(251,191,36,0.35)">
        <span class="badge badge-amber" style="width:fit-content">Section 2 • Exploratory Pure ML Suggestions</span>
        <h3>Alternative Crop Ideas From Soil NPK &amp; Climate</h3>
        ${sec2}
      </div>
      ${renderReportsHtml(res.source_reports)}`;
  } catch (e) {
    out.innerHTML = `<div class="alert-box alert-high">Crop AI Error: ${esc(e.message)}</div>`;
  }
}

// Disease Scanner
async function loadDiseaseEngines() {
  const eng = await apiFetch('/ai/disease-engines');
  document.getElementById('disease-engines-bar').innerHTML = `
    <strong>100% Local Offline Dual-Model Pipeline (Zero API Keys):</strong>
    <div class="flex-wrap">${Object.values(eng).map((e) => `<span class="badge badge-green">● ${esc(e.name)}</span>`).join('')}</div>`;
}

function previewDiseaseFile(input) {
  const f = input.files?.[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  document.getElementById('disease-preview-box').innerHTML = `<img src="${url}" class="preview-img" alt="Leaf preview" />`;
}

async function runDiseaseScan() {
  const file = document.getElementById('disease-file').files?.[0];
  if (!file) { alert('Please upload a crop leaf image first.'); return; }
  const btn = document.getElementById('btn-scan-leaf');
  btn.textContent = 'Scanning with Dual-ONNX...';
  try {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('crop_hint', document.getElementById('disease-hint').value);
    const res = await apiFetch('/ai/identify-disease', { method: 'POST', body: fd });
    document.getElementById('ai-disease-result').innerHTML = `
      <div class="card stack-sm">
        <div class="flex-row" style="justify-content:space-between;flex-wrap:wrap">
          <span class="badge badge-dark">✨ Answered By: ${esc(res.engine_used)}</span>
          <div class="flex-row"><span class="badge badge-amber">Severity: ${esc(res.severity)}</span><span class="badge badge-green">${res.top_prediction.confidence_pct}%</span></div>
        </div>
        <h2 style="font-size:1.35rem">${esc(res.top_prediction.label)}</h2>
        <p style="font-size:0.86rem;margin:0">${esc(res.summary)}</p>
        <div class="alert-box alert-low">
          <strong>${esc(res.confidence_note)}</strong>
          <ul style="margin:6px 0 0;padding-left:18px">${(res.routing_trace || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
        <div class="row-2">
          <div class="subcard-green"><strong>Organic &amp; IPM Steps</strong><ul style="padding-left:16px;font-size:0.78rem">${res.organic_next_steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
          <div class="subcard-earth"><strong>Targeted Spray Precautions</strong><ul style="padding-left:16px;font-size:0.78rem">${res.chemical_next_steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        </div>
      </div>
      ${renderReportsHtml(res.source_reports)}`;
  } catch (e) {
    document.getElementById('ai-disease-result').innerHTML = `<div class="alert-box alert-high">${esc(e.message)}</div>`;
  } finally { btn.textContent = '🔍 Identify Disease'; }
}

// Yield ML
function syncYieldDistricts() {
  const st = document.getElementById('y-state').value;
  const dists = STATE.stateDistricts[st] || ['District'];
  document.getElementById('y-district').innerHTML = dists.map((d) => `<option>${esc(d)}</option>`).join('');
  mountCustomSelect('y-district', () => '');
}

async function runYieldML() {
  const res = await apiFetch('/ai/predict-yield', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: STATE.user.id,
      state: document.getElementById('y-state').value,
      district: document.getElementById('y-district').value,
      crop: document.getElementById('y-crop').value,
      season: document.getElementById('y-season').value,
      area_acres: parseFloat(document.getElementById('y-acres').value),
      rainfall_factor: parseFloat(document.getElementById('y-rain').value),
      management_level: document.getElementById('y-mgmt').value,
    }),
  });
  document.getElementById('ai-yield-result').innerHTML = `
    <div class="card stack-sm">
      <div class="flex-row" style="justify-content:space-between">
        <div><div class="lbl-up">${esc(res.district)}, ${esc(res.state)} • ${esc(res.season)}</div><h2>${esc(res.crop)} (${res.area_acres} Acres)</h2></div>
        <span class="badge badge-green">Test R²: ${(res.model_info.test_r2 * 100).toFixed(1)}%</span>
      </div>
      <div class="kpi-3">
        <div class="kpi-box dark"><div class="muted-light">Total Harvest</div><div class="kpi-val" style="color:#fde68a">${res.total_harvest_quintals} qtl</div><div class="muted-light">(${res.total_harvest_tonnes} tonnes)</div></div>
        <div class="kpi-box"><div class="muted-xs">Yield / Acre</div><div class="kpi-val">${res.expected_yield_qtl_acre} qtl</div><div class="muted-xs">${res.expected_yield_t_ha} t/ha</div></div>
        <div class="kpi-box"><div class="muted-xs">India Median</div><div class="kpi-val">${res.india_historical_median_t_ha} t/ha</div></div>
      </div>
    </div>
    ${renderReportsHtml(res.source_reports)}`;
}

// Soil & Fertilizer
async function runSoilAI() {
  const res = await apiFetch('/ai/soil-fertilizer', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: STATE.user.id,
      soil_type: document.getElementById('s-soil').value,
      crop_type: document.getElementById('s-crop').value,
      nitrogen: parseFloat(document.getElementById('s-n').value) || 40,
      phosphorus: parseFloat(document.getElementById('s-p').value) || 25,
      potassium: parseFloat(document.getElementById('s-k').value) || 35,
      ph: parseFloat(document.getElementById('s-ph').value) || 7.0,
      moisture: parseFloat(document.getElementById('s-moist').value) || 42,
      temperature: 25, humidity: 62,
      area_acres: parseFloat(document.getElementById('s-acres').value) || 4,
    }),
  });
  document.getElementById('ai-soil-result').innerHTML = `
    <div class="card stack-sm">
      <div class="flex-row" style="justify-content:space-between">
        <div><div class="lbl-up">Recommended Primary Fertilizer</div><h2>${esc(res.primary_fertilizer)}</h2></div>
        <div style="text-align:right"><strong style="color:#34d399;font-size:1.1rem">${res.dosage_kg_per_acre} kg / acre</strong><div class="muted-xs">Total field: ${res.total_kg_for_field} kg</div></div>
      </div>
      <div class="alert-box alert-low"><strong>pH Guidance:</strong> ${esc(res.ph_guidance)}</div>
      <div class="row-2">
        <div class="subcard-earth"><strong>Split Application Schedule</strong><ul style="padding-left:16px;font-size:0.78rem">${res.application_schedule.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        <div class="subcard-green"><strong>Organic Alternatives</strong><ul style="padding-left:16px;font-size:0.78rem">${res.organic_alternatives.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
      </div>
    </div>
    ${renderReportsHtml(res.source_reports)}`;
}

// APMC Markets (Chart.js)
async function loadMarket(commodity) {
  const m = await apiFetch(`/market/insights?commodity=${encodeURIComponent(commodity)}`);
  document.getElementById('market-window').textContent = `Best Selling Window: ${m.data.best_sell_window}`;
  document.getElementById('market-pills').innerHTML = m.commodities.map((c) =>
    `<button class="chip ${c === m.selected ? 'active' : ''}" onclick="loadMarket('${esc(c)}')">${esc(c)}</button>`
  ).join('');
  document.getElementById('market-reports').innerHTML = renderReportsHtml(m.source_reports);

  const colors = ['#818cf8', '#22d3ee', '#34d399', '#fbbf24'];
  const datasets = m.data.mandis.map((md, idx) => ({
    label: md.mandi, data: md.trend, borderColor: colors[idx % colors.length], tension: 0.3, borderWidth: 2.5,
  }));
  if (m.data.msp) {
    datasets.push({ label: `Govt MSP (₹${m.data.msp})`, data: m.months.map(() => m.data.msp), borderColor: '#dc2626', borderDash: [6, 5], borderWidth: 2, pointRadius: 0 });
  }
  if (STATE.marketChart) STATE.marketChart.destroy();
  STATE.marketChart = new Chart(document.getElementById('market-chart'), {
    type: 'line',
    data: { labels: m.months, datasets },
    options: { responsive: true, maintainAspectRatio: false },
  });
}

// Voice Farming Assistant
function initChatGreeting() {
  const el = document.getElementById('chat-messages');
  el.innerHTML = `<div class="bubble bubble-ai">Namaste! I'm your All-India Voice Farming Assistant grounded in ICAR, TNAU, IIWBR &amp; NRRI reports. Ask about sowing, AWD paddy, cotton IPM, soil health, or blight control for ${esc(STATE.selectedState)}.</div>`;
}

function handleChatSubmit(e) {
  e.preventDefault();
  const inp = document.getElementById('chat-input');
  if (!inp.value.trim()) return;
  askAssistant(inp.value.trim());
  inp.value = '';
}

async function askAssistant(q) {
  const box = document.getElementById('chat-messages');
  box.insertAdjacentHTML('beforeend', `<div class="bubble bubble-user">${esc(q)}</div>`);
  box.scrollTop = box.scrollHeight;
  const res = await apiFetch('/ai/assistant', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: STATE.user.id, question: q, state: STATE.selectedState,
      soil_type: STATE.farmData?.profile?.soil_type || 'Alluvial',
      crops: (STATE.farmData?.crops || []).map((c) => c.crop_name),
    }),
  });
  const safeReply = esc(res.answer).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  const encodedTxt = encodeURIComponent(res.answer.replace(/\*\*/g, ''));
  box.insertAdjacentHTML('beforeend', `
    <div class="bubble bubble-ai">
      <div>${safeReply}</div>
      <div class="mt-2"><button class="btn btn-soft btn-xs" onclick="speakText(decodeURIComponent('${encodedTxt}'))">🔊 Listen</button></div>
      <div class="mt-2">${renderReportsHtml(res.source_reports)}</div>
    </div>`);
  box.scrollTop = box.scrollHeight;
}

function speakText(txt) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = SPEECH_LANGS[STATE.lang] || 'en-IN';
  window.speechSynthesis.speak(u);
}

function startVoiceInput() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { alert('Voice input works in Chrome / Edge browsers.'); return; }
  const rec = new SR();
  rec.lang = SPEECH_LANGS[STATE.lang] || 'en-IN';
  const btn = document.getElementById('btn-mic');
  btn.textContent = '🔴';
  rec.onresult = (e) => {
    const spoken = e.results?.[0]?.[0]?.transcript || '';
    if (spoken) askAssistant(spoken);
    btn.textContent = '🎤';
  };
  rec.onerror = () => { btn.textContent = '🎤'; };
  rec.onend = () => { btn.textContent = '🎤'; };
  rec.start();
}

// ---------------- 6 LOCATION-SYNCED SIMULATORS ----------------
function getLocalCrops() {
  const dp = STATE.districtProfile;
  const list = (dp?.active_season_crops?.length ? dp.active_season_crops : dp?.grown_crops || []).map((c) => c.crop);
  return list.length ? list : ['Rice', 'Wheat', 'Maize', 'Cotton', 'Sugarcane', 'Soybean'];
}

function switchSimTab(tab) {
  if (STATE.pestTimer) { clearInterval(STATE.pestTimer); STATE.pestTimer = null; }
  STATE.activeSimTab = tab;
  document.querySelectorAll('#sim-subnav .sub-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.side-link[data-sec="simulators"]').forEach((b) => b.classList.toggle('active', b.dataset.sub === tab));
  renderSimulatorTab(tab);
}

function renderSimulatorTab(tab) {
  const crops = getLocalCrops();
  const stInfo = STATE.states.find((s) => s.name === STATE.selectedState);
  document.getElementById('sim-sync-banner').innerHTML = `
    <span><strong>Location-Synced Simulators:</strong> Tailored to <strong>${esc(STATE.selectedDistrict)}, ${esc(STATE.selectedState)}</strong> (${esc(stInfo?.soil_type || 'Local')} soil).</span>
    <span>Local crops: <strong>${esc(crops.slice(0, 5).join(', '))}</strong></span>`;
  const cropOpts = crops.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  const el = document.getElementById('sim-content');

  if (tab === 'planning') {
    el.innerHTML = `
      <div class="grid-12">
        <div class="col-4 card stack-sm">
          <h2>Farm Profit &amp; Cashflow</h2>
          <div><label>Crop Grown in ${esc(STATE.selectedDistrict)}</label><select id="sp-crop" class="input" onchange="runSimPlanning()">${cropOpts}</select></div>
          <div><label>Acres: <strong id="sp-ac-v">4</strong></label><input id="sp-ac" type="range" min="1" max="25" step="0.5" value="4" oninput="document.getElementById('sp-ac-v').textContent=this.value;runSimPlanning()"/></div>
          <div><label>Sowing Month: <strong id="sp-mo-v">7</strong></label><input id="sp-mo" type="range" min="1" max="12" value="7" oninput="document.getElementById('sp-mo-v').textContent=this.value;runSimPlanning()"/></div>
          <div><label>Seed Cost (₹/ac): <strong id="sp-sd-v">2500</strong></label><input id="sp-sd" type="range" min="500" max="15000" step="500" value="2500" oninput="document.getElementById('sp-sd-v').textContent=this.value;runSimPlanning()"/></div>
          <div><label>Fertilizer (₹/ac): <strong id="sp-ft-v">6000</strong></label><input id="sp-ft" type="range" min="1000" max="25000" step="500" value="6000" oninput="document.getElementById('sp-ft-v').textContent=this.value;runSimPlanning()"/></div>
          <div><label>Labor (₹/ac): <strong id="sp-lb-v">11500</strong></label><input id="sp-lb" type="range" min="2000" max="35000" step="1000" value="11500" oninput="document.getElementById('sp-lb-v').textContent=this.value;runSimPlanning()"/></div>
        </div>
        <div class="col-8 stack-md" id="sim-planning-out"></div>
      </div>`;
    runSimPlanning();
  } else if (tab === 'irrigation') {
    el.innerHTML = `
      <div class="grid-12">
        <div class="col-4 card stack-sm">
          <h2>Irrigation &amp; Moisture Tank</h2>
          <div><label>Crop</label><select id="si-crop" class="input" onchange="runSimIrr()">${cropOpts}</select></div>
          <div><label>Method</label><select id="si-method" class="input" onchange="runSimIrr()"><option>Flood / Furrow</option><option>AWD (Alternate Wetting &amp; Drying)</option><option>Sprinkler</option><option selected>Inline Drip</option></select></div>
          <div><label>Interval (Days): <strong id="si-int-v">3</strong></label><input id="si-int" type="range" min="1" max="14" value="3" oninput="document.getElementById('si-int-v').textContent=this.value;runSimIrr()"/></div>
          <div><label>Depth (mm): <strong id="si-mm-v">16</strong></label><input id="si-mm" type="range" min="6" max="50" step="2" value="16" oninput="document.getElementById('si-mm-v').textContent=this.value;runSimIrr()"/></div>
        </div>
        <div class="col-8 stack-md" id="sim-irr-out"></div>
      </div>`;
    runSimIrr();
  } else if (tab === 'climate') {
    el.innerHTML = `
      <div class="grid-12">
        <div class="col-4 card stack-sm">
          <h2>Climate &amp; Monsoon Stress</h2>
          <div><label>Crop</label><select id="sc-crop" class="input" onchange="runSimClim()">${cropOpts}</select></div>
          <div><label>Temp Shift (°C): <strong id="sc-t-v">1.5</strong></label><input id="sc-t" type="range" min="-1" max="4" step="0.5" value="1.5" oninput="document.getElementById('sc-t-v').textContent=this.value;runSimClim()"/></div>
          <div><label>Rain Change (%): <strong id="sc-r-v">-15</strong></label><input id="sc-r" type="range" min="-45" max="50" step="5" value="-15" oninput="document.getElementById('sc-r-v').textContent=this.value;runSimClim()"/></div>
          <div><label>Monsoon Delay (Days): <strong id="sc-d-v">12</strong></label><input id="sc-d" type="range" min="0" max="35" value="12" oninput="document.getElementById('sc-d-v').textContent=this.value;runSimClim()"/></div>
        </div>
        <div class="col-8 stack-md" id="sim-clim-out"></div>
      </div>`;
    runSimClim();
  } else if (tab === 'pest') {
    el.innerHTML = `
      <div class="grid-12">
        <div class="col-4 card stack-sm">
          <h2>Animated Pest Outbreak Map</h2>
          <div><label>Pest</label><select id="spe-name" class="input" onchange="runSimPest()"><option>Fall Armyworm (Maize)</option><option>Brown Planthopper (Paddy)</option><option>Pink Bollworm (Cotton)</option><option>Yellow Rust / Aphids (Wheat)</option><option>Tomato Leaf Miner / Whitefly</option></select></div>
          <div><label>Intervention</label><select id="spe-type" class="input" onchange="runSimPest()"><option>None (No Action)</option><option>Neem / Bio-IPM + Pheromone Traps</option><option>Targeted ETL Spray</option><option selected>Integrated IPM + Early Scouting</option></select></div>
          <div><label>Start Action Day: <strong id="spe-day-v">9</strong></label><input id="spe-day" type="range" min="3" max="24" step="3" value="9" oninput="document.getElementById('spe-day-v').textContent=this.value;runSimPest()"/></div>
          <div><label>Initial Infestation %: <strong id="spe-inf-v">4</strong></label><input id="spe-inf" type="range" min="1" max="20" value="4" oninput="document.getElementById('spe-inf-v').textContent=this.value;runSimPest()"/></div>
        </div>
        <div class="col-8 stack-md" id="sim-pest-out"></div>
      </div>`;
    runSimPest();
  } else if (tab === 'greenhouse') {
    const defT = Math.min(42, Math.round((stInfo?.avg_temp || 28) + 4));
    const defH = Math.round(stInfo?.avg_humidity || 72);
    el.innerHTML = `
      <div class="grid-12">
        <div class="col-5 card stack-sm">
          <h2>Visual Polyhouse Chamber</h2>
          <div><label>Outside Temp (°C): <strong id="sg-t-v">${defT}</strong></label><input id="sg-t" type="range" min="16" max="44" step="0.5" value="${defT}" oninput="document.getElementById('sg-t-v').textContent=this.value;runSimGH()"/></div>
          <div><label>Outside Humidity (%): <strong id="sg-h-v">${defH}</strong></label><input id="sg-h" type="range" min="30" max="95" value="${defH}" oninput="document.getElementById('sg-h-v').textContent=this.value;runSimGH()"/></div>
          <div><label>Ventilation Open (%): <strong id="sg-v-v">55</strong></label><input id="sg-v" type="range" min="0" max="100" step="5" value="55" oninput="document.getElementById('sg-v-v').textContent=this.value;runSimGH()"/></div>
          <div><label>Shade Net Cover (%): <strong id="sg-s-v">50</strong></label><input id="sg-s" type="range" min="0" max="75" step="5" value="50" oninput="document.getElementById('sg-s-v').textContent=this.value;runSimGH()"/></div>
        </div>
        <div class="col-7 stack-md" id="sim-gh-out"></div>
      </div>`;
    runSimGH();
  } else if (tab === 'whatif') {
    el.innerHTML = `
      <div class="stack-md">
        <div class="row-2">
          <div class="card stack-xs">
            <h3>Plan A (Traditional)</h3>
            <div class="row-2">
              <select id="wa-crop" class="input" onchange="runSimWhatIf()">${cropOpts}</select>
              <select id="wa-var" class="input" onchange="runSimWhatIf()"><option selected>Local Traditional</option><option>Certified Hybrid</option><option>Stress-Tolerant Improved</option></select>
              <select id="wa-irr" class="input" onchange="runSimWhatIf()"><option selected>Flood / Furrow</option><option>AWD</option><option>Sprinkler</option><option>Inline Drip</option></select>
              <select id="wa-fert" class="input" onchange="runSimWhatIf()"><option>Low (-30%)</option><option selected>Recommended</option><option>High (+25%)</option></select>
            </div>
          </div>
          <div class="card stack-xs">
            <h3>Plan B (Modern Drip/AWD)</h3>
            <div class="row-2">
              <select id="wb-crop" class="input" onchange="runSimWhatIf()">${cropOpts}</select>
              <select id="wb-var" class="input" onchange="runSimWhatIf()"><option>Local Traditional</option><option>Certified Hybrid</option><option selected>Stress-Tolerant Improved</option></select>
              <select id="wb-irr" class="input" onchange="runSimWhatIf()"><option>Flood / Furrow</option><option>AWD</option><option>Sprinkler</option><option selected>Inline Drip</option></select>
              <select id="wb-fert" class="input" onchange="runSimWhatIf()"><option>Low (-30%)</option><option selected>Recommended</option><option>High (+25%)</option></select>
            </div>
          </div>
        </div>
        <div id="sim-whatif-out" class="stack-md"></div>
      </div>`;
    runSimWhatIf();
  }
  el.querySelectorAll('select').forEach((sel) => {
    const id = sel.id || '';
    const fn = id.includes('crop') ? getCropIcon : id.includes('irr') || id.includes('method') ? () => '💧' : id.includes('fert') ? () => '🧪' : id.includes('spe-name') ? () => '🐛' : () => '⚙️';
    mountCustomSelect(id, fn, sel);
  });
}

async function runSimPlanning() {
  const res = await apiFetch('/simulators/farm-planning', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      crop: document.getElementById('sp-crop').value,
      area_acres: parseFloat(document.getElementById('sp-ac').value),
      planting_month: parseInt(document.getElementById('sp-mo').value, 10),
      seed_cost_acre: parseFloat(document.getElementById('sp-sd').value),
      fertilizer_cost_acre: parseFloat(document.getElementById('sp-ft').value),
      labor_cost_acre: parseFloat(document.getElementById('sp-lb').value),
      irrigation_cost_acre: 3200,
    }),
  });
  document.getElementById('sim-planning-out').innerHTML = `
    <div class="verdict-banner"><small>What This Means for Your Farm</small>${esc(res.plain_english_verdict)}</div>
    <div class="kpi-4">
      <div class="kpi-box"><div class="muted-xs">Total Cost</div><div class="kpi-val">₹${res.summary.total_expense_inr.toLocaleString()}</div></div>
      <div class="kpi-box"><div class="muted-xs">Harvest</div><div class="kpi-val">${res.summary.estimated_harvest_qtl} qtl</div></div>
      <div class="kpi-box dark"><div class="muted-light">Net Profit</div><div class="kpi-val" style="color:#fde68a">₹${res.summary.estimated_profit_inr.toLocaleString()}</div></div>
      <div class="kpi-box"><div class="muted-xs">ROI / Breakeven</div><div class="kpi-val" style="color:#34d399">${res.summary.roi_pct}%</div><div class="muted-xs">₹${res.summary.breakeven_price_qtl}/qtl</div></div>
    </div>
    <div class="card"><div class="chart-wrap"><canvas id="sim-plan-chart"></canvas></div></div>
    ${renderReportsHtml(res.source_reports)}`;
  if (STATE.simCharts.plan) STATE.simCharts.plan.destroy();
  STATE.simCharts.plan = new Chart(document.getElementById('sim-plan-chart'), {
    type: 'line',
    data: { labels: res.cashflow_timeline.map((r) => r.month), datasets: [{ label: 'Cumulative Cashflow (₹)', data: res.cashflow_timeline.map((r) => r.cumulative_cashflow), borderColor: '#818cf8', backgroundColor: 'rgba(99,102,241,0.22)', fill: true, tension: 0.3 }] },
    options: { responsive: true, maintainAspectRatio: false },
  });
}

async function runSimIrr() {
  const stInfo = STATE.states.find((s) => s.name === STATE.selectedState);
  const res = await apiFetch('/simulators/irrigation', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      crop: document.getElementById('si-crop').value, area_acres: 4,
      method: document.getElementById('si-method').value,
      interval_days: parseInt(document.getElementById('si-int').value, 10),
      mm_per_event: parseFloat(document.getElementById('si-mm').value),
      soil_type: stInfo?.soil_type || 'Alluvial',
    }),
  });
  document.getElementById('sim-irr-out').innerHTML = `
    <div class="verdict-banner"><small>What This Means for Your Farm</small>${esc(res.plain_english_verdict)}</div>
    <div class="grid-12">
      <div class="col-4 card" style="text-align:center">
        <strong>Root-Zone Soil Moisture</strong>
        <div class="tank-shell"><div class="tank-fill" style="height:${Math.min(100, res.summary.root_moisture_pct)}%"></div><div class="tank-label">${res.summary.root_moisture_pct}%</div></div>
        <div style="font-size:0.78rem;font-weight:700;color:#34d399">${esc(res.summary.stress_status)}</div>
        <div class="muted-xs" style="color:#38bdf8;font-weight:700">≈ ${res.summary.tankers_saved_10kl.toLocaleString()} water tankers saved!</div>
      </div>
      <div class="col-8 card"><div class="chart-wrap"><canvas id="sim-irr-chart"></canvas></div></div>
    </div>
    ${renderReportsHtml(res.source_reports)}`;
  if (STATE.simCharts.irr) STATE.simCharts.irr.destroy();
  STATE.simCharts.irr = new Chart(document.getElementById('sim-irr-chart'), {
    type: 'bar',
    data: { labels: res.method_comparison.map((m) => m.method), datasets: [{ label: 'Water Use (kL)', data: res.method_comparison.map((m) => m.water_kl), backgroundColor: '#0284c7', borderRadius: 8 }] },
    options: { responsive: true, maintainAspectRatio: false },
  });
}

async function runSimClim() {
  const res = await apiFetch('/simulators/climate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      crop: document.getElementById('sc-crop').value, area_acres: 4,
      temp_delta_c: parseFloat(document.getElementById('sc-t').value),
      rainfall_delta_pct: parseFloat(document.getElementById('sc-r').value),
      monsoon_delay_days: parseInt(document.getElementById('sc-d').value, 10),
    }),
  });
  document.getElementById('sim-clim-out').innerHTML = `
    <div class="verdict-banner"><small>What This Means for Your Farm</small>${esc(res.plain_english_verdict)}</div>
    <div class="card">
      <div class="chart-wrap"><canvas id="sim-clim-chart"></canvas></div>
      <ul style="font-size:0.8rem;margin-top:12px">${res.adaptations.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
    </div>
    ${renderReportsHtml(res.source_reports)}`;
  if (STATE.simCharts.clim) STATE.simCharts.clim.destroy();
  STATE.simCharts.clim = new Chart(document.getElementById('sim-clim-chart'), {
    type: 'bar',
    data: { labels: res.scenario_comparison.map((s) => s.scenario), datasets: [{ label: 'Projected Profit (₹)', data: res.scenario_comparison.map((s) => s.profit_inr), backgroundColor: '#6366f1', borderRadius: 8 }] },
    options: { responsive: true, maintainAspectRatio: false },
  });
}

async function runSimPest() {
  const stInfo = STATE.states.find((s) => s.name === STATE.selectedState);
  const res = await apiFetch('/simulators/pest-spread', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pest_name: document.getElementById('spe-name').value,
      initial_infected_pct: parseFloat(document.getElementById('spe-inf').value),
      temperature_c: stInfo?.avg_temp || 28,
      humidity_pct: stInfo?.avg_humidity || 74,
      intervention_day: parseInt(document.getElementById('spe-day').value, 10),
      intervention_type: document.getElementById('spe-type').value,
    }),
  });
  STATE.pestTimeline = res.timeline || [];
  STATE.pestDayIdx = STATE.pestTimeline.length - 1;
  document.getElementById('sim-pest-out').innerHTML = `
    <div class="verdict-banner"><small>What This Means for Your Farm</small>${esc(res.plain_english_verdict)}</div>
    <div class="card stack-sm">
      <div class="flex-row" style="justify-content:space-between;flex-wrap:wrap">
        <div class="flex-row">
          <button class="btn btn-primary btn-sm" id="btn-pest-play" onclick="togglePestPlay()">▶ Play 30-Day Spread</button>
          <span class="badge badge-green" id="pest-day-lbl">Day 30</span>
        </div>
        <input id="pest-scrub" type="range" min="0" max="${STATE.pestTimeline.length - 1}" value="${STATE.pestDayIdx}" style="width:180px" oninput="STATE.pestDayIdx=parseInt(this.value,10);renderPestGrids()"/>
      </div>
      <div class="row-2" id="pest-grids-wrap"></div>
      <div class="chart-wrap" style="height:200px"><canvas id="sim-pest-chart"></canvas></div>
    </div>
    ${renderReportsHtml(res.source_reports)}`;
  renderPestGrids();
  if (STATE.simCharts.pest) STATE.simCharts.pest.destroy();
  STATE.simCharts.pest = new Chart(document.getElementById('sim-pest-chart'), {
    type: 'line',
    data: {
      labels: res.timeline.map((r) => r.day),
      datasets: [
        { label: 'No Action (%)', data: res.timeline.map((r) => r.no_action_pct), borderColor: '#dc2626', tension: 0.3 },
        { label: 'With Intervention (%)', data: res.timeline.map((r) => r.with_intervention_pct), borderColor: '#16a34a', tension: 0.3 },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false },
  });
}

function renderPestGrids() {
  const snap = STATE.pestTimeline[STATE.pestDayIdx];
  if (!snap) return;
  document.getElementById('pest-day-lbl').textContent = `Viewing: ${snap.day}`;
  document.getElementById('pest-scrub').value = STATE.pestDayIdx;
  const mkGrid = (g) => `<div class="pest-grid">${g.flat().map((c) => `<div class="pest-cell" style="background:${c ? '#ef4444' : '#10b981'}"></div>`).join('')}</div>`;
  document.getElementById('pest-grids-wrap').innerHTML = `
    <div class="alert-box alert-high" style="display:flex;flex-direction:column;align-items:center"><strong>Untreated (${snap.no_action_pct}% damaged)</strong>${mkGrid(snap.grid_no_action)}</div>
    <div class="alert-box alert-good" style="display:flex;flex-direction:column;align-items:center"><strong>With Action (${snap.with_intervention_pct}% damaged)</strong>${mkGrid(snap.grid_with_action)}</div>`;
}

function togglePestPlay() {
  const btn = document.getElementById('btn-pest-play');
  if (STATE.pestTimer) { clearInterval(STATE.pestTimer); STATE.pestTimer = null; btn.textContent = '▶ Play 30-Day Spread'; return; }
  btn.textContent = '⏸ Pause';
  STATE.pestTimer = setInterval(() => {
    STATE.pestDayIdx = (STATE.pestDayIdx + 1) % STATE.pestTimeline.length;
    renderPestGrids();
  }, 600);
}

async function runSimGH() {
  const res = await apiFetch('/simulators/greenhouse', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      crop: getLocalCrops()[0],
      temperature_c: parseFloat(document.getElementById('sg-t').value),
      humidity_pct: parseFloat(document.getElementById('sg-h').value),
      ventilation_pct: parseFloat(document.getElementById('sg-v').value),
      shade_net_pct: parseFloat(document.getElementById('sg-s').value),
    }),
  });
  const shade = document.getElementById('sg-s').value;
  const vent = document.getElementById('sg-v').value;
  document.getElementById('sim-gh-out').innerHTML = `
    <div class="verdict-banner"><small>What This Means for Your Farm</small>${esc(res.plain_english_verdict)}</div>
    <div class="card">
      <div class="polyhouse-box">
        <div class="flex-row" style="justify-content:space-between;font-size:0.78rem;font-weight:700;margin-bottom:8px">
          <span>☀️ Shade Net: ${shade}%</span><span>💨 Vents: ${vent}% Open</span>
        </div>
        <div class="bar-track" style="height:10px;background:rgba(251,191,36,0.25)"><div class="bar-fill" style="width:${shade}%;background:#34d399"></div></div>
        <div class="kpi-3 mt-3">
          <div class="kpi-box" style="text-align:center"><div class="muted-xs">Inside Temp</div><div class="kpi-val">${res.summary.effective_temp_c}°C</div></div>
          <div class="kpi-box" style="text-align:center"><div class="muted-xs">Inside RH</div><div class="kpi-val" style="color:#38bdf8">${res.summary.effective_humidity_pct}%</div></div>
          <div class="kpi-box" style="text-align:center"><div class="muted-xs">VPD (0.8–1.2)</div><div class="kpi-val" style="color:#34d399">${res.summary.vpd_kpa} kPa</div></div>
        </div>
      </div>
      <ul style="font-size:0.8rem;margin-top:12px">${res.advice.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
    </div>
    ${renderReportsHtml(res.source_reports)}`;
}

async function runSimWhatIf() {
  const res = await apiFetch('/simulators/what-if', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plan_a: { label: 'Plan A (Traditional)', crop: document.getElementById('wa-crop').value, area_acres: 4, variety_tier: document.getElementById('wa-var').value, irrigation_method: document.getElementById('wa-irr').value, fertilizer_level: document.getElementById('wa-fert').value },
      plan_b: { label: 'Plan B (Modern Drip/AWD)', crop: document.getElementById('wb-crop').value, area_acres: 4, variety_tier: document.getElementById('wb-var').value, irrigation_method: document.getElementById('wb-irr').value, fertilizer_level: document.getElementById('wb-fert').value },
    }),
  });
  document.getElementById('sim-whatif-out').innerHTML = `
    <div class="verdict-banner flex-row" style="justify-content:space-between;flex-wrap:wrap">
      <div><small>🏆 Winning Strategy</small><strong>${esc(res.recommendation)}</strong></div>
      <span class="pill pill-amber">${esc(res.water_note)}</span>
    </div>
    <div class="row-2">
      ${[res.plan_a, res.plan_b].map((r) => `
        <div class="card" style="${r.label === res.winner ? 'border:1px solid #34d399;background:rgba(16,185,129,0.1)' : ''}">
          <h3>${esc(r.label)} — ${esc(r.crop)}</h3>
          <p class="muted-xs mt-2">Yield: <strong>${r.estimated_yield_qtl} qtl</strong> • Water: <strong>${r.water_use_kl.toLocaleString()} kL</strong></p>
          <p style="font-size:1.1rem;font-weight:800;color:#34d399;margin:8px 0 0">Net Profit: ₹${r.estimated_profit_inr.toLocaleString()} (${r.roi_pct}% ROI)</p>
        </div>`).join('')}
    </div>
    ${renderReportsHtml(res.source_reports)}`;
}

// ---------------- FARMER COMMUNITY ----------------
async function loadCommunity() {
  const qs = new URLSearchParams();
  if (STATE.commGroup) qs.set('group_id', STATE.commGroup);
  if (STATE.commType) qs.set('post_type', STATE.commType);
  const [g, p] = await Promise.all([apiFetch('/community/groups'), apiFetch(`/community/posts${qs.toString() ? '?' + qs : ''}`)]);

  document.getElementById('cp-group').innerHTML = g.groups.map((gr) => `<option value="${gr.id}">${esc(gr.name)}</option>`).join('');
  document.getElementById('comm-groups-list').innerHTML = g.groups.map((gr) => `
    <button class="group-btn ${STATE.commGroup === gr.id ? 'active' : ''}" onclick="STATE.commGroup = STATE.commGroup === ${gr.id} ? null : ${gr.id}; loadCommunity()">
      <div style="font-weight:700;font-size:0.84rem">${esc(gr.name)}</div>
      <div class="muted-xs" style="${STATE.commGroup === gr.id ? 'color:#a7f3d0' : ''}">${esc(gr.region)} • ${gr.member_count} farmers</div>
    </button>`).join('');

  document.getElementById('comm-posts-list').innerHTML = p.posts.map((post) => `
    <div class="card stack-xs">
      <div class="flex-wrap" style="align-items:center;font-size:0.74rem">
        <span class="badge badge-green">${esc(post.post_type.toUpperCase())}</span>
        <strong>${esc(post.state)}</strong> • <span style="color:#34d399">${esc(post.crop)}</span> • by ${esc(post.author_name)}
        <span class="badge ${post.author_role === 'kvk_expert' ? 'badge-dark' : 'badge-earth'}">${post.author_role === 'kvk_expert' ? '🛡️ ICAR-KVK Expert' : 'Farmer Experience'}</span>
      </div>
      <h3>${esc(post.title)}</h3>
      <p style="font-size:0.86rem;margin:4px 0">${esc(post.body)}</p>
      <div class="flex-row" style="font-size:0.76rem">
        <button class="btn btn-outline btn-xs" onclick="upvotePost(${post.id})">👍 ${post.upvotes}</button>
        <span class="muted-xs">💬 ${(post.answers || []).length} answers</span>
        ${post.is_flagged ? '<span class="badge badge-rose">Flagged</span>' : `<button class="link-btn" style="margin-left:auto;color:#9f1239" onclick="flagPost(${post.id})">🚩 Report</button>`}
      </div>
      ${(post.answers || []).map((a) => `
        <div class="answer-box ${a.is_accepted ? 'accepted' : ''}">
          <div class="flex-row" style="justify-content:space-between;margin-bottom:4px">
            <div><strong>${esc(a.author_name)}</strong> ${a.author_role === 'kvk_expert' ? '<span class="badge badge-dark">ICAR-KVK</span>' : ''} ${a.is_accepted ? '<span class="badge badge-green">✓ Useful</span>' : ''}</div>
            ${!a.is_accepted ? `<button class="link-btn" onclick="acceptAnswer(${a.id})">Mark Useful</button>` : ''}
          </div>
          <div>${esc(a.body)}</div>
        </div>`).join('')}
      <div class="inline-form mt-2">
        <input id="ans-${post.id}" class="input input-sm flex-1" placeholder="Write a reply..." />
        <button class="btn btn-outline btn-sm" onclick="replyPost(${post.id})">Reply</button>
      </div>
    </div>`).join('');
}

function filterCommPosts(type, btn) {
  STATE.commType = type;
  btn.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  btn.classList.add('active');
  loadCommunity();
}

async function submitCommunityPost(e) {
  e.preventDefault();
  await apiFetch('/community/posts', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      group_id: parseInt(document.getElementById('cp-group').value, 10),
      post_type: document.getElementById('cp-type').value,
      state: document.getElementById('cp-state').value,
      crop: getLocalCrops()[0],
      title: document.getElementById('cp-title').value,
      body: document.getElementById('cp-body').value,
      author_name: STATE.user.name,
      author_role: STATE.user.role,
    }),
  });
  document.getElementById('new-post-form').reset();
  document.getElementById('new-post-form').classList.add('hidden');
  loadCommunity();
}

async function replyPost(postId) {
  const inp = document.getElementById(`ans-${postId}`);
  if (!inp.value.trim()) return;
  await apiFetch(`/community/posts/${postId}/answers`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: inp.value.trim(), author_name: STATE.user.name, author_role: STATE.user.role }),
  });
  loadCommunity();
}

async function upvotePost(id) { await apiFetch(`/community/posts/${id}/upvote`, { method: 'POST' }); loadCommunity(); }
async function flagPost(id) { await apiFetch(`/community/posts/${id}/flag`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'Reported' }) }); loadCommunity(); }
async function acceptAnswer(id) { await apiFetch(`/community/answers/${id}/accept`, { method: 'POST' }); loadCommunity(); }

// ---------------- SETTINGS, ACCOUNT & ACTIVITY HEATMAP ----------------
function getActivityKey() {
  return `krishibharat_activity_${STATE.user?.id || 'guest'}`;
}

function loadActivityMap() {
  try { return JSON.parse(localStorage.getItem(getActivityKey()) || '{}'); } catch { return {}; }
}

function saveActivityMap(map) {
  localStorage.setItem(getActivityKey(), JSON.stringify(map));
}

function localIsoDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startActivityTracker() {
  const today = localIsoDate();
  const map = loadActivityMap();
  if (!map[today]) map[today] = 1; // record login for today (1 min minimum)
  saveActivityMap(map);

  if (STATE.activityTimer) clearInterval(STATE.activityTimer);
  STATE.activityTimer = setInterval(() => {
    if (!STATE.user || document.hidden) return;
    const d = localIsoDate();
    const m = loadActivityMap();
    m[d] = (m[d] || 0) + 1;
    saveActivityMap(m);
    const secSet = document.getElementById('sec-settings');
    if (secSet && !secSet.classList.contains('hidden')) renderSettingsActivity();
  }, 60000);
}

function syncSettingsDistricts() {
  const stEl = document.getElementById('set-state');
  const distEl = document.getElementById('set-district');
  if (!stEl || !distEl) return;
  const dists = STATE.stateDistricts[stEl.value] || ['District'];
  distEl.innerHTML = dists.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
  if (dists.includes(STATE.selectedDistrict)) distEl.value = STATE.selectedDistrict;
  mountCustomSelect('set-state', () => '');
  mountCustomSelect('set-district', () => '');
}

async function saveAccountRegion() {
  const newSt = document.getElementById('set-state')?.value;
  const newDist = document.getElementById('set-district')?.value;
  const msgEl = document.getElementById('set-region-msg');
  if (!newSt || !newDist) return;

  STATE.selectedState = newSt;
  STATE.selectedDistrict = newDist;
  if (STATE.user) {
    STATE.user.state = newSt;
    STATE.user.district = newDist;
    localStorage.setItem('krishibharat_user', JSON.stringify(STATE.user));
  }
  const ul = document.getElementById('sidebar-user-loc');
  if (ul) ul.textContent = `${newDist}, ${newSt}`;
  const sl = document.getElementById('set-loc');
  if (sl) sl.textContent = `${newDist}, ${newSt}`;

  if (STATE.farmData?.profile) {
    try {
      await apiFetch('/farm/profile', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...STATE.farmData.profile,
          user_id: STATE.user.id,
          farm_name: newFarmName || STATE.farmData.profile.farm_name,
          state: newSt,
          district: newDist,
        }),
      });
      await loadFarm();
    } catch {}
  }

  syncStateDropdowns();
  syncCropSlidersToState();
  await Promise.all([loadWeather(), loadDistrictProfile()]);

  if (msgEl) {
    msgEl.classList.remove('hidden');
    msgEl.style.color = 'var(--emerald-400)';
    msgEl.textContent = `Region updated to ${newDist}, ${newSt}.`;
  }
}

function renderSettingsPage() {
  if (STATE.user) {
    document.getElementById('set-email').textContent = STATE.user.email || '—';
    document.getElementById('set-name').textContent = STATE.user.name || '—';
    const nn = document.getElementById('set-new-name');
    if (nn) nn.value = STATE.user.name || '';
    const fn = document.getElementById('set-farm-name');
    if (fn) fn.value = STATE.farmData?.profile?.farm_name || '';
    document.getElementById('set-loc').textContent = `${STATE.selectedDistrict || STATE.user.district || ''}, ${STATE.selectedState || STATE.user.state || ''}`;
  }
  const stEl = document.getElementById('set-state');
  if (stEl && STATE.selectedState) {
    stEl.value = STATE.selectedState;
    syncSettingsDistricts();
  }
  renderFontOptions();
  applyTheme(STATE.theme);
  setTextSize(STATE.textSize);
  renderSettingsActivity();
}

function renderSettingsActivity() {
  renderHeatmapInto('activity-heatmap', 'heatmap-total', 'set-online-today', 'set-online-mins', 'set-login-days-month', 'set-month-label');
}

function renderHeatmapInto(wrapId, totalId, hrsId, minsId, daysId, moId) {
  const map = loadActivityMap();
  const now = new Date();
  const today = localIsoDate(now);
  if (!map[today]) {
    map[today] = 1;
    saveActivityMap(map);
  }
  const monthPrefix = today.slice(0, 7);
  const minsToday = map[today] || 0;
  const hrsToday = (minsToday / 60).toFixed(1);
  const daysThisMonth = Object.keys(map).filter((k) => k.startsWith(monthPrefix) && map[k] > 0).length;

  const elHrs = document.getElementById(hrsId);
  const elMins = document.getElementById(minsId);
  const elDays = document.getElementById(daysId);
  const elMo = document.getElementById(moId);
  if (elHrs) elHrs.textContent = `${hrsToday} hrs`;
  if (elMins) elMins.textContent = `${minsToday} min${minsToday === 1 ? '' : 's'} active today`;
  if (elDays) elDays.textContent = `${daysThisMonth} day${daysThisMonth === 1 ? '' : 's'}`;
  if (elMo) elMo.textContent = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  const year = now.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const start = new Date(jan1);
  start.setDate(jan1.getDate() - jan1.getDay());
  const weeks = Math.ceil(((dec31 - start) / 86400000 + 1) / 7);

  let colsHtml = '';
  const monthMarkers = [];
  let lastMonth = -1;
  let totalActive = 0;

  for (let w = 0; w < weeks; w++) {
    let cells = '';
    for (let d = 0; d < 7; d++) {
      const cur = new Date(start);
      cur.setDate(start.getDate() + w * 7 + d);
      const inYear = cur.getFullYear() === year;
      if (inYear && cur.getMonth() !== lastMonth && cur.getDate() <= 7) {
        lastMonth = cur.getMonth();
        monthMarkers.push({ w, label: cur.toLocaleDateString('en-US', { month: 'short' }) });
      }
      const iso = localIsoDate(cur);
      const mins = inYear ? (map[iso] || 0) : 0;
      if (inYear && mins > 0) totalActive++;
      const lv = mins === 0 ? 0 : mins < 15 ? 1 : mins < 45 ? 2 : mins < 120 ? 3 : 4;
      const hrs = (mins / 60).toFixed(1);
      const isToday = iso === today;
      cells += inYear
        ? `<div class="hm-cell lv-${lv} ${isToday ? 'today-cell' : ''}" title="${iso}${isToday ? ' (Today)' : ''}: ${hrs} hrs (${mins} mins) online"></div>`
        : `<div class="hm-cell" style="opacity:0.15;pointer-events:none"></div>`;
    }
    colsHtml += `<div class="hm-col">${cells}</div>`;
  }

  const monthRow = Array.from({ length: weeks }, (_, w) => {
    const m = monthMarkers.find((x) => x.w === w);
    return `<span class="hm-month-lbl">${m ? m.label : ''}</span>`;
  }).join('');

  const totEl = document.getElementById(totalId);
  if (totEl) totEl.textContent = `${totalActive} active day${totalActive === 1 ? '' : 's'} in ${year}`;

  wrap.innerHTML = `
    <div class="hm-months">${monthRow}</div>
    <div class="hm-body">
      <div class="hm-days"><span>Mon</span><span>Wed</span><span>Fri</span></div>
      <div class="hm-grid">${colsHtml}</div>
    </div>`;
}

// ---------------- ACCOUNT & DETAILED PROFILE (GitHub-Inspired) ----------------
function getAvatarKey() { return `krishibharat_avatar_${STATE.user?.id || 'guest'}`; }
function getProfileExtrasKey() { return `krishibharat_prof_extras_${STATE.user?.id || 'guest'}`; }
function loadProfileExtras() {
  try { return JSON.parse(localStorage.getItem(getProfileExtrasKey()) || '{}'); } catch { return {}; }
}

function applyAvatarToUI() {
  const dataUrl = localStorage.getItem(getAvatarKey());
  const initials = (STATE.user?.name || 'KB').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'KB';
  const sideAv = document.getElementById('user-avatar');
  const profImg = document.getElementById('profile-avatar-img');
  const profInit = document.getElementById('profile-avatar-initials');
  const rmBtn = document.getElementById('btn-remove-avatar');

  if (sideAv) {
    sideAv.innerHTML = dataUrl ? `<img src="${dataUrl}" alt="Avatar" />` : esc(initials);
  }
  if (profImg && profInit) {
    if (dataUrl) {
      profImg.src = dataUrl;
      profImg.classList.remove('hidden');
      profInit.classList.add('hidden');
    } else {
      profImg.classList.add('hidden');
      profInit.classList.remove('hidden');
      profInit.textContent = initials;
    }
  }
  if (rmBtn) rmBtn.classList.toggle('hidden', !dataUrl);
}

const AVATAR_CROP = { img: null, zoom: 1, panX: 0, panY: 0, dragging: false, sx: 0, sy: 0, ox: 0, oy: 0 };

function handleAvatarUpload(input) {
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      AVATAR_CROP.img = img;
      AVATAR_CROP.zoom = 1;
      AVATAR_CROP.panX = 0;
      AVATAR_CROP.panY = 0;
      openAvatarCropper();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function openAvatarCropper() {
  document.getElementById('avatar-crop-backdrop').classList.remove('hidden');
  document.getElementById('avatar-crop-modal').classList.remove('hidden');
  document.getElementById('crop-zoom-range').value = '1';
  document.getElementById('crop-zoom-lbl').textContent = '100%';
  bindAvatarCropEvents();
  drawAvatarCropCanvas();
}

function closeAvatarCropper() {
  document.getElementById('avatar-crop-backdrop').classList.add('hidden');
  document.getElementById('avatar-crop-modal').classList.add('hidden');
}

function setAvatarCropZoom(val) {
  AVATAR_CROP.zoom = Math.min(3, Math.max(1, parseFloat(val) || 1));
  document.getElementById('crop-zoom-range').value = String(AVATAR_CROP.zoom);
  document.getElementById('crop-zoom-lbl').textContent = `${Math.round(AVATAR_CROP.zoom * 100)}%`;
  drawAvatarCropCanvas();
}

function resetAvatarCrop() {
  AVATAR_CROP.zoom = 1;
  AVATAR_CROP.panX = 0;
  AVATAR_CROP.panY = 0;
  setAvatarCropZoom(1);
}

function bindAvatarCropEvents() {
  const stage = document.getElementById('crop-stage');
  if (!stage || stage.dataset.bound) return;
  stage.dataset.bound = '1';
  stage.addEventListener('pointerdown', (e) => {
    AVATAR_CROP.dragging = true;
    AVATAR_CROP.sx = e.clientX; AVATAR_CROP.sy = e.clientY;
    AVATAR_CROP.ox = AVATAR_CROP.panX; AVATAR_CROP.oy = AVATAR_CROP.panY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!AVATAR_CROP.dragging) return;
    AVATAR_CROP.panX = AVATAR_CROP.ox + (e.clientX - AVATAR_CROP.sx);
    AVATAR_CROP.panY = AVATAR_CROP.oy + (e.clientY - AVATAR_CROP.sy);
    drawAvatarCropCanvas();
  });
  window.addEventListener('pointerup', () => { AVATAR_CROP.dragging = false; });
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    setAvatarCropZoom(AVATAR_CROP.zoom + (e.deltaY < 0 ? 0.1 : -0.1));
  }, { passive: false });
}

function drawAvatarCropCanvas() {
  const canvas = document.getElementById('crop-canvas');
  const img = AVATAR_CROP.img;
  if (!canvas || !img) return;
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  ctx.clearRect(0, 0, S, S);
  const baseScale = Math.max(S / img.width, S / img.height);
  const scale = baseScale * AVATAR_CROP.zoom;
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const dx = (S - drawW) / 2 + AVATAR_CROP.panX;
  const dy = (S - drawH) / 2 + AVATAR_CROP.panY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function saveCroppedAvatar() {
  const canvas = document.getElementById('crop-canvas');
  if (!canvas) return;
  const compressed = canvas.toDataURL('image/jpeg', 0.88);
  localStorage.setItem(getAvatarKey(), compressed);
  applyAvatarToUI();
  closeAvatarCropper();
  showToast('Profile picture updated');
}

function removeCustomAvatar() {
  localStorage.removeItem(getAvatarKey());
  applyAvatarToUI();
}

function syncProfileEditDistricts() {
  const stEl = document.getElementById('pe-state');
  const distEl = document.getElementById('pe-district');
  if (!stEl || !distEl) return;
  const dists = STATE.stateDistricts[stEl.value] || ['District'];
  distEl.innerHTML = dists.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
  mountCustomSelect('pe-state', () => '');
  mountCustomSelect('pe-district', () => '');
}

function toggleProfileDetailsEdit(force) {
  const form = document.getElementById('prof-edit-form');
  if (!form) return;
  const show = typeof force === 'boolean' ? force : form.classList.contains('hidden');
  form.classList.toggle('hidden', !show);
  if (show && STATE.user) {
    const extras = loadProfileExtras();
    const defaultHandle = (STATE.user.email || 'farmer').split('@')[0];
    document.getElementById('pe-name').value = STATE.user.name || '';
    const fn = document.getElementById('pe-farm-name');
    if (fn) fn.value = STATE.farmData?.profile?.farm_name || '';
    document.getElementById('pe-handle').value = extras.handle || defaultHandle;
    document.getElementById('pe-pronouns').value = extras.pronouns || 'he/him';
    document.getElementById('pe-bio').value = extras.bio || `Farming in ${STATE.selectedDistrict}, ${STATE.selectedState} • Precision Agriculture & AI Insights`;
    const stEl = document.getElementById('pe-state');
    if (stEl) {
      stEl.value = STATE.selectedState;
      syncProfileEditDistricts();
      const dEl = document.getElementById('pe-district');
      if (dEl) dEl.value = STATE.selectedDistrict;
    }
  }
}

async function saveDetailedProfile(e) {
  e.preventDefault();
  const newName = document.getElementById('pe-name').value.trim();
  const newFarmName = (document.getElementById('pe-farm-name')?.value || '').trim();
  const handle = document.getElementById('pe-handle').value.trim();
  const pronouns = document.getElementById('pe-pronouns').value.trim();
  const bio = document.getElementById('pe-bio').value.trim();
  const newSt = document.getElementById('pe-state').value;
  const newDist = document.getElementById('pe-district').value;

  localStorage.setItem(getProfileExtrasKey(), JSON.stringify({ handle, pronouns, bio }));

  if (newName && STATE.user && newName !== STATE.user.name) {
    try {
      const res = await apiFetch('/auth/change-name', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: STATE.user.id, name: newName }),
      });
      STATE.user.name = res.name;
    } catch { STATE.user.name = newName; }
  }

  STATE.selectedState = newSt;
  STATE.selectedDistrict = newDist;
  if (STATE.user) {
    STATE.user.state = newSt;
    STATE.user.district = newDist;
    localStorage.setItem('krishibharat_user', JSON.stringify(STATE.user));
  }

  if (STATE.farmData?.profile) {
    try {
      await apiFetch('/farm/profile', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...STATE.farmData.profile,
          user_id: STATE.user.id,
          farm_name: newFarmName || STATE.farmData.profile.farm_name,
          state: newSt,
          district: newDist,
        }),
      });
      await loadFarm();
    } catch {}
  }

  syncStateDropdowns();
  syncCropSlidersToState();
  await Promise.all([loadWeather(), loadDistrictProfile()]);

  const un = document.getElementById('sidebar-user-name');
  if (un) un.textContent = STATE.user.name;
  const ul = document.getElementById('sidebar-user-loc');
  if (ul) ul.textContent = `${newDist}, ${newSt}`;
  const lb = document.getElementById('logout-btn');
  if (lb) lb.textContent = `↪ Sign Out (${STATE.user.name.split(' ')[0]})`;
  applyAvatarToUI();
  toggleProfileDetailsEdit(false);
  renderAccountPage();
}

function renderAccountPage() {
  if (!STATE.user) return;
  const extras = loadProfileExtras();
  const fp = STATE.farmData?.profile || {};
  const crops = STATE.farmData?.crops || [];
  const totalAc = crops.reduce((s, c) => s + (parseFloat(c.area_acres) || 0), 0);
  const handle = extras.handle || (STATE.user.email || 'farmer').split('@')[0];
  const pronouns = extras.pronouns || 'he/him';
  const bio = extras.bio || `Farming in ${STATE.selectedDistrict}, ${STATE.selectedState} • Precision Agriculture & AI Insights`;

  applyAvatarToUI();
  document.getElementById('prof-display-name').textContent = STATE.user.name || 'Farmer';
  document.getElementById('prof-handle-row').textContent = `${handle} · ${pronouns}`;
  document.getElementById('prof-bio').textContent = bio;
  document.getElementById('prof-plots-summary').textContent = `${crops.length} active plot${crops.length === 1 ? '' : 's'} · ${totalAc.toFixed(1)} total acres`;
  document.getElementById('prof-location-meta').textContent = `${STATE.selectedDistrict}, ${STATE.selectedState}`;
  document.getElementById('prof-email-meta').textContent = STATE.user.email || '—';
  document.getElementById('prof-soil-meta').textContent = `${fp.soil_type || 'Local'} Soil (pH ${fp.soil_ph || '7.0'}) • ${fp.agro_zone || 'India'}`;
  document.getElementById('prof-role-meta').textContent = STATE.user.role === 'kvk_expert' ? 'ICAR-KVK Verified Expert' : 'Verified Farmer Account';

  const pinned = document.getElementById('prof-pinned-plots');
  if (pinned) {
    const plotCards = crops.map((c) => `
      <div class="pinned-card">
        <div class="flex-row" style="justify-content:space-between">
          <strong style="color:var(--accent-text)">🌾 ${esc(c.field_name)}</strong>
          <span class="badge badge-green">${esc(c.growth_stage)}</span>
        </div>
        <div style="font-size:0.84rem;font-weight:700">${esc(c.crop_name)} (${esc(c.variety)})</div>
        <div class="muted-xs">${c.area_acres} acres • ${esc(c.irrigation_method)} • Harvest: ${esc(c.expected_harvest)}</div>
      </div>`).join('');
    const npkCard = `
      <div class="pinned-card">
        <div class="flex-row" style="justify-content:space-between">
          <strong style="color:var(--cyan-400)">🧪 Soil Health Card</strong>
          <span class="badge badge-indigo">${esc(fp.water_access || 'Medium')} Water</span>
        </div>
        <div style="font-size:0.84rem;font-weight:700">N: ${fp.soil_n || 0} · P: ${fp.soil_p || 0} · K: ${fp.soil_k || 0} · pH ${fp.soil_ph || 7.0}</div>
        <div class="muted-xs">Goal: ${esc(fp.primary_goal || 'Maximize Profit & Save Water')}</div>
      </div>`;
    pinned.innerHTML = plotCards + npkCard;
  }

  renderHeatmapInto('acc-activity-heatmap', 'acc-heatmap-total', 'acc-online-today', 'acc-online-mins', 'acc-login-days-month', 'acc-month-label');
}

async function saveAccountFarmName(e) {
  e.preventDefault();
  const inp = document.getElementById('set-farm-name');
  const msgEl = document.getElementById('set-farm-msg');
  const newFarm = (inp?.value || '').trim();
  if (!newFarm || !STATE.farmData?.profile) return;
  try {
    await apiFetch('/farm/profile', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...STATE.farmData.profile, user_id: STATE.user.id, farm_name: newFarm }),
    });
    await loadFarm();
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.style.color = 'var(--emerald-400)';
      msgEl.textContent = `Farm / Place name updated to ${newFarm}.`;
    }
  } catch (err) {
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.style.color = 'var(--rose-400)';
      msgEl.textContent = err.message;
    }
  }
}

async function saveAccountName(e) {
  e.preventDefault();
  const inp = document.getElementById('set-new-name');
  const msgEl = document.getElementById('set-name-msg');
  const newName = (inp?.value || '').trim();
  if (!newName || !STATE.user) return;
  try {
    const res = await apiFetch('/auth/change-name', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: STATE.user.id, name: newName }),
    });
    STATE.user.name = res.name;
    localStorage.setItem('krishibharat_user', JSON.stringify(STATE.user));
    document.getElementById('set-name').textContent = res.name;
    const un = document.getElementById('sidebar-user-name');
    if (un) un.textContent = res.name;
    const av = document.getElementById('user-avatar');
    if (av) av.textContent = res.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'KB';
    const lb = document.getElementById('logout-btn');
    if (lb) lb.textContent = `↪ Sign Out (${res.name.split(' ')[0]})`;
    const hw = document.getElementById('hero-welcome');
    if (hw) hw.innerHTML = `Welcome back, <span class="welcome-name">${esc(res.name)}</span> <span class="welcome-loc">• Ready to grow in ${esc(STATE.selectedDistrict)}, ${esc(STATE.selectedState)}</span>`;
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.style.color = 'var(--emerald-400)';
      msgEl.textContent = `Name updated to ${res.name}.`;
    }
  } catch (err) {
    if (msgEl) {
      msgEl.classList.remove('hidden');
      msgEl.style.color = 'var(--rose-400)';
      msgEl.textContent = err.message;
    }
  }
}

async function handleChangePassword(e) {
  e.preventDefault();
  const cur = document.getElementById('cpw-current').value;
  const nw = document.getElementById('cpw-new').value;
  const cf = document.getElementById('cpw-confirm').value;
  const msgEl = document.getElementById('cpw-msg');
  msgEl.classList.remove('hidden');
  if (nw !== cf) {
    msgEl.style.color = 'var(--rose-400)';
    msgEl.textContent = 'New passwords do not match.';
    return;
  }
  try {
    const res = await apiFetch('/auth/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: STATE.user.id, current_password: cur, new_password: nw }),
    });
    msgEl.style.color = 'var(--emerald-400)';
    msgEl.textContent = res.message || 'Password updated!';
    e.target.reset();
  } catch (err) {
    msgEl.style.color = 'var(--rose-400)';
    msgEl.textContent = err.message;
  }
}

function showToast(msg, type = 'success') {
  const box = document.getElementById('toast-container');
  if (!box) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'toast-error' : type === 'info' ? 'toast-info' : ''}`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function initUXEnhancements() {
  if (document.body.dataset.uxBound) return;
  document.body.dataset.uxBound = '1';

  // Delegated tactile click ripple across interactive elements
  document.addEventListener('pointerdown', (e) => {
    const target = e.target.closest('.btn, .side-link, .sub-btn, .chip, .bot-card, .kpi-clickable, .theme-card, .font-opt');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const rip = document.createElement('span');
    rip.className = 'ui-ripple';
    rip.style.width = `${size}px`;
    rip.style.height = `${size}px`;
    rip.style.left = `${e.clientX - rect.left}px`;
    rip.style.top = `${e.clientY - rect.top}px`;
    target.appendChild(rip);
    setTimeout(() => rip.remove(), 550);
  }, { passive: true });

  // Scroll-reactive background parallax & wind/turbulence for Live Smoke, Live Leaves, and gradients
  let lastScrollY = window.scrollY || 0;
  window.addEventListener('scroll', () => {
    const sy = window.scrollY || 0;
    const delta = sy - lastScrollY;
    lastScrollY = sy;
    LIVE_SMOKE.scrollY = sy;
    LIVE_SMOKE.scrollVel = Math.max(-45, Math.min(45, LIVE_SMOKE.scrollVel + delta * 0.45));
  }, { passive: true });

  // Keyboard shortcuts: Ctrl+K or '/' focuses search, Escape closes modals
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('global-search')?.focus();
    } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      document.getElementById('global-search')?.focus();
    } else if (e.key === 'Escape') {
      if (STATE.mapEnlarged) toggleMapEnlarge(false);
      closeAvatarCropper();
    }
  });
}

window.addEventListener('DOMContentLoaded', init);
