{
  const $ = (s) => document.querySelector(s), app = $('#app');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const two = (n) => String(n).padStart(2, '0');
  const key = (m, d) => '2027-' + two(m) + '-' + two(d);
  const wday = (m, d) => WEEK[(new Date(2027, m - 1, d).getDay() + 1) % 7];
  const STN = [{ name: 'الفرونت اند', plan: PLAN, months: MONTHS, pre: '' }, { name: 'الباك اند', plan: BACK, months: MONTHS.map((x, i) => x && { ...x, ...MONTHS_B[i] }), pre: 'b' }, { name: 'AI وموشن وبيزنس', plan: SKILL, months: MONTHS.map((x, i) => x && { ...x, ...MONTHS_S[i] }), pre: 's' }, { name: 'فري لانس وإنجليزي', plan: FREE, months: MONTHS.map((x, i) => x && { ...x, ...MONTHS_F[i] }), pre: 'f' }, { name: 'الأمن السيبراني', plan: OSCP, months: MONTHS.map((x, i) => x && { ...x, ...MONTHS_O[i] }), pre: 'o' }];
  const NS = STN.length;
  const LIST = []; for (let m = 1; m <= 6; m++) for (const d of Object.keys(PLAN[m])) LIST.push([m, +d]);
  const TICK = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.500l4 4 8-9" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const nowDate = () => new Date();
  // اليوم الحالي داخل الخطة: قبل البداية = أول يوم، وبعد النهاية = آخر يوم
  const current = () => { const t = nowDate(), y = t.getFullYear(), m = t.getMonth() + 1, d = t.getDate(); if (y < 2027 || (y === 2027 && m === 1 && d < 2)) return [1, 2]; if (y > 2027 || m > 6) return [6, 30]; return [m, d]; };
  const S = { view: 'today', at: current(), m: current()[0], d: current()[1], st: 0, all: false, last: '', open: new Set(), party: false, msg: '', shelf: '' };

  // مهام اليوم من بيانات الخطة
  // الوقت الحالي بيختار المحطة: كل 3 ساعات محطة، وبره المحطات الجاهزة الفرونت
  const nowSt = () => { const h = nowDate().getHours(); const i = Math.floor((h - 3) / 3); return i > 0 && i < NS ? i : 0; };
  const tasksOf = (m, d, st) => st === 4 ? oscpTasks(m, d) : st === 3 ? freeTasks(m, d) : st === 2 ? skillTasks(m, d) : st === 1 ? backTasks(m, d) : frontTasks(m, d);
  // المحطة 5: OSCP — نص ساعة تعلّم، والباقي تطبيق بإيدك، وآخر ربع ساعة كتابة
  const oscpTasks = (m, d) => {
    const r = OSCP[m][d]; if (!r) return [];
    const learn = r[9] || [], prac = r[10] || [], fun = r[11] || [], t = [];
    if (learn.length) t.push(['olearn', learn.some((l) => l[0] === 'play') ? 'اتفرّج واقرا الفكرة' : 'اقرا وافهم الفكرة', r[4], '3:00', learn]);
    t.push(['obuild', r[5], learn.length ? 'ده أهم جزء: طبّق بإيدك' : r[4], learn.length ? '3:40' : '3:00', prac, r[8]]);
    t.push(['opush', 'اكتب في 15 دقيقة إزاي دخلت', 'ده مرجعك لو قابلت جهاز شبهه', '5:45', fun]);
    return t;
  };
  // المحطة 3: ساعتين ونص مهارة، وآخر نص ساعة قراءة
  const skillTasks = (m, d) => {
    const r = SKILL[m][d]; if (!r) return [];
    const motion = [1, 3, 5].includes(WEEK.indexOf(wday(m, d))), vid = r[6].filter((l) => l[0] === 'play'), doc = r[6].filter((l) => l[0] !== 'play'), [bi, from, to] = r[9], b = BOOKS[bi], t = [];
    if (vid.length) t.push(['swatch', motion ? 'اتفرج وطبّق معاه' : 'اتفرج وجرّب الكود', r[4], '9:00', vid]);
    t.push(['sbuild', r[5], vid.length ? 'ده أهم جزء في المحطة' : r[4], vid.length ? '10:00' : '9:00', doc, r[8]]);
    t.push(['spush', motion ? 'صدّر الشغل واكتب 3 سطور' : 'ارفع الشغل واكتب 3 سطور', motion ? 'واحفظ نسخة في فولدر الشهر' : 'على GitHub، في آخر ربع ساعة', '11:15', motion ? [] : [['code', 'افتح GitHub', 'https://github.com/', 'GitHub', 'github.com', 'https://www.google.com/search?q=github']]]);
    t.push(['sread', `اقرأ «${b.t}»، صفحة ${from} لـ ${to}`, `كتاب ${bi + 1} من ${BOOKS.length}. ابدأ هنا نص ساعة، وكمّل الباقي في أي وقت فاضي`, '11:30', b.l.concat(r[10] ? [r[10]] : []), [b.y, ...(b.w ? ['أشاد بيه: ' + b.w] : []), 'اكتب فكرة واحدة هتطبقها النهارده', ...(r[10] ? ['فيديو الخميس تقدر تتفرج عليه وإنت بتاكل'] : [])]]);
    return t;
  };
  // المحطة 4: ساعة ونص فري لانس، وبعدها ساعة ونص إنجليزي
  const freeTasks = (m, d) => {
    const r = FREE[m][d]; if (!r) return [];
    const vid = r[6].filter((l) => l[0] === 'play'), doc = r[6].filter((l) => l[0] !== 'play'), min = parseInt(r[4], 10) || 0, t = [];
    if (vid.length) t.push(['fwatch', 'فري لانس: اتفرج على الدرس', r[4], '12:00', vid]);
    t.push(['fbuild', 'فري لانس: ' + r[5], vid.length ? 'طبّق على شغلك إنت' : 'ساعة ونص شغل', !vid.length ? '12:00' : min <= 20 ? '12:25' : min <= 31 ? '12:35' : min <= 45 ? '12:50' : '1:00', doc, r[8]]);
    for (const e of r[9][1]) t.push([e[0], e[1], e[2], e[3], e[4], e[5]]);
    t.push(['fpush', 'اكتب 3 سطور', 'سطر منهم بالإنجليزي', '2:55', []]);
    return t;
  };
  const backTasks = (m, d) => {
    const r = BACK[m][d]; if (!r) return [];
    const vid = r[6].filter((l) => l[0] === 'play'), doc = r[6].filter((l) => l[0] !== 'play' && l[0] !== 'pen'), pen = r[6].filter((l) => l[0] === 'pen'), t = [];
    if (vid.length) t.push(['bwatch', 'اتفرج وجرّب الكود', r[4], '6:00', vid]);
    t.push(['bbuild', r[5], vid.length ? 'ده أهم جزء في المحطة' : r[4], vid.length ? '7:30' : '6:00', vid.length ? [] : doc, r[8]]);
    if (vid.length && doc.length) t.splice(1, 0, ['bdoc', 'اقرأ الشرح الرسمي', 'الجزء اللي محتاجه بس', '7:15', doc]);
    if (pen.length) t.push(['bprob', pen.length > 1 ? 'حل مسألتين النهارده' : 'حل مسألة النهارده', r[9][0] + '، في 25 دقيقة', '8:20', pen, r[9][1]]);
    t.push(['bpush', 'ارفع الشغل واكتب 3 سطور', 'على GitHub، في آخر ربع ساعة', '8:45', [['code', 'افتح GitHub', 'https://github.com/', 'GitHub', 'github.com', 'https://www.google.com/search?q=github']]]);
    return t;
  };
  const frontTasks = (m, d) => {
    const r = PLAN[m][d]; if (!r) return [];
    const help = r[6].filter((l) => l[6] === 'b'), L = r[6].filter((l) => l[6] !== 'b'), pen = L.filter((l) => l[0] === 'pen'), rest = L.filter((l) => l[0] !== 'pen'), t = [];
    const push = ['push', 'ارفع الشغل واكتب 3 سطور', 'على GitHub، في آخر ربع ساعة', '5:45', [['code', 'افتح GitHub', 'https://github.com/', 'GitHub', 'github.com', 'https://www.google.com/search?q=github']]];
    if (m === 1) {
      const js = r[0] === 'JS', proj = r[0] === 'مشروع', first = d === 2;
      if (first) t.push(['setup', 'جهّز المكان', 'النهارده بس: ريبو واحد للشهر كله', '3:00', [['code', 'ريبو جديد', 'https://github.com/new', 'GitHub: Create a new repository', 'github.com', 'https://www.google.com/search?q=github+create+new+repository']]]);
      if (js) t.push(['read', 'اقرأ الصفحات وجرّب الكود', r[4], first ? '3:10' : '3:00', rest]);
      else if (!proj) t.push(['read', 'اتفرج على الدروس وجرّب الكود', r[4], '3:00', rest]);
      if (pen.length) t.push(['solve', 'حل التكليفات لوحدك', js ? 'والملف مقفول، وبعدها قارن بالحل' : 'وبعدها قارن بالحل', js ? '4:20' : '4:50', pen]);
      t.push(['build', (proj ? '' : 'ابني: ') + r[5], 'ده أهم جزء في المحطة', proj ? '3:00' : js ? '4:55' : '5:10', help, STEPS[d]]);
    } else {
      const late = rest.filter((l) => /لو احتجته|بعد ما تخلص/.test(l[1])), rest2 = rest.filter((l) => !late.includes(l)), play = rest2.filter((l) => l[0] === 'play'), doc = rest2.filter((l) => l[0] !== 'play');
      if (pen.length) t.push(['prob', 'حل مسألة اليوم', '25 دقيقة، وبعدها شوف الحل', '3:00', pen]);
      else t.push(['prob', 'راجع أصعب مسألة قابلتك', '25 دقيقة', '3:00', []]);
      if (play.length) t.push(['watch', 'اتفرج على الجزء بتاع النهارده', 'واكتب الكود معاه', '3:25', play]);
      t.push(['build', r[2], r[3] !== r[2] ? r[0] : 'ده أهم جزء في المحطة', play.length ? '4:10' : '3:25', doc.concat(late), doc.length + late.length ? null : ['اقفل الفيديو وابني الجزء ده لوحدك', 'لو وقفت، لينكاته في المهمة اللي فوق']]);
    }
    return t.concat([push]);
  };
  const doneCount = (m, d, st) => tasksOf(m, d, st).filter((t) => Store.get(key(m, d), t[0]) === true).length;
  // الجمعة: اللي مخلصش في الست أيام اللي فاتوا
  const getExtra = (kk) => { try { const v = Store.get(kk, 'extra'); return v ? JSON.parse(v) : []; } catch (e) { return []; } };
  const weekUndone = (fm, fd) => {
    const F = new Date(2027, fm - 1, fd), out = [];
    for (const [m2, d2] of LIST) {
      const diff = (F - new Date(2027, m2 - 1, d2)) / 864e5;
      if (diff >= 1 && diff <= 6) for (let i = 0; i < NS; i++) for (const t of tasksOf(m2, d2, i)) if (Store.get(key(m2, d2), t[0]) !== true) out.push({ m: m2, d: d2, st: i, id: t[0], title: t[1] });
    }
    return out;
  };
  const full = (m, d, st) => { const t = tasksOf(m, d, st); return t.length > 0 && doneCount(m, d, st) === t.length; };
  const stat = () => {
    const by = STN.map(() => ({})), days = STN.map(() => 0); let tasks = 0, built = 0;
    for (const [m, d] of LIST) { STN.forEach((x, i) => { const f = full(m, d, i); by[i][m] = (by[i][m] || 0) + (f ? 1 : 0); if (f) days[i]++; tasks += doneCount(m, d, i); if (Store.get(key(m, d), x.pre + 'build') === true) built++; }); }
    // أيام اشتغلت فيها: أي يوم فيه مهمة واحدة على الأقل. العدد بيزيد بس، ومهمة ناقصة ماتصفرهوش
    const worked = LIST.filter(([m, d]) => STN.some((_, i) => doneCount(m, d, i) > 0)).length;
    return { by, days, tasks, built, worked };
  };
  const link = (l) => `<div class="l"><a href="${esc(l[2])}" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" style="flex:none"><path d="${ICON[l[0]]}" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(l[1])}</a>${l[6] && l[6].length > 1 ? `<p class="why">${esc(l[6])}</p>` : ''}<p dir="auto">${esc(l[3])}</p><div><span>${esc(l[4])}</span><a href="${esc(l[5])}" target="_blank" rel="noopener">ابحث عنه بالاسم</a></div></div>`;
  const links = (a) => a.length ? `<div class="lk">${a.map(link).join('')}</div>` : '';
  const GP = 'M2 38V17a15 15 0 0 1 30 0v21c-1.700 0-2.900-3.400-5-3.400S23.700 38 22 38s-2.900-3.400-5-3.400S13.700 38 12 38s-2.900-3.400-5-3.400S3.700 38 2 38z';
  const ghost = (w, h, n, N, id) => `<svg class="bob" width="${w}" height="${h}" viewBox="0 0 34 40" role="img" aria-label="الشبح اتملى ${n} من ${N}"><defs><clipPath id="${id}"><path d="${GP}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="34" height="40" fill="#7f8ae6"/><rect y="${38 - 38 * (N ? n / N : 0)}" width="34" height="42" fill="#fff"/></g>${N && n === N ? '<g fill="none" stroke="#10163f" stroke-width="1.600" stroke-linecap="round"><path d="M9.500 17.500q2.500-3.200 5 0M19.500 17.500q2.500-3.200 5 0M14 22.500q3 3 6 0"/></g>' : '<g fill="#10163f"><circle cx="12" cy="17" r="2.400"/><circle cx="22" cy="17" r="2.400"/></g>'}</svg>`;
  const SKY = [['3:00 - 6:00 فجرًا', 'الفرونت اند', '#27318a', '#b36f8f', 1, ''], ['6:00 - 9:00', 'الباك اند', '#ffab94', '#ffcaa4', 0, '<svg width="76" height="60" viewBox="0 0 76 60" aria-hidden="true"><path d="M14 46a24 24 0 0 1 48 0z" fill="#fff0c9"/><path d="M4 52h68M38 6v8M10 18l6 6M66 18l-6 6" stroke="#fff0c9" stroke-width="4" stroke-linecap="round"/></svg>'], ['9:00 - 12:00', 'AI وموشن وبيزنس', '#ffdba6', '#cfe4dc', 0, '<svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="13" fill="#fff"/><path d="M30 4v7M30 49v7M4 30h7M49 30h7M12 12l5 5M43 43l5 5M48 12l-5 5M17 43l-5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>'], ['12:00 - 3:00', 'فري لانس وإنجليزي', '#a8defa', '#d9d9b8', 0, '<svg width="92" height="60" viewBox="0 0 92 60" aria-hidden="true"><circle cx="62" cy="22" r="14" fill="#ffd25e"/><path d="M20 52a13 13 0 0 1 1-26 18 18 0 0 1 34 3 12 12 0 0 1 3 23z" fill="#fff"/></svg>'], ['3:00 - 6:00', 'الأمن السيبراني', '#ffcf73', '#e59a78', 0, '<svg width="76" height="60" viewBox="0 0 76 60" aria-hidden="true"><circle cx="38" cy="26" r="18" fill="#fff6dc"/><path d="M6 50h64M18 57h40" stroke="#fff6dc" stroke-width="4" stroke-linecap="round"/></svg>'], ['6:00 - 9:00 مساءً', 'جيم وصلاة وأكل', '#5a3d7a', '#2a2358', 1, '<svg width="76" height="60" viewBox="0 0 76 60" aria-hidden="true"><path d="M44 8a22 22 0 1 0 14 36A20 20 0 0 1 44 8z" fill="#ffe9ae"/><g class="tw" fill="#fff"><circle cx="62" cy="14" r="2.500"/><circle cx="70" cy="30" r="1.800"/></g></svg>']];
  const clock = () => {
    const t = nowDate(), min = t.getHours() * 60 + t.getMinutes(), [m, d] = S.at, isToday = t.getFullYear() === 2027 && t.getMonth() + 1 === m && t.getDate() === d;
    const f = (n) => Math.floor(n / 60) + ':' + two(n % 60);
    if (!isToday) { const a = new Date(2027, m - 1, d), b = new Date(t.getFullYear(), t.getMonth(), t.getDate()), n = Math.round((a - b) / 864e5); return { st: -1, html: n === 1 ? '<strong>بكرة</strong> الساعة 3' : n > 1 ? `بعد <strong>${n}</strong> يوم` : n === -1 ? 'يوم امبارح' : `من ${-n} يوم` }; }
    if (!PLAN[m][d]) return { st: -1, html: 'يوم راحة' };
    if (min < 180) return { st: -1, html: `فاضل <strong>${f(180 - min)}</strong> على البداية` };
    if (min >= 1260) return { st: -1, html: 'اليوم خلص. وقت النوم' };
    const st = Math.floor((min - 180) / 180); return { st, html: `فاضل <strong>${f(180 - (min - 180) % 180)}</strong> ${st < 5 ? 'على المحطة الجاية' : 'على النوم'}` };
  };

  const viewToday = () => {
    const [m, d] = S.at, st = S.st, X = STN[st], r = X.plan[m][d], k = key(m, d), ts = tasksOf(m, d, st), n = doneCount(m, d, st), N = ts.length, cnt = STN.map((_, i) => [doneCount(m, d, i), tasksOf(m, d, i).length]), next = ts.findIndex((t) => Store.get(k, t[0]) !== true), c = clock(), s = stat();
    const t0 = new Date(2027, m - 1, d), cur = current(), onCur = cur[0] === m && cur[1] === d;
    const sub = !r ? 'الجمعة راحة. مفيش مذاكرة النهارده.' : c.st >= 0 ? (c.st < 5 ? `5 محطات مذاكرة، والسادسة ليك إنت. دلوقتي في المحطة ${c.st + 1}.` : 'خلصت المذاكرة. الوقت ده ليك إنت.') : '5 محطات مذاكرة، والسادسة ليك إنت.';
    const sky = SKY.map((x, i) => `<${i < NS ? 'button type="button" data-st="' + i + '" aria-pressed="' + (st === i) + '"' : 'div'} class="st${x[4] ? ' w' : ''}${c.st === i ? ' now' : ''}${i < NS && st === i && r ? ' sel' : ''}" style="background:linear-gradient(to left,${x[2]} 62%,${x[3]})"><span>${x[0]}</span><strong class="al">${x[1]}</strong>${i ? x[5] : ghost(74, 87, ...cnt[0], 'g1')}<div class="nt">${i < NS && cnt[i][1] ? (c.st === i ? 'إنت هنا، ' : '') + (cnt[i][0] === cnt[i][1] ? 'خلصت!' : `${cnt[i][0]} من ${cnt[i][1]}`) : c.st === i ? 'إنت هنا' : i === 5 ? 'من غير مذاكرة' : i < NS ? 'راحة' : 'مستنية تفاصيلك'}</div></${i < NS ? 'button' : 'div'}>`).join('');
    const fridayBody = () => {
      const kk = key(m, d), und = weekUndone(m, d), extra = getExtra(kk), byDay = {};
      und.forEach((u) => { const gk = u.m + '-' + u.d; (byDay[gk] = byDay[gk] || []).push(u); });
      const gks = Object.keys(byDay).sort((x, y) => { const a2 = x.split('-').map(Number), b2 = y.split('-').map(Number); return a2[0] - b2[0] || a2[1] - b2[1]; });
      const addbox = `<div class="addx"><input id="exn" type="text" placeholder="اكتب حاجة مخلصتهاش وضيفها..." maxlength="140" dir="auto"><button type="button" class="btn gold" data-addextra="1">+ أضف</button></div>`;
      const ex = extra.length ? `<h3 class="cuh">اللي ضفته إنت</h3>` + extra.map((x, i) => `<div class="task"><div class="tk"><button type="button" class="ck" data-xtog="${i}" aria-pressed="${!!x.d}"><i>${TICK(20, '#fff')}</i></button><span class="ex cux${x.d ? ' done' : ''}"><strong>${esc(x.t)}</strong></span><button type="button" class="xdel" data-xdel="${i}" aria-label="احذف">\u00d7</button></div></div>`).join('') : '';
      const un = gks.length ? gks.map((gk) => { const it = byDay[gk], im = it[0].m, id = it[0].d; return `<h3 class="cuh">${wday(im, id)} ${id} ${MONTHS[im].n}</h3>` + it.map((u) => `<div class="task"><div class="tk"><button type="button" class="ck" data-undone="${u.m}|${u.d}|${u.st}|${u.id}" aria-pressed="false" aria-label="خلصت: ${esc(u.title)}"><i>${TICK(20, '#fff')}</i></button><span class="ex cux"><strong>${esc(u.title)}</strong><small>${esc(STN[u.st].name)}</small></span></div></div>`).join(''); }).join('') : `<p class="mut" style="margin:16px 0 4px">مفيش حاجة ناقصة من الأسبوع — كله متقفل! استمتع بجمعتك. \ud83d\udc7b</p>`;
      return `<section class="card up"><h2 style="font-size:26px">ما لم يتم إنجازه</h2><p class="mut" style="margin:6px 0 2px">كل اللي مخلصتهوش في الست أيام اللي فاتوا، من كل المحطات. قفّله النهارده، أو ضيف حاجة من عندك.</p>${addbox}${ex}${un}</section>`;
    };
    const body = !r ? fridayBody() : `<section class="card tasks up">${S.party ? `<div class="cf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#3c4fe0', '#ffd25e', '#ffab94', '#a8defa'][i % 4]};animation-delay:${(i % 7) * .09}s"></i>`).join('')}</div>` : ''}
<div class="tabs" role="group" aria-label="اختار المحطة">${STN.map((x, i) => `<button type="button" data-st="${i}" aria-pressed="${st === i}">${x.name} <small>${cnt[i][0]} من ${cnt[i][1]}</small></button>`).join('')}</div>
<h2>${esc(r[3])}</h2><div class="sub"><p class="mut">${esc(r[4])}</p><button type="button" class="lnk" data-exall="1">${ts.every((t) => S.open.has(k + t[0])) ? 'اقفل الكل' : 'افتح الكل'}</button></div>
${ts.map((t, i) => { const on = Store.get(k, t[0]) === true, op = S.open.has(k + t[0]), nl = t[4].length, hint = /push$/.test(t[0]) ? 'اكتب سطورك هنا' : nl === 1 ? 'لينك واحد' : nl === 2 ? 'لينكين' : nl ? nl + ' لينكات' : t[5] ? 'الخطوات' : ''; return `<div class="task${i === next ? ' next' : ''}"><div class="tk"><button type="button" class="ck" data-task="${t[0]}" aria-pressed="${on}" aria-label="خلصت: ${esc(t[1])}"><i class="${S.last === t[0] && on ? 'pop' : ''}">${TICK(20, '#fff')}</i></button><button type="button" class="ex" data-ex="${t[0]}" aria-expanded="${op}"><span><strong>${esc(t[1])}</strong><small>${esc(op || !hint ? t[2] : hint)}</small></span><time>${t[3]}</time><svg class="ar" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><div class="det" ${op ? '' : 'hidden'}>${/push$/.test(t[0]) ? `<div class="notes">${['اتعلمت إيه؟', 'وقفت في إيه؟', 'هراجع إيه؟'].map((q, j) => `<label for="n${j}">${q}<textarea id="n${j}" data-note="${X.pre}n${j}" rows="1" maxlength="2000"></textarea></label>`).join('')}</div>` : ''}${t[5] ? `<ul class="steps">${t[5].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${links(t[4])}</div></div>`; }).join('')}</section>`;
    const side = `<div class="side">${r ? `<section class="card gold"><h2>هتسلّم إيه في ${X.name}</h2><p style="margin:6px 0 0;font-size:18px">${esc(r[5])}</p>${st === 0 && m === 1 ? `<ul style="margin:6px 0 0;padding-inline-start:20px">${STEPS[d].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p style="margin:8px 0 0">${st === 0 && m === 1 ? 'من غير ما تفتح حاجة. لو وقفت أكتر من 20 دقيقة، ارجع للدرس وبس.' : st === 3 ? 'العرض الواحد المتفصل أحسن من عشرة منسوخين. واتفق واقبض جوه الموقع بس.' : st === 2 ? 'لو لينك مشتغلش، اسمه وشرحه مكتوبين تحته. دوس «ابحث عنه بالاسم».' : 'لو وقفت أكتر من 20 دقيقة، ارجع للفيديو وبس.'}</p></section>` : ''}
<section class="card"><h2 style="margin-bottom:10px">تقدمك</h2><div class="pr"><span>مهام ${X.name}</span><strong>${n} من ${N}</strong></div><div class="meter"><i style="width:${N ? n / N * 100 : 0}%"></i></div><div class="pr"><span>${X.name} في ${MONTHS[m].n}</span><strong>${s.by[st][m]} من ${Object.keys(PLAN[m]).length} يوم</strong></div><div class="pr"><span>أيام اشتغلت فيها</span><strong>${s.worked}</strong></div><div class="pr"><span>تطبيقات خلصتها</span><strong>${s.built}</strong></div></section></div>`;
    return `<div class="head"><section class="hero wrap"><svg viewBox="0 0 1360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="tw" fill="#fff"><circle cx="120" cy="40" r="2"/><circle cx="430" cy="90" r="1.700"/><circle cx="700" cy="30" r="2"/><circle cx="900" cy="130" r="1.800"/></g><g class="tw" fill="#ffd25e" style="animation-delay:1.200s"><circle cx="250" cy="110" r="2"/><circle cx="560" cy="50" r="1.800"/><circle cx="1010" cy="60" r="2"/></g></svg>
<div><h1>${wday(m, d)} ${d} ${MONTHS[m].n}</h1><p>${sub}</p><div class="daynav"><button type="button" data-step="-1" ${m === 1 && d === 2 ? 'disabled' : ''}>اليوم اللي قبله</button>${onCur ? '' : '<button type="button" data-step="0">ارجع للنهارده</button>'}<button type="button" data-step="1" ${m === 6 && d === 30 ? 'disabled' : ''}>اليوم اللي بعده</button></div></div><div class="left" id="left">${c.html}</div></section></div>
<section class="head" aria-label="محطات اليوم"><div class="sky ns wrap">${sky}</div></section><main class="main wrap two">${body}${side}</main>`;
  };

  // رف الكتب: كتب الخطة بالترتيب، وبعدها كتب أشاد بيها رجال الأعمال
  const shelf = () => {
    const sec = (id, title, sub, html) => `<section class="card shelf"><h2>${title}</h2><p class="mut">${sub}</p><button type="button" class="btn ghost" data-shelf="${id}" aria-expanded="${S.shelf === id}">${S.shelf === id ? 'اقفل القايمة' : 'افتح القايمة'}</button>${S.shelf === id ? html() : ''}</section>`;
    const book = (b, n) => `<div class="bk1"><strong>${n ? n + '. ' : ''}${esc(b.t)}</strong><p>${esc(b.y)}</p>${b.w ? `<p><b>أشاد بيه:</b> ${esc(b.w)}</p>` : ''}${n ? `<p class="mut">حوالي ${b.p} صفحة. ${b.d ? `يبدأ ${b.d[1]} ${MONTHS[b.d[0]].n}` : 'بعد يونيو'}</p>` : ''}${links(b.l)}</div>`;
    const top = BOOKS.map((b, i) => [b, i + 1]).concat(BOOKS_MORE.map((b) => [b, 0])).filter(([b]) => b.w).sort((a, b) => b[0].w.split('،').length - a[0].w.split('،').length);
    const src = (u, n) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`;
    return sec('plan', `كتب الخطة: ${BOOKS.length} كتاب`, 'بالترتيب من السهل للصعب، 50 صفحة كل يوم مذاكرة.', () => BOOKS.map((b, i) => book(b, i + 1)).join('')) + sec('top', `كتب أشاد بيها رجال الأعمال: ${top.length} كتاب`, 'منها قايمة جيف بيزوس كاملة. اللي أشاد بيها أكتر من واحد في الأول، والمرقّم موجود في خطتك.', () => top.map(([b, n]) => book(b, n)).join('') + `<p class="mut">الأسماء متجمعة من ${src('https://mostrecommendedbooks.com/lists/books-billionaires-read', 'Most Recommended Books')} و${src('https://bookauthority.org/experts/billionaires', 'BookAuthority')} و${src('https://fs.blog/jeff-bezoss-reading-list/', 'قايمة بيزوس في Farnam Street')}.</p>`) + sec('bl', `باقي دروس بلندر: ${BLENDER_MORE.reduce((n, x) => n + x[1].length, 0)} درس`, 'الأساسي موجود في أيام الموشن. دول إضافيين، خد منهم اللي مشروعك محتاجه.', () => BLENDER_MORE.map((x) => `<div class="bk1"><strong>${esc(x[0])}</strong>${links(x[1])}</div>`).join('')) + sec('biz', 'كورسات بيزنس مجانية', 'وكل يوم خميس فيه فيديو بيزنس في خطتك.', () => links(BIZ_COURSES));
  };
  const viewMonth = () => {
    const { m, d, st } = S, X = STN[st], MO = X.months, PL = X.plan, M = MO[m], r = PL[m][d], [cm, cd] = current(); let cells = '';
    for (let i = 0; i < M.blank; i++) cells += '<div></div>';
    for (let n = m === 1 ? 2 : 1; n <= M.len; n++) { const x = PL[m][n], c = COLS[x ? x[1] : 'off'], f = full(m, n, st); cells += `<button type="button" class="cell${cm === m && cd === n ? ' td' : ''}" data-day="${n}" aria-pressed="${n === d}" aria-label="${esc(wday(m, n) + ' ' + n + ' ' + M.n + ': ' + (x ? x[3] : 'راحة') + (f ? '، خلص' : ''))}" style="background:${c[0]};color:${c[1]}"><span><b>${n}</b><span class="tr">${x ? esc(x[0]) : ''}</span></span><span>${x ? esc(x[2]) : 'الجمعة راحة'}</span>${f ? `<i class="dn">${TICK(14, '#fff')}</i>` : ''}</button>`; }
    const seen = {}; Object.values(PL[m]).forEach((x) => { seen[x[0]] = x[1]; });
    const total = Object.values(PL[m]).reduce((a, x) => a + x[6].length, 0);
    return `<main class="main wrap"><div class="tabs" role="group" aria-label="اختار المحطة">${STN.map((x, i) => `<button type="button" data-st="${i}" aria-pressed="${st === i}">${x.name}</button>`).join('')}</div><div class="pills ns" role="group" aria-label="اختار الشهر">${MONTHS.slice(1).map((x, i) => `<button type="button" data-month="${i + 1}" aria-pressed="${i + 1 === m}">${x.n}</button>`).join('')}</div>
<div><h1 class="mh">${M.h}</h1><p class="mut" style="margin:4px 0 0">${M.s} دوس على أي يوم تشوف تفاصيله ولينكاته.</p></div>
<section class="day up" id="day" aria-label="اليوم المختار"><div class="top"><div style="flex:1 1 260px"><div class="lt">${wday(m, d)} ${d} ${M.n}</div><h2>${r ? esc(r[3]) : 'يوم الراحة'}</h2><div>${r ? esc(r[4]) : 'مفيش دروس ولا مشاريع.'}</div>${r ? `<div style="margin-top:6px"><strong>التطبيق:</strong> ${esc(r[5])}</div>${r[8] ? `<ul style="margin:4px 0 0;padding-inline-start:20px">${r[8].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}` : ''}</div>${r ? '<button type="button" class="btn gold" data-open="1">افتح مهام اليوم</button>' : ''}</div>${r ? links(r[6]) + (st === 2 ? `<div><strong>القراءة:</strong> ${esc(BOOKS[r[9][0]].t)}، صفحة ${r[9][1]} لـ ${r[9][2]}</div>${links(BOOKS[r[9][0]].l.concat(r[10] ? [r[10]] : []))}` : st === 3 ? `<div><strong>الإنجليزي:</strong> قاعدة الأسبوع: ${esc(r[9][0])}</div><ul style="margin:4px 0 0;padding-inline-start:20px">${r[9][1].map((e) => `<li>${esc(e[1])}، ${e[2]}</li>`).join('')}</ul>${links(r[9][1][3][4])}` : '') : ''}</section>
<div class="cal">${WEEK.map((w, i) => `<div class="wd"><em>${w}</em><i aria-hidden="true">${'سحنثرخج'[i]}</i></div>`).join('')}${cells}</div>
<div class="leg">${Object.keys(seen).map((x) => `<span style="background:${COLS[seen[x]][0]};color:${COLS[seen[x]][1]}">${esc(x)}</span>`).join('')}</div>
<section aria-label="كل لينكات الشهر"><button type="button" class="btn" data-all="1" aria-expanded="${S.all}">${S.all ? 'اقفل القايمة' : `اعرض كل لينكات ${M.n} (${total})`}</button>${S.all ? Object.keys(PL[m]).map((k) => `<div class="card alld" style="margin-top:12px"><div class="mut">${wday(m, +k)} ${k} ${M.n}</div><strong>${esc(PL[m][k][3])}</strong>${links(PL[m][k][6])}</div>`).join('') : ''}</section>${st === 2 ? shelf() : st === 3 ? `<section class="card shelf"><h2>فيديوهات إضافية</h2><p class="mut">من اللينكات اللي بعتها. مش أساسية في الخطة، اتفرج عليها لو الموضوع يهمك.</p><button type="button" class="btn ghost" data-shelf="fm" aria-expanded="${S.shelf === 'fm'}">${S.shelf === 'fm' ? 'اقفل القايمة' : 'افتح القايمة'}</button>${S.shelf === 'fm' ? FREE_MORE.map((x) => `<div class="bk1"><strong>${esc(x[0])}</strong>${links(x[1])}</div>`).join('') : ''}</section>` : ''}
<h2 style="font-size:28px;margin-top:14px">${m === 1 && !st ? 'بعد الشهر: خمس شهور بناء' : 'باقي الشهور'}</h2><div class="others">${MO.map((x, i) => !x || i === m ? '' : `<button type="button" data-month="${i}" style="background:${COLS[x.c][0]};color:${COLS[x.c][1]}"><b>${x.n}</b><span>${x.p}</span><strong style="margin-top:auto;padding-top:8px">افتح الشهر</strong></button>`).join('')}</div></main>`;
  };

  const viewStats = () => {
    const s = stat(), st = Store.status, NF = STN.flatMap((x) => [0, 1, 2].map((j) => x.pre + 'n' + j)), DN = s.days.reduce((a, b) => a + b, 0), notes = LIST.filter(([m, d]) => NF.some((f) => (Store.get(key(m, d), f) || '').trim())).reverse();
    return `<main class="main wrap"><section class="card" style="background:#10163f;color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:20px 34px">${ghost(110, 130, DN, LIST.length * NS, 'g2')}<div style="flex:1 1 240px"><h1 class="mh">خلصت ${DN} من ${LIST.length * NS} محطة</h1><p style="margin:4px 0 0;color:#dde1fb">${STN.map((x, i) => `${x.name}: ${s.days[i]} من ${LIST.length}`).join('. ')}. الشبح بيتملي مع كل محطة تخلصها.</p></div></section>
<div class="big"><div><b>${s.worked}</b>أيام اشتغلت فيها</div><div><b>${s.tasks}</b>مهام خلصت</div><div><b>${s.built}</b>تطبيقات خلصت</div><div><b>${notes.length}</b>أيام كتبت فيها سطورك</div></div>
<div class="main g2" style="padding:0"><section class="card"><h2 style="font-size:22px;margin-bottom:8px">الشهور</h2>${MONTHS.map((x, i) => { if (!x) return ''; const T = Object.keys(PLAN[i]).length; return `<div class="hm"><strong>${x.n}</strong>${STN.map((q, a) => `<button type="button" data-month="${i}" data-sta="${a}"><span class="pr"><span>${q.name}</span><span>${s.by[a][i]} من ${T} يوم</span></span><span class="meter" style="display:block"><i style="width:${s.by[a][i] / T * 100}%"></i></span></button>`).join('')}</div>`; }).join('')}</section>
<div class="side"><section class="card" id="save"><h2>الحفظ</h2><p style="margin:6px 0 0" id="savetext">${esc(st.text)}</p>${st.canLogin ? (st.user ? `<p class="mut" style="margin:4px 0 12px" dir="auto">${esc(st.user)}</p><button type="button" class="btn ghost" data-out="1">تسجيل خروج</button>` : `<form class="f" id="login"><label>الإيميل<input type="email" name="email" autocomplete="email" required dir="ltr"></label><label>الباسورد<input type="password" name="password" autocomplete="current-password" minlength="8" required dir="ltr"></label><div class="row"><button class="btn" value="in">دخول</button><button class="btn ghost" value="new">حساب جديد</button></div></form>`) : ''}<p role="status" id="authmsg" style="margin:10px 0 0">${esc(S.msg)}</p></section>
<section class="card bk"><h2>نسخة من تقدمك</h2><p class="mut" style="margin:6px 0 10px">انقل تقدمك بين النسختين، أو احتفظ بيه عندك.</p><label for="bk">الكود<textarea id="bk" rows="3" dir="ltr" placeholder="الصق الكود هنا"></textarea></label><div class="row" style="margin-top:10px"><button type="button" class="btn" data-copy="1">انسخ تقدمي</button><button type="button" class="btn ghost" data-paste="1">رجّع من الكود</button></div><p role="status" id="bkmsg" style="margin:10px 0 0"></p></section></div></div>
${notes.length ? `<section class="card"><h2 style="font-size:22px">سطورك</h2>${notes.map(([m, d]) => `<div class="log"><strong>${wday(m, d)} ${d} ${MONTHS[m].n}</strong>${STN.map((w) => { const L = ['اتعلمت', 'وقفت في', 'هراجع'].map((q, j) => { const v = (Store.get(key(m, d), w.pre + 'n' + j) || '').trim(); return v ? `<p><span class="mut">${q}:</span> ${esc(v)}</p>` : ''; }).join(''); return L ? `<div class="mut" style="margin-top:6px">${w.name}</div>${L}` : ''; }).join('')}</div>`).join('')}</section>` : ''}</main>`;
  };

  const fillNotes = () => document.querySelectorAll('[data-note]').forEach((e) => { e.value = Store.get(key(...S.at), e.dataset.note) || ''; e.style.height = 'auto'; e.style.height = Math.max(46, e.scrollHeight + 3) + 'px'; });
  const sync = () => { const e = $('#sync'); e.className = 'sync ' + Store.status.mode; e.querySelector('span').textContent = Store.status.text; e.setAttribute('aria-label', Store.status.text); };
  const render = (enter) => {
    app.classList.toggle('enter', !!enter);
    const sky = $('.sky'), x = sky ? sky.scrollLeft : 0, a = document.activeElement, back = a && a.dataset && ['task', 'ex', 'st', 'exall', 'day', 'month', 'step', 'all', 'shelf'].find((k) => k in a.dataset), sel = back && `[data-${back}="${a.dataset[back]}"]`;
    app.innerHTML = S.view === 'today' ? viewToday() : S.view === 'month' ? viewMonth() : viewStats();
    document.querySelectorAll('.nav button').forEach((b) => { if (b.dataset.go === S.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if ($('.sky')) $('.sky').scrollLeft = x; fillNotes(); sync();
    if (sel && $(sel)) $(sel).focus({ preventScroll: true });
    S.last = ''; S.party = false;
  };
  const show = (v) => { S.view = v; S.msg = ''; if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); render(true); scrollTo(0, 0); };
  const typing = () => { const a = document.activeElement; return a && /TEXTAREA|INPUT/.test(a.tagName); };
  let late = false;

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if (b.id === 'tog') { const dk = document.body.classList.toggle('dk'); b.setAttribute('aria-checked', dk); try { localStorage.setItem('ghost-theme', dk ? 'dark' : 'light'); } catch (x) {} }
    else if (D.go) show(D.go);
    else if (D.st) { S.st = +D.st; S.all = false; render(); }
    else if (D.task) { const k = key(...S.at), on = Store.get(k, D.task) !== true; Store.put(k, D.task, on); S.last = D.task; S.party = on && full(...S.at, S.st); render(); }
    else if (D.ex) { const x = key(...S.at) + D.ex; S.open.has(x) ? S.open.delete(x) : S.open.add(x); render(); }
    else if (D.exall) { const k = key(...S.at), a = tasksOf(...S.at, S.st).map((t) => k + t[0]), all = a.every((x) => S.open.has(x)); a.forEach((x) => all ? S.open.delete(x) : S.open.add(x)); render(); }
    else if (D.step) { if (D.step === '0') S.at = current(); else { const t = new Date(2027, S.at[0] - 1, S.at[1] + +D.step); S.at = [t.getMonth() + 1, t.getDate()]; } render(); }
    else if (D.day) { S.d = +D.day; render(); const p = $('#day'); if (p.getBoundingClientRect().top < 0 || p.getBoundingClientRect().top > innerHeight) p.scrollIntoView({ block: 'start' }); }
    else if (D.month) { if (D.sta) S.st = +D.sta; S.m = +D.month; const c = current(); S.d = c[0] === S.m ? c[1] : +Object.keys(PLAN[S.m])[0]; S.all = false; if (S.view !== 'month') show('month'); else { render(true); scrollTo(0, 0); } }
    else if (D.shelf) { S.shelf = S.shelf === D.shelf ? '' : D.shelf; render(); }
    else if (D.all) { S.all = !S.all; render(); }
    else if (D.open) { S.at = [S.m, S.d]; show('today'); }
    else if (D.out) { await Store.logout(); }
    else if (D.undone) { const p = D.undone.split('|'), kk = key(+p[0], +p[1]); Store.put(kk, p[3], Store.get(kk, p[3]) !== true); render(); }
    else if (D.addextra) { const el = $('#exn'), v = (el && el.value || '').trim(); if (!v) return; const kk = key(...S.at), arr = getExtra(kk); arr.push({ t: v, d: false }); Store.put(kk, 'extra', JSON.stringify(arr)); render(); const e2 = $('#exn'); if (e2) e2.focus(); }
    else if (D.xtog) { const kk = key(...S.at), arr = getExtra(kk), i = +D.xtog; if (arr[i]) { arr[i].d = !arr[i].d; Store.put(kk, 'extra', JSON.stringify(arr)); render(); } }
    else if (D.xdel) { const kk = key(...S.at), arr = getExtra(kk); arr.splice(+D.xdel, 1); Store.put(kk, 'extra', JSON.stringify(arr)); render(); }
    else if (D.copy) { const t = $('#bk'); t.value = Store.dump(); try { await navigator.clipboard.writeText(t.value); $('#bkmsg').textContent = 'اتنسخ. الصقه في أي مكان عندك.'; } catch (x) { t.select(); $('#bkmsg').textContent = 'الكود في المربع. انسخه بإيدك.'; } }
    else if (D.paste) { const n = Store.load($('#bk').value.trim()); if (n < 0) $('#bkmsg').textContent = 'الكود مش مظبوط. انسخه كله من النسخة التانية.'; else { b.focus(); render(); $('#bkmsg').textContent = `رجع تقدم ${n} يوم.`; } }
  });
  document.addEventListener('input', (e) => { const n = e.target.dataset && e.target.dataset.note; if (!n) return; Store.put(key(...S.at), n, e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.max(46, e.target.scrollHeight + 3) + 'px'; });
  document.addEventListener('submit', async (e) => { if (e.target.id !== 'login') return; e.preventDefault(); const f = new FormData(e.target); $('#authmsg').textContent = 'ثانية واحدة...'; const r = await Store.login(f.get('email').trim(), f.get('password'), e.submitter && e.submitter.value === 'new'); S.msg = r; if ($('#authmsg')) $('#authmsg').textContent = r || 'دخلت.'; });
  document.addEventListener('focusout', () => setTimeout(() => { if (late && !typing()) { late = false; render(); } }, 0));
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (['today', 'month', 'stats'].includes(h) && h !== S.view) show(h); });

  S.st = nowSt();
  let dark = false; try { dark = localStorage.getItem('ghost-theme') === 'dark'; } catch (e) {}
  document.body.classList.toggle('dk', dark); $('#tog').setAttribute('aria-checked', dark);
  $('#foot').innerHTML = (CONFIG.twinUrl ? `<a href="${esc(CONFIG.twinUrl)}" target="_blank" rel="noopener">لو النسخة دي وقعت، افتح ${esc(CONFIG.twinName)}</a>` : '') + '<span>التوقيت على ساعة جهازك</span>';
  const h = location.hash.slice(1); if (['today', 'month', 'stats'].includes(h)) S.view = h;
  render(true);
  Store.start((what) => { sync(); if (what === 'status' && S.view !== 'stats') return; if (typing()) { late = true; const t = $('#savetext'); if (t) t.textContent = Store.status.text; } else render(); });
  let was = current().join(), wst = clock().st;
  setInterval(() => { const c = clock(), now = current().join(); if (now !== was) { if (S.at.join() === was) S.at = current(); was = now; if (!typing()) render(); else late = true; } else if (c.st !== wst) { wst = c.st; if (c.st >= 0 && c.st < NS) S.st = c.st; if (S.view === 'today' && !typing()) render(); } else if ($('#left')) $('#left').innerHTML = c.html; }, 15000);
  // نسخة GitHub بتشتغل من غير نت وبتتثبّت كتطبيق
  if (!self.claude && 'serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
}
