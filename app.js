const apartments = [
  [1, 'شقة مطلّة على المارينا', 'دبي', 'دبي مارينا', 2, 105, 9800, '1600210492486-724fe5c67fb0', 'غرفة معيشة واسعة مع نوافذ كبيرة وشرفة، وغرفتا نوم ومطبخ مفتوح.'],
  [2, 'شقة هادئة في حي الياسمين', 'الرياض', 'الياسمين', 2, 112, 5100, '1600607687939-ce8a6c25118c', 'مساحة معيشة مشرقة ومطبخ مستقل وغرفتا نوم في حي الياسمين.'],
  [3, 'شقة مفروشة في الخليج التجاري', 'دبي', 'الخليج التجاري', 1, 72, 6400, '1600566753086-00f18fb6b3ea', 'شقة بغرفة نوم واحدة ومطبخ مفتوح، مع مساحة مخصصة للعمل.'],
  [4, 'شقة عائلية في حي النرجس', 'الرياض', 'النرجس', 3, 156, 6900, '1616486338812-3dadae4b4ace', 'ثلاث غرف نوم وصالة رحبة ومطبخ مستقل.'],
  [5, 'شقة بشرفة في قرية جميرا', 'دبي', 'قرية جميرا الدائرية', 2, 97, 7800, '1618221195710-dd6b41faaea6', 'شقة بغرفتي نوم وشرفة متصلة بصالة المعيشة.'],
  [6, 'شقة بغرفة نوم في حي الملقا', 'الرياض', 'الملقا', 1, 66, 3900, '1600210492486-724fe5c67fb0', 'غرفة نوم مستقلة ومساحة معيشة تجمع بين الجلوس وتناول الطعام.']
].map(([id, title, city, area, rooms, size, rent, photo, description]) => ({id, title, city, area, rooms, size, rent, photo, description}));

const byId = id => document.getElementById(id);
const city = byId('city');
const rooms = byId('rooms');
const sort = byId('sort'); const budget = byId('budget');
const cards = byId('cards');
const details = byId('details');
const toggle = byId('favorites');
const number = value => new Intl.NumberFormat(language).format(value);
const price = item => [number(item.rent), currency(item.city), t('month')].join(' ');
const image = (item, width) => 'https://images.unsplash.com/photo-' + item.photo + '?auto=format&fit=crop&w=' + width + '&q=80';
let saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem('dar-favorites') ?? '[]');
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => apartments.some(item => item.id === id)));
} catch {}
let favoritesOnly = false;

function render() {
  sort.disabled = budget.disabled = !city.value; budget.placeholder = city.value ? currency(city.value) : t('cityFirst');
  byId('currencyNote').hidden = Boolean(city.value);
  const visible = apartments.filter(item => (!city.value || item.city === city.value) &&
    (!rooms.value || item.rooms === Number(rooms.value)) && (!city.value || !budget.value || item.rent <= budget.value) && (!favoritesOnly || saved.has(item.id)));
  if (city.value && sort.value) {
    visible.sort((a, b) => sort.value === 'asc' ? a.rent - b.rent : b.rent - a.rent);
  }
  byId('title').textContent = t(favoritesOnly ? 'favorites' : 'available');
  byId('results').textContent = t('results') + ' ' + number(visible.length);
  byId('count').textContent = number(saved.size);
  toggle.setAttribute('aria-pressed', favoritesOnly);
  cards.innerHTML = visible.map(source => {
    const item = localize(source);
    const favorite = saved.has(item.id);
    return `<article class="card"><img src="${image(item, 640)}" alt="${t('photo')}" loading="lazy">
      <button type="button" class="heart" data-save="${item.id}" aria-pressed="${favorite}" aria-label="${t(favorite ? 'remove' : 'save')} ${item.title}">${favorite ? '♥' : '♡'}</button>
      <div class="card-body"><p class="meta">${item.city} · ${item.area}</p><h3>${item.title}</h3>
      <p class="meta">${t('bedrooms')} ${number(item.rooms)} · ${number(item.size)} ${t('area')}</p>
      <p class="price">${price(source)}</p><button type="button" class="detail-button" data-open="${item.id}">${t('details')}</button></div></article>`;
  }).join('') || `<p class="empty">${t('empty')}</p>`;
}

city.addEventListener('change', () => { budget.value = ''; });
budget.addEventListener('input', render);
byId('filters').addEventListener('change', render);
byId('filters').addEventListener('reset', () => queueMicrotask(render));
toggle.addEventListener('click', () => { favoritesOnly = !favoritesOnly; render(); });
cards.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const source = apartments.find(apartment => apartment.id === Number(button.dataset.save ?? button.dataset.open));
  if (!source) return;
  const item = localize(source);
  if (button.dataset.save) {
    if (!saved.delete(item.id)) saved.add(item.id);
    try { localStorage.setItem('dar-favorites', JSON.stringify([...saved])); } catch {}
    render();
    (cards.querySelector('[data-save="' + item.id + '"]') ?? toggle).focus();
    return;
  }
  byId('detailContent').innerHTML = `<img src="${image(item, 850)}" alt="${t('photo')}">
    <div class="detail-body"><p class="meta">${item.city} · ${item.area}</p><h2 id="detailTitle">${item.title}</h2>
    <p>${item.description}</p><p>${t('bedrooms')} ${number(item.rooms)} · ${number(item.size)} ${t('area')}</p>
    <p class="price">${price(source)}</p></div>`;
  details.showModal();
});

const englishApartments = [
  ['Marina-view apartment', 'Dubai Marina', 'A spacious living room with large windows and a balcony, two bedrooms and an open kitchen.'],
  ['Quiet apartment in Al Yasmin', 'Al Yasmin', 'A bright living area, a separate kitchen and two bedrooms in Al Yasmin.'],
  ['Furnished apartment in Business Bay', 'Business Bay', 'A one-bedroom apartment with an open kitchen and a dedicated workspace.'],
  ['Family apartment in Al Narjis', 'Al Narjis', 'Three bedrooms, a spacious living room and a separate kitchen.'],
  ['Balcony apartment in Jumeirah Village', 'Jumeirah Village Circle', 'Two bedrooms and a balcony off the living room.'],
  ['One-bedroom apartment in Al Malqa', 'Al Malqa', 'A separate bedroom and an open living and dining area.']
];
let language = 'ar';
try { if (localStorage.getItem('dar-language') === 'en') language = 'en'; } catch {}
const translations = {
  available: ['الشقق المتاحة', 'Available apartments'],
  favorites: ['الشقق المفضّلة', 'Saved apartments'],
  results: ['عدد النتائج:', 'Results:'],
  bedrooms: ['غرف النوم:', 'Bedrooms:'],
  details: ['عرض التفاصيل', 'View details'],
  photo: ['صورة توضيحية لداخل الشقة', 'Illustrative apartment interior'],
  empty: ['لا توجد شقق مطابقة. غيّر خيارات البحث لعرض نتائج أخرى.', 'No apartments match your filters. Try changing your search.'],
  save: ['حفظ', 'Save'],
  remove: ['إزالة من المفضّلة', 'Remove from saved'],
  close: ['إغلاق', 'Close'],
  month: ['/ شهر', '/ month'],
  area: ['م²', 'm²'],
  cityFirst: ['اختر مدينة أولاً', 'Choose a city first'],
  title: ['دار | شقق للإيجار', 'Dar | Apartments for Rent']
};
const t = key => translations[key][language === 'en' ? 1 : 0];
const currency = city => city === 'دبي' ? (language === 'en' ? 'AED' : 'د.إ') : (language === 'en' ? 'SAR' : 'ر.س');
const localize = item => {
  if (language === 'ar') return item;
  const [title, area, description] = englishApartments[item.id - 1];
  return {...item, title, area, description, city: item.city === 'دبي' ? 'Dubai' : 'Riyadh'};
};
const staticLabels = Array.from(document.querySelectorAll('[data-en]'), element => [element, element.textContent]);
const languageButtons = document.querySelectorAll('[data-language]');
function applyLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.title = t('title');
  document.querySelector('.close').setAttribute('aria-label', t('close'));
  staticLabels.forEach(([element, arabic]) => {
    element.textContent = language === 'en' ? element.dataset.en : arabic;
  });
  languageButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.language === language));
  render();
}
languageButtons.forEach(button => button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('dar-language', language); } catch {}
  applyLanguage();
}));

applyLanguage();
