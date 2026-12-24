const $ = (id) => document.getElementById(id);
const areas = {
  Maârif: [33.582, -7.64],
  Gauthier: [33.5904, -7.6335],
  Bourgogne: [33.6, -7.647],
  Habous: [33.577, -7.606],
  Anfa: [33.589, -7.664],
  'Centre Ville': [33.595, -7.613],
};
const cities = {
  __proto__: null,
  Casablanca: [33.59, -7.63],
  Rabat: [34.02, -6.84],
  Tangier: [35.76, -5.81],
  Marrakech: [31.63, -8.0],
  Agadir: [30.42, -9.59],
  Fès: [34.04, -5.0],
  Oujda: [34.68, -1.91],
  Meknès: [33.89, -5.55],
  Essaouira: [31.51, -9.77],
  Tétouan: [35.57, -5.37],
  Ouarzazate: [30.92, -6.91],
  Nador: [35.17, -2.93],
  Safi: [32.3, -9.23],
  Laâyoune: [27.15, -13.2],
  Dakhla: [23.69, -15.94],
  Salé: [34.04, -6.8],
  Kénitra: [34.26, -6.58],
  'Béni Mellal': [32.34, -6.36],
  'El Jadida': [33.25, -8.5],
  'Al Hoceima': [35.25, -3.93],
  Guelmim: [28.99, -10.06],
  Errachidia: [31.93, -4.43],
  Ifrane: [33.53, -5.11],
  Tarfaya: [27.94, -12.93],
  'Tan-Tan': [28.44, -11.1],
  Boujdour: [26.13, -14.48],
  Zagora: [30.33, -5.84],
  Smara: [26.74, -11.67],
};
const countryBounds = [
  [20.8, -17.2],
  [36.1, -0.9],
];
const cityLabels = {
  __proto__: null,
  Casablanca: ['Casablanca', 'الدار البيضاء'],
  Rabat: ['Rabat', 'الرباط'],
  Tangier: ['Tanger', 'طنجة'],
  Marrakech: ['Marrakech', 'مراكش'],
  Agadir: ['Agadir', 'أكادير'],
  Fès: ['Fès', 'فاس'],
  Oujda: ['Oujda', 'وجدة'],
  Meknès: ['Meknès', 'مكناس'],
  Essaouira: ['Essaouira', 'الصويرة'],
  Tétouan: ['Tétouan', 'تطوان'],
  Ouarzazate: ['Ouarzazate', 'ورزازات'],
  Nador: ['Nador', 'الناظور'],
  Safi: ['Safi', 'آسفي'],
  Laâyoune: ['Laâyoune', 'العيون'],
  Dakhla: ['Dakhla', 'الداخلة'],
  Salé: ['Salé', 'سلا'],
  Kénitra: ['Kénitra', 'القنيطرة'],
  'Béni Mellal': ['Béni Mellal', 'بني ملال'],
  'El Jadida': ['El Jadida', 'الجديدة'],
  'Al Hoceima': ['Al Hoceima', 'الحسيمة'],
  Guelmim: ['Guelmim', 'كلميم'],
  Errachidia: ['Errachidia', 'الرشيدية'],
  Ifrane: ['Ifrane', 'إفران'],
  Tarfaya: ['Tarfaya', 'طرفاية'],
  'Tan-Tan': ['Tan-Tan', 'طانطان'],
  Boujdour: ['Boujdour', 'بوجدور'],
  Zagora: ['Zagora', 'زاكورة'],
  Smara: ['Smara', 'السمارة'],
};
function displayCity(name) {
  const lang = $('lang').value;
  return lang === 'en' ? name : cityLabels[name]?.[lang === 'ar' ? 1 : 0] || name;
}
function normalizeName(name) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
function findCity(name) {
  const query = normalizeName(name);
  return Object.keys(cities).find((key) =>
    [key, ...(cityLabels[key] || [])].some((label) => normalizeName(label) === query),
  );
}

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function safe(value) {
  const span = document.createElement('span');
  span.textContent = value;
  return span.innerHTML;
}
const categories = {
  Roads: ['construction', 'road'],
  Lighting: ['lightbulb', 'light'],
  Cleanliness: ['trash-2', 'waste'],
  'Public spaces': ['trees', 'park'],
};
const examples = [
  ['Roads', 'Maârif', 'open', 24, 'Casablanca'],
  ['Lighting', 'Iberia', 'progress', 18, 'Tangier'],
  ['Cleanliness', 'Guéliz', 'open', 12, 'Marrakech'],
  ['Public spaces', 'Centre Ville', 'resolved', 9, 'Oujda'],
  ['Roads', 'Hay Al Matar', 'progress', 7, 'Laâyoune'],
  ['Roads', 'Centre Ville', 'open', 5, 'Dakhla'],
];
const languages = ['en', 'fr', 'ar'];
const t = (key) => words[key]?.[languages.indexOf($('lang').value)] || key;
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const place = (item) => [item.area, displayCity(item.city)].filter(Boolean).map(safe).join(', ');
const map = $('city-map');
const streetMap =
  window.L &&
  L.map(map, { scrollWheelZoom: false, zoomControl: false, zoomSnap: 0.1, minZoom: 3, maxZoom: 19 }).setView(
    [28.6, -9],
    5,
  );
const markers = new Map();
let picker, pointer, picked, editing;
let entries = [];
let profile = { name: '', avatar: 0 };
let filter = 'all';
let selected;
let city = '';
let local = false;
let saving = false;
const form = $('entry-form');
const cityField = form.elements.city;

function translated(item) {
  if (!item.sample) {
    if (item.kind !== 'report') return item;
    return { ...item, city: findCity(item.city) || item.city };
  }
  const contentId = Math.abs(item.id);
  const [category, region, status, count, location] = examples[contentId - 1] || [];
  const original = { 2: 'Gauthier', 3: 'Bourgogne', 4: 'Centre Ville', 5: 'Habous', 6: 'Anfa' }[item.id];
  const area = original || region;
  const town = original ? 'Casablanca' : location;
  return {
    ...item,
    title: t('t' + contentId),
    description: t('d' + contentId),
    category,
    area,
    status,
    city: town,
    point: town === 'Casablanca' ? areas[area] : cities[town],
    approximate: true,
    count: item.count + (count || 0),
  };
}

async function load() {
  try {
    if (location.search === '?local') throw Error();
    const response = await fetch('api/community');
    if (!response.ok) throw Error();
    ({ entries, profile } = await response.json());
  } catch {
    local = true;
    profile = read('balegh-profile', profile);
    const existing = read('balegh-reports', null);
    const topics = read('balegh-topics', []);
    const fallback = existing
      ? [
          ...existing.map((item) => ({ ...item, kind: 'report', city: item.city || 'Casablanca' })),
          ...topics.map((item) => ({ ...item, kind: 'topic', id: -item.id })),
        ]
      : [];
    entries = read('balegh-local', fallback);
    if (!existing || entries.some((item) => item.sample)) {
      const samples = [1, -2, -3, -4, -5, -6, 7, 8].map(
        (id) =>
          entries.find((item) => item.sample && item.id === id) || {
            id,
            kind: id < 7 ? 'report' : 'topic',
            sample: true,
            count: 0,
            replies: [],
          },
      );
      const originals = entries.filter(
        (item) => item.sample && item.id >= 2 && item.id <= 6 && (item.count || item.replies.length),
      );
      entries = [...entries.filter((item) => !item.sample), ...samples, ...originals];
    }
    if (existing) city = '';
  }
  const lang = read('balegh-language', 'en');
  $('lang').value = languages.includes(lang) ? lang : 'en';
  $('new').ariaLabel = t('new');
  translate();
  route();
}

async function save(data) {
  if (saving) return false;
  saving = true;
  try {
    if (local) {
      if (data.action === 'profile') {
        const nextProfile = { name: data.name, avatar: data.avatar };
        localStorage.setItem('balegh-profile', JSON.stringify(nextProfile));
        profile = nextProfile;
        return true;
      }
      const next = structuredClone(entries);
      const item = next.find((r) => r.id === data.id);
      if (data.action === 'create')
        next.unshift({ ...data, id: Date.now(), mine: true, status: 'open', count: 0, replies: [] });
      if (data.action === 'reply') item.replies.push(data.body);
      if (data.action === 'vote') {
        item.count += data.confirmed ? 1 : -1;
        item.confirmed = data.confirmed;
      }
      localStorage.setItem('balegh-local', JSON.stringify(next));
      entries = next;
    } else {
      const response = await fetch('api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (response.status === 401) {
        alert(t('cookies'));
        return false;
      }
      if (!response.ok) throw Error();
      ({ entries, profile } = await response.json());
    }
    return true;
  } catch {
    alert(t('error'));
    return false;
  } finally {
    saving = false;
  }
}

function translate() {
  const lang = $('lang').value;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
  for (const id of ['city', 'sort', 'search', 'stars']) $(id).ariaLabel = t(id === 'sort' ? 'latest' : id);
  $('cities').replaceChildren(
    ...Object.keys(cities).map((key) => new Option(displayCity(key), displayCity(key))),
  );
  $('fit').ariaLabel = t('fit');
  $('fit').title = t('fit');
  $('search').placeholder = t('search');
  $('category').replaceChildren(...Object.keys(categories).map((key) => new Option(t(key), key)));
  $('mode').textContent = t(local ? 'local' : 'shared');
  $('archive').hidden =
    !(read('balegh-reports', null) || read('balegh-local', null)) || (local && location.search !== '?local');
  $('archive').textContent = t(local ? 'shared' : 'local');
  $('archive').href = local ? './' : '?local';
  document.querySelector('[data-close]').ariaLabel = t('close');
  if (!streetMap) map.textContent = t('unavailable');
}
$('lang').onchange = () => {
  try {
    localStorage.setItem('balegh-language', JSON.stringify($('lang').value));
  } catch {}
  $('new').ariaLabel = t('new');
  translate();
  render();
};

function button(label, action, id, attributes = '') {
  return (
    '<button type="button" data-action="' +
    action +
    '" data-id="' +
    Number(id) +
    '" ' +
    attributes +
    '>' +
    label +
    '</button>'
  );
}
function photo(item) {
  return item.sample && Math.abs(item.id) <= 4
    ? '<img src="issue-' + (Math.abs(item.id) - 1) + '.webp" alt="">'
    : '<div class="placeholder">' + icon(categories[item.category][0]) + '</div>';
}
function card(item) {
  const { id, kind, status, category, replies } = item;
  const discussion = button(
    icon('message-circle') + replies.length,
    kind,
    id,
    'aria-label="' + t('comments') + ' ' + replies.length + '"',
  );
  const title = '<h3>' + button(safe(item.title), kind, id) + '</h3>';
  if (kind === 'topic')
    return '<article>' + title + '<p>' + safe(item.description) + '</p>' + discussion + '</article>';
  const vote = button(
    icon('thumbs-up') + item.count,
    'vote',
    id,
    'aria-pressed="' +
      !!item.confirmed +
      '" title="' +
      t(item.mine ? 'mine' : item.confirmed ? 'confirmed' : 'confirm') +
      '" ' +
      (item.mine ? 'disabled' : ''),
  );
  return (
    '<article class="card ' +
    (selected === id ? 'active' : '') +
    '" data-key="' +
    id +
    '">' +
    button(photo(item), kind, id, 'class="photo" aria-label="' + t('reports') + '"') +
    '<div class="info"><div class="row"><small class="' +
    categories[category][1] +
    '">' +
    icon(categories[category][0]) +
    t(category) +
    '</small>' +
    '<span class="tag ' +
    status +
    '">' +
    t(status) +
    '</span></div>' +
    title +
    '<div class="address">' +
    icon('map-pin') +
    place(item) +
    '</div>' +
    '<div class="actions">' +
    vote +
    discussion +
    button(
      icon('locate-fixed'),
      'locate',
      id,
      'title="' + t('locate') + '" aria-label="' + t('locate') + '"',
    ) +
    '</div></div></article>'
  );
}
function render() {
  const items = entries.map(translated);
  const reports = items.filter((item) => item.kind === 'report');
  const names = new Map();
  for (const name of [...Object.keys(cities), ...reports.map((r) => r.city)]) {
    if (!names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
  }
  city = names.get(city.toLowerCase()) || '';
  $('city').replaceChildren(
    new Option(t('country'), ''),
    ...Array.from(names.values(), (name) => new Option(displayCity(name), name)),
  );
  $('city').value = city;
  const terms = normalizeName($('search').value).split(/\s+/);
  const visible = reports.filter((r) => {
    if (city && r.city.toLowerCase() !== city.toLowerCase()) return false;
    if (filter !== 'all' && r.status !== filter) return false;
    const text = normalizeName(
      [r.title, r.city, ...(cityLabels[r.city] || []), r.area, t(r.category), r.description].join(' '),
    );
    return terms.every((term) => text.includes(term));
  });
  if ($('sort').value === 'confirmed') visible.sort((a, b) => b.count - a.count);
  $('filters').replaceChildren(
    ...['all', 'open', 'progress', 'resolved'].map((key) => {
      const tab = document.createElement('button');
      tab.textContent = t(key);
      tab.setAttribute('aria-pressed', filter === key);
      tab.onclick = () => {
        filter = key;
        render();
      };
      return tab;
    }),
  );
  $('report-list').innerHTML = visible.map(card).join('') || '<p>' + t('none') + '</p>';
  $('topics').innerHTML = items
    .filter((item) => item.kind === 'topic')
    .map(card)
    .join('');
  $('score').textContent = reports.reduce(
    (sum, r) => sum + Number(!!r.confirmed) + (r.mine && r.count >= 2 ? 5 : 0),
    0,
  );
  window.baleghUI?.update({
    profile,
    reports,
    score: Number($('score').textContent),
    t,
    openReport: showDetail,
    async onSave(values) {
      if (!(await save({ action: 'profile', ...values }))) return false;
      render();
      return true;
    },
  });
  drawPins(visible);
  window.lucide?.createIcons();
}

function dialog(title, body) {
  $('detail-content').innerHTML =
    '<div class="row"><h2>' +
    safe(title) +
    '</h2><button data-close aria-label="' +
    t('close') +
    '">×</button></div>' +
    body;
  if (!$('detail').open) $('detail').showModal();
  window.lucide?.createIcons();
}
$('stars').onclick = () => {
  const score = Number($('score').textContent);
  dialog(
    t('stars'),
    '<h3>★ ' +
      score +
      ' · ' +
      t(score >= 20 ? 'hero' : score >= 5 ? 'helper' : 'rookie') +
      '</h3>' +
      '<progress value="' +
      Math.min(score, 20) +
      '" max="20"></progress><p>' +
      t('helper') +
      ' 5 ★ · ' +
      t('hero') +
      ' 20 ★</p><p>' +
      t('rewards') +
      '</p>',
  );
};
function handoff(item) {
  const service = t(categories[item.category][1]);
  const draft = [
    service + ' — ' + item.city,
    item.title,
    item.description,
    item.area,
    item.point && !item.approximate
      ? 'https://www.openstreetmap.org/?mlat=' + item.point[0] + '&mlon=' + item.point[1]
      : '',
  ]
    .filter(Boolean)
    .join('\n');
  return (
    '<details><summary>' +
    t('handoff') +
    '</summary><p>' +
    service +
    ' · ' +
    safe(item.city) +
    '</p><small>' +
    t('guide') +
    '</small>' +
    '<textarea id="draft" rows="5" readonly>' +
    safe(draft) +
    '</textarea><div class="row"><button id="copy">' +
    t('copy') +
    '</button><a href="https://www.chikaya.ma/" target="_blank" rel="noopener noreferrer">' +
    t('portal') +
    ' ↗</a></div></details>'
  );
}
function showDetail(id) {
  const item = translated(entries.find((r) => r.id === id));
  const report = item.kind === 'report';
  const author = item.mine ? profile.name : item.author;
  const meta = report
    ? '<p>' +
      place(item) +
      ' · ' +
      t(item.status) +
      '</p><small>' +
      item.count +
      ' · ' +
      t(item.count >= 2 ? 'approved' : 'pending') +
      '</small>'
    : '';
  const vote =
    report && !item.mine
      ? button(
          icon('thumbs-up') + t(item.confirmed ? 'confirmed' : 'confirm'),
          'vote',
          id,
          'aria-pressed="' + !!item.confirmed + '"',
        )
      : '';
  dialog(
    item.title,
    (author ? '<small>' + safe(author) + '</small>' : '') +
      (item.sample ? '<small>' + t('sample') + '</small>' : '') +
      meta +
      ' ' +
      vote +
      '<p>' +
      safe(item.description) +
      '</p>' +
      (report ? handoff(item) : '') +
      '<h3>' +
      t('comments') +
      ' (' +
      item.replies.length +
      ')</h3>' +
      item.replies.map((reply) => '<p class="reply">' + safe(reply) + '</p>').join('') +
      '<form id="reply"><textarea rows="2" required maxlength="500" aria-label="' +
      t('comments') +
      '"></textarea><button class="primary">' +
      t('reply') +
      '</button></form>',
  );
  if (report)
    $('copy').onclick = async () => {
      $('draft').select();
      try {
        await navigator.clipboard.writeText($('draft').value);
        $('copy').textContent = t('copied');
      } catch {
        $('draft').focus();
        $('draft').select();
      }
    };
  $('reply').onsubmit = async (event) => {
    event.preventDefault();
    const body = event.target.elements[0].value.trim();
    if (body && (await save({ action: 'reply', id, body }))) {
      render();
      showDetail(id);
    }
  };
}
function openEditor(kind) {
  editing = kind;
  form.reset();
  const report = kind === 'report';
  $('editor-title').textContent = t(report ? 'new' : 'discuss');
  $('report-fields').hidden = !report;
  cityField.required = report;
  cityField.value = displayCity(city);
  cityField.setCustomValidity('');
  $('editor').showModal();
  if (report) startPicker();
}
$('new').onclick = () => openEditor('report');
$('topic').onclick = () => openEditor('topic');
form.onsubmit = async (event) => {
  event.preventDefault();
  const data = {
    action: 'create',
    kind: editing,
    title: form.elements.title.value.trim(),
    description: form.elements.description.value.trim(),
  };
  if (!data.title || !data.description) return alert(t('required'));
  const report = editing === 'report';
  if (report) {
    const name = cityField.value.trim();
    const point = picked || cityCenter();
    if (!name || !point) {
      cityField.setCustomValidity(t('missing'));
      cityField.reportValidity();
      return;
    }
    Object.assign(data, {
      city: findCity(name) || name,
      category: $('category').value,
      area: form.elements.area.value.trim(),
      point,
      approximate: !picked,
    });
  }
  if (!(await save(data))) return;
  if (report) {
    city = data.city;
    filter = 'all';
    $('search').value = '';
    $('sort').value = 'latest';
    selected = entries[0].id;
  }
  $('editor').close();
  location.hash = report ? 'reports' : 'forum';
  route();
  $(report ? 'workspace' : 'forum-panel').scrollIntoView({ block: 'start' });
};
document.addEventListener('click', async (event) => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.hasAttribute('data-close')) target.closest('dialog').close();
  const { action, id } = target.dataset;
  if (!action) return;
  const item = entries.find((r) => r.id === Number(id));
  if (action === 'report' || action === 'topic') showDetail(item.id);
  if (action === 'vote' && (await save({ action, id: item.id, confirmed: !item.confirmed }))) {
    render();
    // Withdrawing the last interaction can retire a legacy example.
    if (!entries.some((entry) => entry.id === item.id)) return $('detail').close();
    if ($('detail').open) return showDetail(item.id);
    document.querySelector('[data-action=vote][data-id="' + item.id + '"]')?.focus({ preventScroll: true });
  }
  if (action === 'locate') {
    selectReport(translated(item));
    map.scrollIntoView({ block: 'nearest' });
  }
});
function route() {
  const view = ['#map', '#forum'].includes(location.hash) ? location.hash : '#reports';
  $('workspace').hidden = view === '#forum';
  $('forum-panel').hidden = view !== '#forum';
  document.body.classList.toggle('map-mode', view === '#map');
  document.querySelector('.hero').hidden = view !== '#reports';
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('current', a.hash === view));
  streetMap?.invalidateSize();
  render();
}
window.addEventListener('hashchange', route);
$('search').oninput = render;
$('sort').onchange = render;
$('city').onchange = () => {
  chooseCity($('city').value);
};
function cityCenter() {
  return cities[findCity(cityField.value)];
}
cityField.oninput = () => {
  cityField.setCustomValidity('');
  startPicker();
};

// Custom Web Mercator artwork covers the national view. Switch to street
// tiles at city scale or when the viewport extends past the artwork.
const atlasBounds = [
  [2, -42],
  [54, 24],
];
function installAtlas() {
  const overview = L.imageOverlay('atlas.webp', atlasBounds, {
    attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
  });
  const detail = streets(streetMap);
  const labels = L.layerGroup();
  const west = new Set(['Casablanca', 'Agadir', 'Laâyoune', 'Dakhla', 'Essaouira', 'Safi', 'Tangier']);
  function refresh() {
    if (!map.clientWidth) return;
    const national = streetMap.getZoom() < 7 && L.latLngBounds(atlasBounds).contains(streetMap.getBounds());
    if (!national) {
      labels.clearLayers();
      overview.remove();
      detail.addTo(streetMap);
      return;
    }
    detail.remove();
    overview.addTo(streetMap);
    labels.clearLayers().addTo(streetMap);
    const occupied = [];
    for (const marker of new Set(markers.values())) {
      const { x, y } = streetMap.latLngToContainerPoint(marker.getLatLng());
      occupied.push([x - 19, y - 35, x + 19, y + 5]);
    }
    const priority = [
      'Casablanca',
      'Tangier',
      'Oujda',
      'Marrakech',
      'Laâyoune',
      'Dakhla',
      'Rabat',
      'Agadir',
      'Fès',
      'Errachidia',
      'Guelmim',
    ];
    const towns = streetMap.getZoom() < 5.4 ? priority : [...new Set([...priority, ...Object.keys(cities)])];
    for (const name of towns) {
      const point = cities[name];
      const { x, y } = streetMap.latLngToContainerPoint(point);
      const label = displayCity(name);
      const width = label.length * 7.5 + 9;
      const candidates = [
        [x - width - 23, y - 28],
        [x + 23, y - 28],
        [x - width / 2, y + 7],
        [x - width - 6, y - 9],
        [x + 6, y - 9],
      ];
      if (!west.has(name)) [candidates[0], candidates[1]] = [candidates[1], candidates[0]];
      if (!occupied.some(([l, top, r, bottom]) => l < x && x < r && top < y && y < bottom)) {
        candidates.unshift([x - width / 2, y - 10]);
      }
      const position = candidates.find(([start, top]) => {
        const end = start + width;
        if (start < 3 || end > map.clientWidth - 3 || top < 4 || top > map.clientHeight - 38) return false;
        if (top < 60 && (document.documentElement.dir === 'rtl' ? end > map.clientWidth - 64 : start < 64))
          return false;
        return !occupied.some(([l, t, r, b]) => start < r && end > l && top + 21 > t && top < b);
      });
      if (!position) continue;
      const [start, top] = position;
      occupied.push([start, top, start + width, top + 21]);
      const marker = L.marker(point, {
        icon: L.divIcon({
          className: 'atlas-label',
          html: label,
          iconSize: [width, 20],
          iconAnchor: [x - start, y - top],
        }),
        zIndexOffset: -1000,
        title: label,
      }).addTo(labels);
      marker.on('click', () => chooseCity(name));
    }
  }
  streetMap.on('moveend', refresh);
  return refresh;
}
function chooseCity(name) {
  selected = null;
  city = name;
  render();
  if (!name) showCountry();
  else fitPins();
}
function showCountry() {
  if (!streetMap || !map.clientWidth) return;
  streetMap.closePopup();
  streetMap.fitBounds(countryBounds, {
    paddingTopLeft: [16, 48],
    paddingBottomRight: [16, 22],
    animate: false,
  });
}

function streets() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
}
function startPicker() {
  picked = null;
  if (!streetMap) {
    $('picker').textContent = t('unavailable');
    return;
  }
  if (!picker) {
    picker = L.map('picker', { scrollWheelZoom: false });
    streets().addTo(picker);
    picker.on('click', (event) => {
      cityField.setCustomValidity('');
      picked = [event.latlng.lat, event.latlng.lng];
      if (pointer) pointer.remove();
      pointer = L.circleMarker(picked, { radius: 8, color: '#005349', fillOpacity: 1 }).addTo(picker);
    });
  }
  if (pointer) pointer.remove();
  const center = cityCenter();
  picker.invalidateSize();
  if (center) picker.setView(center, 13);
  else picker.fitBounds(countryBounds);
}
function fitPins() {
  if (!streetMap || !map.clientWidth) return;
  if (!city && !$('search').value.trim() && filter === 'all') return showCountry();
  if (!markers.size) return;
  const points = Array.from(markers.values(), (marker) => marker.getLatLng());
  streetMap.fitBounds(points, { padding: [36, 36], maxZoom: 15, animate: false });
}
function selectReport(item) {
  if (!streetMap) return;
  selected = item.id;
  const marker = markers.get(selected);
  streetMap.setView(marker.getLatLng(), Math.max(streetMap.getZoom(), 15), { animate: false });
  marker.openPopup();
  for (const row of $('report-list').children) {
    const active = Number(row.querySelector('button')?.dataset.id) === selected;
    row.classList.toggle('active', active);
    if (active) (window.baleghUI?.reportViewport || $('report-list')).scrollTop = row.offsetTop;
  }
}
let refreshAtlas;
function drawPins(visible) {
  if (!streetMap) return;
  const changed = visible.length !== markers.size || visible.some((item) => !markers.has(item.id));
  for (const marker of markers.values()) marker.remove();
  markers.clear();
  const groups = new Map();
  for (const item of visible) {
    const point = item.point || item.center || areas[item.area];
    const key = point.join(',');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  for (const group of groups.values()) {
    const first = group[0];
    const icon = L.divIcon({
      className: 'place ' + categories[first.category][1],
      html:
        '<span>' +
        (group.length > 1 ? group.length : '<i data-lucide="' + categories[first.category][0] + '"></i>') +
        '</span>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -32],
    });
    const marker = L.marker(first.point || first.center || areas[first.area], {
      icon,
      title: first.title,
    }).addTo(streetMap);
    marker.bindPopup(
      group
        .map(
          (item) =>
            '<small>' +
            place(item) +
            (item.point && !item.approximate ? '' : ' · ' + t('approx')) +
            '</small>' +
            button(safe(item.title), 'report', item.id, 'class="title"'),
        )
        .join('<hr>'),
      { maxHeight: Math.max(80, Math.min(260, map.clientHeight - 110)) },
    );
    // Leaflet prevents popup clicks from bubbling to document.
    marker.on('popupopen', (event) => {
      event.popup.getElement().onclick = (click) => {
        const target = click.target.closest('[data-action=report]');
        if (target) {
          click.stopPropagation();
          showDetail(Number(target.dataset.id));
        }
      };
    });
    marker.on('click', () => selectReport(first));
    for (const item of group) markers.set(item.id, marker);
  }
  if (!visible.length) {
    const town = entries.find((r) => r.city?.toLowerCase() === city.toLowerCase() && r.point);
    const center = cities[city] || town?.point;
    if (center) streetMap.setView(center, 13, { animate: false });
    else showCountry();
  } else if (changed) fitPins();
  if (selected && markers.has(selected)) selectReport({ id: selected });
  else selected = null;
  refreshAtlas();
}
if (streetMap) {
  L.control.zoom({ position: 'bottomright' }).addTo(streetMap);
  refreshAtlas = installAtlas();
  $('fit').onclick = () => {
    filter = 'all';
    $('search').value = '';
    chooseCity('');
  };
  new ResizeObserver(() => {
    if (map.clientWidth) {
      streetMap.invalidateSize();
      fitPins();
    }
  }).observe(map);
} else {
  map.textContent = 'Connect to the internet and reload to see the street map.';
  $('fit').disabled = true;
}

load();
