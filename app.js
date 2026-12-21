/* 하얀민들레마을 · THE INOK 홈페이지 스크립트
   내용은 content 폴더의 JSON 파일 5개에서 읽어 옵니다. 관리 화면(Pages CMS)에서 수정하면 이 파일이 바뀌고,
   홈페이지는 그 내용을 그대로 그립니다. 이 스크립트는 수정할 필요가 없습니다. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const br = v => esc(v).replace(/\n/g, '<br>');
const paras = v => String(v || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${br(p)}</p>`).join('');
/* 관리 화면은 사진 경로를 /images/파일.jpg 로 저장합니다. 어떤 주소에서도 열리도록 앞의 / 를 뗍니다. */
const src = p => { p = String(p || '').trim(); if (!p) return ''; if (/^https:\/\//.test(p)) return p; return p.replace(/^\/+/, ''); };
const safeUrl = u => /^https:\/\//.test(String(u || '')) ? u : '#';
const CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="12" cy="12" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/></svg>';
const slotInner = (p, label, alt) => src(p) ? `<img src="${esc(src(p))}" alt="${esc(alt || label || '')}" loading="lazy">` : `<span class="hint">${CAM}${esc(label || '사진 영역')}</span>`;
const tone = i => i % 5 ? ' t' + (i % 5) : '';
const on = x => x && x.show !== false;
const list = x => Array.isArray(x) ? x : [];

let C, modal = $('#modal'), lb = $('#lb'), lastFocus, GAL = [], li = 0, timer;

function start(data) {
  C = data || {};
  const I = C.info || {};
  const BOOK = safeUrl(I.booking);

  /* ---------- 디자인 (색상 · 제목 크기) ---------- */
  const D = C.design || {}, root = document.documentElement.style;
  const hex = v => /^#[0-9a-f]{3,8}$/i.test(String(v || '').trim()) ? String(v).trim() : '';
  const defaults = { background:'#FAFAF6', mint:'#DCE9DF', blue:'#B8CDD2', sage:'#8FA99A', text:'#343B3A', button:'#5E7A6B' };
  const map = { background:['--bg'], mint:['--mint'], blue:['--blue2'], sage:['--sage'], text:['--ink'], button:['--btn'] };
  for (const k in map) { const v = hex(D[k]); if (v && v.toUpperCase() !== defaults[k]) map[k].forEach(n => root.setProperty(n, v)); }
  root.setProperty('--ts', { '작게': .88, '크게': 1.12 }[D.titleSize] || 1);

  /* ---------- 메뉴 ---------- */
  const TGT = { '마을 이야기':'about', '숙소':'stay', '체험':'experience', '계절':'life', '갤러리':'gallery', '예약 안내':'reserve' };
  const menu = list(C.menu).filter(on).map(m => ({ ...m, target: TGT[m.target] || m.target }));
  if (menu.length) {
    $('#menu').innerHTML = menu.map(m => `<li><a href="#${esc(m.target)}">${esc(m.label)}</a></li>`).join('');
    $('#dlinks').innerHTML = menu.map(m => `<a class="m" href="#${esc(m.target)}">${esc(m.label)} <span>${esc(m.en || '')}</span></a>`).join('');
  }
  const allTargets = ['about','stay','experience','life','gallery','reserve'];
  allTargets.forEach(t => { const el = document.getElementById(t); if (el && list(C.menu).length) el.hidden = !menu.some(m => m.target === t); });

  /* ---------- 예약 · 전화 링크 ---------- */
  $$('.book').forEach(a => { a.href = BOOK; a.target = '_blank'; a.rel = 'noopener'; });
  const telHref = 'tel:' + String(I.tel || '').replace(/\D/g, '');
  $$('.tel').forEach(a => a.href = telHref);
  const mapUrl = 'https://map.naver.com/p/search/' + encodeURIComponent(I.address || I.name || '');
  $$('.map').forEach(a => { a.href = mapUrl; a.target = '_blank'; a.rel = 'noopener'; });
  $$('.blog').forEach(a => { a.href = safeUrl(I.blog); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- 메인 ---------- */
  const H = C.hero || {};
  if (H.kicker) $('#hKick').textContent = H.kicker;
  if (H.title) $('#hTitle').innerHTML = br(H.title);
  if (H.subtitle != null) $('#hEn').textContent = H.subtitle;
  if (H.note != null) { $('#hNote').textContent = H.note; $('#hNote').hidden = !H.note; }
  const hp = list(H.photos).map(src).filter(Boolean), hero = $('#top');
  hero.classList.toggle('has-photo', hp.length > 0);
  $('#hd').classList.toggle('light', hp.length > 0);
  $('#slides').innerHTML = hp.map((s, i) => `<div class="slide${i ? '' : ' on'}"><img src="${esc(s)}" alt=""></div>`).join('');
  $('#htot').textContent = String(Math.max(hp.length, 1)).padStart(2, '0');
  const sl = $$('.slide'), bar = $('#hbar'); let cur = 0;
  $('#hctl').classList.toggle('solo', sl.length < 2);
  if (sl.length > 1) {
    const go = n => { sl[cur].classList.remove('on'); cur = (n + sl.length) % sl.length; sl[cur].classList.add('on'); $('#hnum').textContent = String(cur + 1).padStart(2, '0'); bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run'); clearTimeout(timer); timer = setTimeout(() => go(cur + 1), 7000); };
    $('#hprev').onclick = () => go(cur - 1); $('#hnext').onclick = () => go(cur + 1); go(0);
  }

  /* ---------- 마을 소개 ---------- */
  const A = C.about || {};
  if (A.en) $('#aEn').textContent = A.en;
  if (A.title) $('#aTitle').innerHTML = br(A.title);
  if (A.body) $('#aBody').innerHTML = paras(A.body);
  const ap = $$('[data-slot]');
  ap.forEach(el => { const k = el.dataset.slot === 'about1' ? A.photo1 : A.photo2; el.innerHTML = slotInner(k, el.dataset.label); });
  $('#story').innerHTML = list(A.story).map((s, i) => `<article class="rv"><div class="slot${tone(i + 1)}">${slotInner(s.photo, (s.title || '') + ' 사진')}</div><span class="en">${esc(s.en)}</span><h3>${esc(s.title)}</h3><p>${br(s.text)}</p></article>`).join('');

  /* ---------- 섹션 제목 ---------- */
  const S = C.sections || {};
  $$('[data-sec]').forEach(el => { const s = S[el.dataset.sec]; if (!s) return;
    const en = el.querySelector('.en'), h = el.querySelector('h2'), p = el.querySelector('p');
    if (en && s.en) en.textContent = s.en; if (h && s.title) h.innerHTML = br(s.title); if (p && s.intro != null) p.innerHTML = br(s.intro); });

  /* ---------- 숙소 ---------- */
  const STAYS = list(C.stays).filter(on).map((s, i) => ({ ...s, id: 'stay-' + (i + 1) }));
  C._stays = STAYS;
  const priceDL = s => (s.weekday || s.weekend || s.max) ? `<dl class="price">${s.weekday ? `<dt>${esc(s.weekdayLabel || '평일')}</dt><dd>${esc(s.weekday)}</dd>` : ''}${s.weekend ? `<dt>${esc(s.weekendLabel || '주말 · 공휴일')}</dt><dd>${esc(s.weekend)}</dd>` : ''}<dd class="cap">1박 기준${s.max ? ' · 최대 ' + esc(s.max) : ''}${s.extra ? ' · 추가 인원 ' + esc(String(s.extra).replace('인원 추가 불가', '불가')) : ''}</dd></dl>` : '';
  $('#stayCards').innerHTML = STAYS.map(s => `<a class="card rv" href="#${s.id}"><div class="slot">${slotInner(s.photo, (s.name || '') + ' 대표 사진')}</div><div class="meta"><div><span class="en">${esc(s.en)}</span><h3>${esc(s.name)}</h3>${s.desc ? `<p>${br(s.desc)}</p>` : ''}${priceDL(s)}</div><span class="go" aria-hidden="true">→</span></div></a>`).join('');
  $('#stayList').textContent = STAYS.map(s => s.name).join(' · ');

  /* ---------- 체험 ---------- */
  const EXPS = list(C.experiences).filter(on).map((e, i) => ({ ...e, id: 'exp-' + i }));
  C._exps = EXPS;
  $('#expGrid').innerHTML = EXPS.map((e, i) => `<button class="xc rv" data-exp="${e.id}"><div class="slot${tone(i)}">${slotInner(e.photo, (e.name || '') + ' 사진')}</div><span class="ov"><span><span class="en">${esc(e.en)}</span><h3>${esc(e.name)}</h3></span><span class="more">${e.price ? `<span class="pr">${esc(e.price)}</span>` : ''}자세히 →</span></span></button>`).join('');
  $('#expList').textContent = EXPS.map(e => e.name).join(' · ');

  /* ---------- 계절 ---------- */
  $('#seasons').innerHTML = list(C.seasons).map(s => `<div class="season${src(s.photo) ? ' has-photo' : ''}"><div class="slot">${slotInner(s.photo, (s.title || '') + ' 풍경 사진')}</div><div class="t"><span class="en">${esc(s.en)}</span><h3>${esc(s.title)}</h3></div></div>`).join('');

  /* ---------- 갤러리 ---------- */
  GAL = list(C.gallery);
  const cats = ['전체', ...new Set(GAL.map(g => g.category || '기타'))], ratio = { '가로': '4/3', '세로': '3/4', '정사각': '1/1' };
  $('#filters').innerHTML = cats.map((c, i) => `<button aria-pressed="${!i}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  $('#gg').innerHTML = GAL.map((g, i) => `<button class="gi rv" data-i="${i}" data-c="${esc(g.category || '기타')}" aria-label="${esc(g.caption || g.category || '사진')} 크게 보기"><div class="slot${tone(i)}" style="aspect-ratio:${ratio[g.shape] || '4/3'}">${slotInner(g.photo, (g.category || '') + ' 사진', g.caption)}</div></button>`).join('');

  /* ---------- 예약 정보 · 푸터 ---------- */
  $('#telTxt').textContent = I.tel || '';
  const info = [['주소', I.address], ['전화', I.tel], ['운영 시간', I.hours], ['휴무', I.closed], ['편의시설', I.amenities], ['체크인', I.checkin], ['체크아웃', I.checkout]].filter(r => r[1]);
  const d = $('#infoList'); d.hidden = !info.length; d.innerHTML = info.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
  $('#fEn').textContent = 'White Dandelion Village  ·  Stay by ' + (I.brand || 'THE INOK 더인옥');
  $('#fInfo').innerHTML = [I.address, I.tel && '전화 ' + I.tel, [I.hours, I.closed].filter(Boolean).join(' · '), I.business].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('');

  obs(); route();
}

/* ---------- 체험 상세 창 ---------- */
const specs = rows => { const r = rows.filter(x => x[1]); return r.length ? `<ul class="spec">${r.map(x => `<li><span>${x[0]}</span><span>${esc(x[1])}</span></li>`).join('')}</ul>` : ''; };
function openExp(id) {
  const e = (C._exps || []).find(x => x.id === id); if (!e) return; lastFocus = document.activeElement;
  $('#mSlot').className = 'slot'; $('#mSlot').innerHTML = slotInner(e.photo, (e.name || '') + ' 사진');
  $('#mText').innerHTML = `<span class="en">${esc(e.en)}</span><h3 id="mTitle">${esc(e.name)}</h3>${e.desc ? `<p>${br(e.desc)}</p>` : ''}${specs([['체험 요금', e.price], ['소요 시간', e.time], ['인원', e.people], ['운영 시간', (C.info || {}).hours]])}<p style="font-size:14.5px">소수 정예 예약제로 운영하며, 예약 없이는 입장할 수 없습니다.</p><div style="margin-top:auto"><a class="btn pri" href="${esc(safeUrl((C.info || {}).booking))}" target="_blank" rel="noopener">네이버로 체험 예약 <span class="ar">→</span></a></div>`;
  modal.classList.add('open'); document.body.style.overflow = 'hidden'; $('#mx').focus();
}
const closeExp = () => { modal.classList.remove('open'); document.body.style.overflow = ''; lastFocus?.focus(); };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-exp]'); if (b) openExp(b.dataset.exp); });
$('#mx').onclick = closeExp; modal.addEventListener('click', e => { if (e.target === modal) closeExp(); });

/* ---------- 갤러리 확대 ---------- */
$('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.gi').forEach(x => x.classList.toggle('hide', b.dataset.c !== '전체' && x.dataset.c !== b.dataset.c)); });
const vis = () => $$('.gi:not(.hide)').map(x => +x.dataset.i);
const show = i => { const g = GAL[i] || {}, v = vis(); li = i; $('#lbSlot').className = 'slot' + tone(i); $('#lbSlot').innerHTML = slotInner(g.photo, (g.category || '') + ' 사진', g.caption); $('#lbCap').textContent = g.caption ? `${g.category} · ${g.caption}` : (g.category || ''); $('#lbNum').textContent = `${v.indexOf(i) + 1} / ${v.length}`; };
const step = d => { const v = vis(); show(v[(v.indexOf(li) + d + v.length) % v.length]); };
$('#gg').addEventListener('click', e => { const b = e.target.closest('.gi'); if (!b) return; lastFocus = b; show(+b.dataset.i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; $('#lx').focus(); });
const closeLb = () => { lb.classList.remove('open'); document.body.style.overflow = ''; lastFocus?.focus(); };
$('#lx').onclick = closeLb; $('#lp').onclick = () => step(-1); $('#ln').onclick = () => step(1); lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });

/* ---------- 숙소 상세 페이지 ---------- */
const det = $('#detail');
function renderDetail(s) {
  const I = C.info || {}, BOOK = esc(safeUrl(I.booking)), others = C._stays.filter(x => x !== s);
  const sp = specs([[(s.weekdayLabel || '평일') + ' (1박)', s.weekday], [(s.weekendLabel || '주말 · 공휴일') + ' (1박)', s.weekend], ['최대 인원', s.max], ['추가 인원', s.extra], ['체크인', I.checkin], ['체크아웃', I.checkout]]);
  const ph = list(s.photos); while (ph.length < 3) ph.push('');
  det.innerHTML = `<section class="dhero${src(s.photo) ? ' has-photo' : ''}"><div class="slot">${slotInner(s.photo, (s.name || '') + ' 대표 사진')}</div><div class="wrap"><a class="back" href="#stay">← 숙소 목록으로</a><span class="en">THE INOK · ${esc(s.en)}</span><h1>${esc(s.name)}</h1></div></section>
  <div class="wrap dbody"><div><h2>숙소 소개</h2>${s.desc ? `<p>${br(s.desc)}</p>` : `<p>하얀민들레마을의 숙박 브랜드 더인옥 THE INOK의 한옥 숙소입니다.</p>`}
  <div class="thumbs">${ph.map((p, i) => `<div class="slot${tone(i + 1)}">${slotInner(p, '객실 사진')}</div>`).join('')}</div>
  ${sp ? `<h2>요금 및 인원 <small style="font-family:Pretendard,sans-serif;font-size:14px;font-weight:500;color:var(--mute)">1박 기준</small></h2>${sp}` : ''}<p style="font-size:14.5px">모든 요금은 1박 기준입니다. 소수 정예 예약제로 운영하며, 예약 가능 날짜는 네이버 예약에서 확인해 주세요.</p></div>
  <aside class="aside"><span class="en">Reservation</span><h3>${esc(s.name)} 예약</h3>${s.weekday || s.weekend ? `<p>${esc(s.weekdayLabel || '평일')} ${esc(s.weekday)} · ${esc(s.weekendLabel || '주말 · 공휴일')} ${esc(s.weekend)}<br>1박 기준${s.max ? ' · 최대 ' + esc(s.max) : ''}</p>` : ''}<a class="btn pri" href="${BOOK}" target="_blank" rel="noopener">네이버로 예약하기</a>${I.tel ? `<a class="btn" href="tel:${esc(String(I.tel).replace(/\D/g, ''))}">전화 ${esc(I.tel)}</a>` : ''}</aside></div>
  <div class="wrap"><span class="en">Other Stays</span><h2 style="font-size:28px;margin:6px 0 24px">다른 숙소 둘러보기</h2><div class="others">${others.map((o, i) => `<a href="#${o.id}"><div class="slot${tone(i + 2)}">${slotInner(o.photo, '')}</div><span><span class="en">${esc(o.en)}</span><br><b>${esc(o.name)}</b></span></a>`).join('')}</div></div>`;
}
function route() {
  const h = location.hash.slice(1), s = (C?._stays || []).find(x => x.id === h);
  if (s) { renderDetail(s); document.body.classList.add('dv'); scrollTo({ top: 0, behavior: 'instant' }); closeDrawer(); }
  else if (document.body.classList.contains('dv')) { document.body.classList.remove('dv'); requestAnimationFrame(() => { const t = h && document.getElementById(h); t ? t.scrollIntoView() : scrollTo(0, 0); obs(); }); }
}
addEventListener('hashchange', route);

/* ---------- 메뉴 · 스크롤 ---------- */
const hd = $('#hd'), dr = $('#drawer'), bg = $('#burger');
const openDrawer = () => { dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false'); bg.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; };
function closeDrawer() { dr.classList.remove('open'); dr.setAttribute('aria-hidden', 'true'); bg.setAttribute('aria-expanded', 'false'); if (!modal.classList.contains('open') && !lb.classList.contains('open')) document.body.style.overflow = ''; }
bg.onclick = openDrawer; $('#dx').onclick = closeDrawer; dr.addEventListener('click', e => { if (e.target.closest('a')) closeDrawer(); });
document.addEventListener('keydown', e => { if (lb.classList.contains('open')) { if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); } else if (modal.classList.contains('open') && e.key === 'Escape') closeExp(); else if (e.key === 'Escape') closeDrawer(); });
const onScroll = () => { const y = scrollY, h = innerHeight * .7; hd.classList.toggle('solid', y > 60); $('#mbar').classList.toggle('show', y > h); $('#ftop').classList.toggle('show', y > h && y < document.body.scrollHeight - innerHeight * 1.6); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- 나타나기 효과 ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px' });
function obs() { $$('.rv:not(.in)').forEach(el => io.observe(el)); }

/* ---------- 내용 불러오기 ---------- */
const FILES = ['info', 'main', 'stays', 'experiences', 'photos'];
Promise.all(FILES.map(f => fetch('content/' + f + '.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))))
  .then(parts => start(Object.assign({}, ...parts)));
}
