(() => {
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };

const T = ['Зарождение учёта', 'Принципы, предмет и метод', 'Нормативное регулирование', 'Счета и двойная запись', 'Формы и регистры', 'Синтетика и аналитика', 'Касса', 'Расчётный счёт', 'Основные средства', 'Нематериальные активы', 'Запасы', 'Оплата труда', 'Готовая продукция', 'Расчёты', 'Торговля', 'Финансовые вложения', 'Особые сделки', 'Валюта', 'Капитал', 'Финансовые результаты', 'Налог на прибыль', 'Отчётность'];
const CATS = [
  ['Прошлые варианты: Google Формы', [1, 2, 3].map(n => ['f' + n, 'Тест ' + n])],
  ['Прошлые варианты: Quizlet', [['q1', 'Фин учет тесты'], ['q2', 'Проводки'], ['q3', 'Подготовка к экзамену']]],
  ['Новые варианты', [3, 4].map(n => ['n' + n, 'Тест ' + n])],
  ['Задачник по темам', T.slice(0, 11).map((t, i) => ['z' + (i + 1), (i + 1) + '. ' + t])],
  ['OnlineTestPad', T.map((t, i) => ['o' + (i + 1), (i + 1) + '. ' + t])],
  ['Дополнительные вопросы от Claude', [['m', 'База в логике преподавателя']]]
];
const Q = window.QUESTIONS || [], M = {};
for (const q of Q) M[q.i] = q;

/* исправления из fixes.js */
const wrong = [];
for (const [id, f] of Object.entries(window.FIXES || {})) {
  const q = M[id], a = String((f && f.answer) || '').trim().toLowerCase();
  if (!q || !a) { wrong.push(id); continue }
  const find = x => { const r = []; x.o.forEach((o, i) => { const t = o.toLowerCase(); if (/^[а-д]$/.test(a) ? t.startsWith(a + ')') : t.includes(a)) r.push(i) }); return r };
  const k = find(q);
  if (k.length !== 1) { wrong.push(id); continue }
  const same = /^[а-д]$/.test(a) ? [q] : Q.filter(x => x.g === q.g && find(x).length === 1);
  for (const x of same) { x.k = find(x); if (f.why) x.w = f.why; x.b = 'Ответ исправлен после обсуждения.'; delete x.c; delete x.d }
}

let st = get('fu-stat', {}), sel = new Set(get('fu-sel', [])), S = get('fu-run', null), tick, bad = [];
if (S && !(S.l || []).every(i => M[i])) S = null;
const save = () => put('fu-run', S);
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a };
const uniq = a => { const g = new Set(); return a.filter(q => !g.has(q.g) && g.add(q.g)) };
const pool = () => uniq(Q.filter(q => q.s.some(s => sel.has(s))));
const disputed = () => uniq(Q.filter(q => q.c));
const show = id => { clearInterval(tick); for (const s of ['home', 'quiz', 'res', 'dis']) $(s).hidden = s !== id; window.scrollTo(0, 0) };
const setHash = h => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search) };

function home() {
  show('home'); setHash('');
  let a = 0, b = 0; for (const i in st) if (M[i]) st[i] ? a++ : b++;
  $('sok').textContent = a; $('sno').textContent = b;
  $('cov').textContent = `Отвечено ${a + b} из ${Q.length}. Ошибка уходит, когда ответишь на вопрос верно.`;
  $('warn').hidden = !wrong.length; $('warn').textContent = 'Не сработали строки в fixes.js: ' + wrong.join(', ');
  $('resume').hidden = !S; if (S) $('resume').textContent = `Продолжить ${S.x ? 'экзамен' : 'тест'}: ${S.a.filter(x => x != null).length} из ${S.l.length}`;
  $('fix').hidden = !b; $('fix').textContent = `Работа над ошибками: ${b}`;
  const c = disputed().length; $('disp').hidden = !c; $('disp').textContent = `Спорные вопросы: ${c}`;
  cats();
}
function cats() {
  $('cats').innerHTML = CATS.map(([n, l], i) => `<div class="cat"><header><h2>${n}</h2>${i ? '' : '<button class="lnk" data-both="1">Формы и Quizlet вместе</button>'}${l.length > 1 ? `<button class="lnk" data-all="${i}">${l.every(x => sel.has(x[0])) ? 'Снять все' : 'Выбрать все'}</button>` : ''}</header><div class="ch">${l.map(([k, t]) => `<button data-k="${k}" aria-pressed="${sel.has(k)}">${t}<span>${Q.filter(q => q.s.includes(k)).length}</span></button>`).join('')}</div></div>`).join('');
  bar();
}
function bar() { const p = pool().length, n = +$('cnt').value; $('go').disabled = !p; $('go').textContent = p ? `Начать: ${n ? Math.min(n, p) : p} из ${p}` : 'Выбери темы'; put('fu-sel', [...sel]) }
function start(list, x) {
  S = { l: list.map(q => q.i), o: list.map(q => { const a = q.o.map((_, i) => i); return q.h ? mix(a) : a }), a: list.map(() => null), n: 0, x: x ? 1 : 0, e: x === 2 ? Date.now() + 15e5 : 0 };
  save(); draw();
}
function draw() {
  show('quiz'); setHash('');
  const q = M[S.l[S.n]], a = S.a[S.n], done = a != null && !S.x, N = S.l.length;
  $('pos').textContent = `${S.x ? 'Экзамен. ' : ''}${S.n + 1} из ${N}`; $('pi').style.width = (S.n + 1) / N * 100 + '%';
  $('ref').textContent = `${q.r}, код ${q.i}`; $('qt').textContent = q.q;
  $('op').innerHTML = S.o[S.n].map((o, j) => { const c = done ? (q.k.includes(o) ? 'r' : o === a ? 'w' : '') : o === a ? 'sel' : ''; return `<button data-o="${o}" class="${c}" ${done ? 'disabled' : ''} ${o === a ? 'aria-current="true"' : ''}><i>${c === 'r' ? '✓' : c === 'w' ? '✕' : j + 1}</i><span>${esc(q.o[o])}</span></button>` }).join('');
  $('why').hidden = !done; if (done) $('why').innerHTML = why(q, a);
  $('prev').disabled = !S.n; $('next').textContent = S.n === N - 1 ? 'Завершить' : 'Далее'; $('next').disabled = !S.x && a == null;
  $('tm').textContent = '';
  if (S.e) { const t = () => { const s = Math.max(0, Math.ceil((S.e - Date.now()) / 1e3)); $('tm').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; if (!s) finish() }; t(); if (S) tick = setInterval(t, 1e3) }
}
function notes(q, page) { return `<p>${fmt(q.w)}</p>${q.d && !page ? `<p><b>Что спорно.</b> ${esc(q.d)}</p>` : ''}${q.b ? `<p class="mut">${esc(q.b)}</p>` : ''}` }
function why(q, a) { const ok = q.k.includes(a); return `<strong class="${ok ? 'good' : 'bad'}">${a == null ? 'Без ответа' : ok ? 'Верно' : 'Неверно'}</strong>${notes(q)}${q.v ? `<p class="mut">${esc(q.v)}</p>` : ''}` }
const mark = (q, a) => { st[q.i] = q.k.includes(a) ? 1 : 0; put('fu-stat', st) };
function pick(o) {
  const q = M[S.l[S.n]]; if (!S.x && S.a[S.n] != null) return;
  S.a[S.n] = o; if (!S.x) mark(q, o); save();
  const y = window.scrollY; draw(); window.scrollTo(0, y);
  if (!S.x) { $('next').focus({ preventScroll: true }); const r = $('why').getBoundingClientRect(), h = innerHeight - 80; if (r.bottom > h) window.scrollBy(0, Math.min(r.bottom - h, r.top - 12)) }
}
function move(d) { if (d > 0 && S.n === S.l.length - 1) return finish(); S.n = Math.max(0, S.n + d); save(); draw(); $('qt').focus({ preventScroll: true }) }
function finish() {
  const R = S; S = null; put('fu-run', null);
  const L = R.l.map((i, j) => [M[i], R.a[j]]); if (R.x) L.forEach(([q, a]) => mark(q, a));
  const ok = L.filter(([q, a]) => q.k.includes(a)).length, N = L.length, p = Math.floor(ok * 30 / N + 1e-9);
  bad = L.filter(([q, a]) => !q.k.includes(a) && (R.x || a != null));
  $('rh').textContent = p >= 27 ? 'Отлично' : p >= 23 ? 'Хорошо' : p >= 18 ? 'Удовлетворительно' : 'Пока неуд'; $('mark').textContent = `${ok} из ${N}`;
  $('rt').textContent = bad.length ? `Ошибок: ${bad.length}. Ниже каждая с обоснованием.` : 'Ошибок нет.'; $('again').hidden = !bad.length;
  $('list').innerHTML = bad.map(([q, a]) => `<article><p class="mut">${esc(q.r)}, код ${q.i}</p><h3>${esc(q.q)}</h3>${a != null ? `<p class="bad">Твой ответ: ${esc(q.o[a])}</p>` : ''}<p class="good">Верно: ${esc(q.o[q.k[0]])}</p><div class="why">${why(q, a)}</div></article>`).join('');
  show('res');
}
function dispute() {
  const l = disputed(); show('dis'); setHash('#spornye');
  $('dt').textContent = `${l.length} вопросов, где нормы изменились или подходят два варианта. Под каждым написано, что именно спорно. Галочкой отмечен ответ, который сейчас стоит в тренажёре.`;
  $('dl').innerHTML = l.map(q => `<article><p class="mut">${esc(q.r)}, код ${q.i}</p><h3>${esc(q.q)}</h3><p class="dsp"><b>Что спорно.</b> ${esc(q.d)}</p><ul>${(q.i.startsWith('q') ? q.k : q.o.map((_, i) => i)).map(i => `<li class="${q.k.includes(i) ? 'y' : ''}">${esc(q.o[i])}</li>`).join('')}</ul><div class="why"><b>Почему сейчас такой ответ</b>${notes(q, 1)}</div></article>`).join('');
}
$('cats').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, y = window.scrollY; let f;
  if (d.both) { sel.clear(); CATS.slice(0, 2).forEach(c => c[1].forEach(x => sel.add(x[0]))); f = '[data-both]' }
  else if (d.k) { sel.has(d.k) ? sel.delete(d.k) : sel.add(d.k); f = `[data-k="${d.k}"]` }
  else { const l = CATS[d.all][1].map(x => x[0]), all = l.every(k => sel.has(k)); l.forEach(k => all ? sel.delete(k) : sel.add(k)); f = `[data-all="${d.all}"]` }
  cats(); window.scrollTo(0, y); const n = $('cats').querySelector(f); if (n) n.focus({ preventScroll: true });
};
$('cnt').onchange = bar;
$('go').onclick = () => { const p = pool(), n = +$('cnt').value || p.length; start(($('ord').value === 'r' ? mix(p) : p).slice(0, n)) };
$('exam').onclick = () => { let p = uniq(mix(Q)); if ($('x1').checked) p = p.filter(q => !q.t && !q.s.some(s => s[0] === 'o' && +s.slice(1) > 11)); start(p.slice(0, 30), $('xt').checked ? 2 : 1) };
$('fix').onclick = () => start(mix(Q.filter(q => st[q.i] === 0)));
$('disp').onclick = dispute; $('resume').onclick = draw;
$('dgo').onclick = () => start(mix(disputed()));
$('dcopy').onclick = () => {
  const t = disputed().map((q, i) => `${i + 1}. [${q.i}] ${q.q}\n${(q.i.startsWith('q') ? q.k : q.o.map((_, j) => j)).map(j => (q.k.includes(j) ? '✓ ' : '   ') + q.o[j]).join('\n')}\nЧто спорно: ${q.d}\nПочему сейчас такой ответ: ${q.w.replace(/\*\*/g, '')}`).join('\n\n');
  const ok = r => { $('dcopy').textContent = r ? 'Скопировано' : 'Не получилось скопировать'; setTimeout(() => $('dcopy').textContent = 'Скопировать списком', 2500) };
  const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = 0; document.body.append(a); a.select(); let r = false; try { r = document.execCommand('copy') } catch (e) {} a.remove(); ok(r) };
  navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(t).then(() => ok(true), old) : old();
};
$('op').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) pick(+b.dataset.o) };
$('next').onclick = () => move(1); $('prev').onclick = () => move(-1);
$('quit').onclick = $('menu').onclick = $('dmenu').onclick = home;
$('again').onclick = () => start(mix(bad.map(x => x[0])));
addEventListener('keydown', e => { if ($('quiz').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const b = $('op').children[+e.key - 1]; if (+e.key && b && !b.disabled) b.click() });
addEventListener('hashchange', () => { if (location.hash === '#spornye') dispute() });
location.hash === '#spornye' ? dispute() : home();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
