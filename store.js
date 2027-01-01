// الحفظ: دايمًا على الجهاز، وكمان على السحابة (Claude أو Supabase) لو متاحة.
// شكل اليوم: { اسم الحقل: [القيمة, وقت التعديل] }، والأحدث بيكسب، فمفيش جهاز يمسح شغل التاني.
const Store = (() => {
  const KEY = 'ghost-days-v1';
  let days = {}, cloud = null, onChange = () => {}, timer = 0, busy = false;
  const dirty = new Set();
  const status = { mode: 'local', text: 'محفوظ على الجهاز ده', user: '', canLogin: false };
  const isDay = (k) => /^2027-\d\d-\d\d$/.test(k);
  const clean = (o) => {
    const r = {};
    if (o && typeof o === 'object') for (const k of Object.keys(o)) {
      const v = o[k];
      if (/^[a-z0-9]{1,12}$/.test(k) && Array.isArray(v) && (typeof v[0] === 'boolean' || typeof v[0] === 'string') && Number.isFinite(v[1])) r[k] = [v[0], v[1]];
    }
    return r;
  };
  const merge = (a, b) => { const r = { ...a }; for (const k in b) if (!r[k] || b[k][1] > r[k][1]) r[k] = b[k]; return r; };
  const same = (a, b) => { const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every((k) => b[k] && a[k][0] === b[k][0] && a[k][1] === b[k][1]); };
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(days)); return true; } catch (e) { return false; } };
  const set = (mode, text) => { status.mode = mode; status.text = text; onChange('status'); };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in o) if (isDay(k)) days[k] = clean(o[k]); } catch (e) {}

  // يدمج اللي جاي من السحابة، ويعلّم على الأيام اللي الجهاز سابق فيها
  const absorb = (remote, whole) => {
    let changed = false;
    for (const k in remote) if (isDay(k)) {
      const r = clean(remote[k]), m = merge(days[k] || {}, r);
      if (!same(m, days[k] || {})) { days[k] = m; changed = true; }
      if (!same(m, r)) dirty.add(k);
    }
    if (whole) for (const k in days) if (!(k in remote) && Object.keys(days[k]).length) dirty.add(k);
    if (changed) { saveLocal(); onChange('data'); }
    if (dirty.size) later();
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(flush, 700); };
  const flush = async () => {
    if (!cloud || busy || !dirty.size) return;
    busy = true; set('saving', 'بيحفظ...');
    try {
      while (dirty.size) {
        const k = dirty.values().next().value;
        const r = clean(await cloud.one(k));
        const m = merge(days[k] || {}, r), news = !same(m, days[k] || {});
        days[k] = m; if (news) { saveLocal(); onChange('data'); }
        const sent = days[k]; dirty.delete(k);
        try { await cloud.put(k, sent); } catch (e) { dirty.add(k); throw e; }
      }
      set('cloud', cloud.label);
    } catch (e) { set('error', 'محفوظ على الجهاز، ولسه ماوصلش للسحابة'); clearTimeout(timer); timer = setTimeout(flush, 20000); }
    busy = false;
  };

  const startClaude = async () => {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = user && await user.id();
    if (!db || !id) return;
    const col = db.collection('data/users/' + id);
    col.onSnapshot((s) => {
      const r = {}; s.docs.forEach((d) => { r[d.id] = d.data(); });
      const sure = !s.metadata.fromCache;
      if (sure && !cloud) { cloud = { label: 'محفوظ في حسابك على Claude', one: async (k) => { const x = await col.doc(k).get(); return x.exists ? x.data() : {}; }, put: (k, v) => col.doc(k).set(v) }; set('cloud', cloud.label); }
      absorb(r, sure);
    }, () => { cloud = null; set('local', 'محفوظ على الجهاز ده بس. افتح الصفحة تاني'); });
  };

  let sb = null;
  const startSupabase = async () => {
    status.canLogin = true; set('local', 'محفوظ على الجهاز ده. سجل دخول عشان يتزامن');
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'supabase.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    sb = supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
    const pull = async () => {
      if (!cloud) return;
      const { data, error } = await sb.from('progress').select('day,data');
      if (error) { set('error', 'محفوظ على الجهاز، ولسه ماوصلش للسحابة'); return; }
      const r = {}; data.forEach((x) => { r[x.day] = x.data; });
      absorb(r, true); if (!dirty.size && !busy) set('cloud', cloud.label);
    };
    const enter = (session) => {
      const u = session && session.user;
      if (!u) { cloud = null; status.user = ''; set('local', 'محفوظ على الجهاز ده. سجل دخول عشان يتزامن'); return; }
      if (status.user === u.email && cloud) return;
      status.user = u.email;
      cloud = {
        label: 'محفوظ على السحابة',
        one: async (k) => { const { data, error } = await sb.from('progress').select('data').eq('day', k).maybeSingle(); if (error) throw error; return data ? data.data : {}; },
        put: async (k, v) => { const { error } = await sb.from('progress').upsert({ user_id: u.id, day: k, data: v, updated_at: new Date().toISOString() }); if (error) throw error; }
      };
      pull();
    };
    sb.auth.onAuthStateChange((_e, s) => setTimeout(() => enter(s), 0));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
    addEventListener('online', pull);
  };
  const authText = (e) => {
    const m = (e && (e.code || e.message) || '') + '';
    if (/invalid_credentials|Invalid login/i.test(m)) return 'الإيميل أو الباسورد غلط.';
    if (/not_confirmed|not confirmed/i.test(m)) return 'افتح الإيميل ودوس على لينك التأكيد الأول.';
    if (/weak_password|at least/i.test(m)) return 'الباسورد قصير. خليه 8 حروف أو أكتر.';
    if (/signup_disabled|not allowed/i.test(m)) return 'عمل حسابات جديدة مقفول.';
    if (/rate/i.test(m)) return 'محاولات كتير. استنى شوية وجرب تاني.';
    return 'ماقدرتش أدخل دلوقتي. اتأكد من النت وجرب تاني.';
  };
  return {
    status,
    get: (day, f) => { const v = days[day] && days[day][f]; return v ? v[0] : undefined; },
    put: (day, f, v) => { days[day] = { ...(days[day] || {}), [f]: [v, Date.now()] }; const ok = saveLocal(); dirty.add(day); if (cloud) later(); return ok; },
    start: (fn) => {
      onChange = fn;
      if (self.claude && claude.use) startClaude().catch(() => {});
      else if (CONFIG.supabaseUrl) startSupabase().catch(() => set('error', 'محفوظ على الجهاز. السحابة مش متاحة دلوقتي'));
    },
    login: async (email, password, fresh) => {
      if (!sb) return 'لسه بيحمّل. جرب بعد ثواني.';
      const { data, error } = fresh ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword({ email, password });
      if (error) return authText(error);
      return fresh && !data.session ? 'بعتلك إيميل. دوس على لينك التأكيد وارجع سجل دخول.' : '';
    },
    logout: async () => { if (sb) await sb.auth.signOut({ scope: 'local' }); },
    dump: () => JSON.stringify(days),
    load: (text) => {
      let o; try { o = JSON.parse(text); } catch (e) { return -1; }
      if (!o || typeof o !== 'object' || Array.isArray(o)) return -1;
      let n = 0;
      for (const k in o) if (isDay(k)) { const c = clean(o[k]); if (Object.keys(c).length) { days[k] = merge(days[k] || {}, c); dirty.add(k); n++; } }
      if (n) { saveLocal(); if (cloud) later(); onChange('data'); }
      return n || -1;
    }
  };
})();
