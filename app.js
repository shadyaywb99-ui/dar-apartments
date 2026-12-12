const apartments = [
  [1, 'شقة مطلّة على المارينا', 'دبي', 'دبي مارينا', 2, 105, 9800, 'marina', 'غرفة معيشة واسعة مع نوافذ كبيرة وشرفة، وغرفتا نوم ومطبخ مفتوح.'],
  [2, 'شقة هادئة في حي الياسمين', 'الرياض', 'الياسمين', 2, 112, 5100, 'yasmin', 'مساحة معيشة مشرقة ومطبخ مستقل وغرفتا نوم في حي الياسمين.'],
  [3, 'شقة مفروشة في الخليج التجاري', 'دبي', 'الخليج التجاري', 1, 72, 6400, 'business-bay', 'شقة بغرفة نوم واحدة ومطبخ مفتوح، مع مساحة مخصصة للعمل.'],
  [4, 'شقة عائلية في حي النرجس', 'الرياض', 'النرجس', 3, 156, 6900, 'narjis', 'ثلاث غرف نوم وصالة رحبة ومطبخ مستقل.'],
  [5, 'شقة بشرفة في قرية جميرا', 'دبي', 'قرية جميرا الدائرية', 2, 97, 7800, 'jvc', 'شقة بغرفتي نوم وشرفة متصلة بصالة المعيشة.'],
  [6, 'شقة بغرفة نوم في حي الملقا', 'الرياض', 'الملقا', 1, 66, 3900, 'malqa', 'غرفة نوم مستقلة ومساحة معيشة تجمع بين الجلوس وتناول الطعام.']
].map(([id, title, city, area, rooms, size, rent, photo, description]) => ({id, title, city, area, rooms, size, rent, photo, description}));

const byId = id => document.getElementById(id);
const city = byId('city');
const neighborhood = byId('neighborhood');
const rooms = byId('rooms');
const sort = byId('sort');
const budget = byId('budget');
const filters = byId('filters');
const cards = byId('cards');
const details = byId('details');
const toggle = byId('favorites');
const number = value => new Intl.NumberFormat(language).format(value);
const price = item => `<p class="price">${number(item.rent)} ${currency(item.city)} <span>${t('month')}</span></p>`;
const facts = item => `<ul class="facts"><li>${t('bedrooms')} ${number(item.rooms)}</li><li>${number(item.size)} ${t('area')}</li></ul>`;
const image = item => `images/${item.photo}.webp`;
const pageUrl = new URL(location.href);
let activeApartment = null;
let saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem('dar-favorites') ?? '[]');
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => apartments.some(item => item.id === id)));
} catch {}
let favoritesOnly = false;

function updateNeighborhoods(selected = neighborhood.value) {
  const areas = new Map();
  for (const item of apartments) {
    if (item.city === city.value) areas.set(item.area, localize(item).area);
  }
  neighborhood.replaceChildren(
    new Option(t(city.value ? 'allNeighborhoods' : 'cityFirst'), ''),
    ...Array.from(areas, ([value, label]) => new Option(label, value))
  );
  neighborhood.disabled = !city.value;
  neighborhood.value = areas.has(selected) ? selected : '';
}

function render() {
  sort.disabled = budget.disabled = !city.value;
  budget.placeholder = city.value ? currency(city.value) : t('cityFirst');
  byId('currencyNote').hidden = Boolean(city.value);
  const visible = apartments.filter(item => (!city.value || item.city === city.value) &&
    (!neighborhood.value || item.area === neighborhood.value) &&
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
    return `<article class="card"><img src="${image(item)}" alt="${t('photo')}" loading="lazy">
      <button type="button" class="heart" data-save="${item.id}" aria-pressed="${favorite}" aria-label="${t(favorite ? 'remove' : 'save')} ${item.title}">${favorite ? '♥' : '♡'}</button>
      <div class="card-body"><p class="location">${item.city} · ${item.area}</p><h3>${item.title}</h3>
      ${facts(item)}<div class="card-bottom">${price(source)}<button type="button" class="detail-button" data-open="${item.id}">${t('details')}</button></div></div></article>`;
  }).join('');
  if (!visible.length) {
    const noSavedApartments = favoritesOnly && !saved.size;
    cards.innerHTML = `<div class="empty"><p>${t(noSavedApartments ? 'emptySaved' : 'empty')}</p>
      <button type="button" class="secondary-button" data-empty="${noSavedApartments ? 'browse' : 'reset'}">${t(noSavedApartments ? 'browse' : 'reset')}</button></div>`;
  }
}

function setSavedView(showSaved) {
  favoritesOnly = showSaved;
  render();
  byId('title').focus({preventScroll: true});
  byId('title').scrollIntoView({block: 'start'});
}

function toggleSaved(id) {
  if (!saved.delete(id)) saved.add(id);
  try { localStorage.setItem('dar-favorites', JSON.stringify([...saved])); } catch {}
  render();
}

function updateDetailSave() {
  const button = byId('detailSave');
  const favorite = saved.has(activeApartment.id);
  button.textContent = t(favorite ? 'remove' : 'save');
  button.setAttribute('aria-pressed', favorite);
}

function renderDetails() {
  const item = localize(activeApartment);
  byId('detailContent').innerHTML = `<div class="detail-layout">
    <img class="detail-photo" src="${image(item)}" alt="${t('photo')}">
    <div class="detail-body"><p class="location">${item.city} · ${item.area}</p><h2 id="detailTitle">${item.title}</h2>
    <p>${item.description}</p>${facts(item)}${price(activeApartment)}
    <div class="detail-actions"><button id="detailSave" type="button" class="detail-button"></button>
    <button id="copyListing" type="button" class="secondary-button">${t('copyLink')}</button></div>
    <label class="share-link" id="shareFallback" hidden>${t('copyManually')}<input id="listingLink" type="url" readonly></label>
    <p class="share-status" id="shareStatus" role="status"></p></div></div>`;
  updateDetailSave();
}

function openDetails(apartment) {
  activeApartment = apartment;
  renderDetails();
  details.showModal();
}

async function copyListingLink() {
  const apartment = activeApartment;
  const url = pageUrl.protocol === 'file:'
    ? new URL('https://shadyaywb99-ui.github.io/dar-apartments/')
    : new URL(pageUrl);
  url.hash = '';
  url.searchParams.set('apartment', apartment.id);
  url.searchParams.set('lang', language);
  try {
    await navigator.clipboard.writeText(url.href);
    if (activeApartment === apartment) byId('shareStatus').textContent = t('copied');
  } catch {
    if (activeApartment !== apartment) return;
    byId('shareFallback').hidden = false;
    const input = byId('listingLink');
    input.value = url.href;
    input.focus();
    input.select();
  }
}

city.addEventListener('change', () => {
  budget.value = '';
  updateNeighborhoods('');
});
budget.addEventListener('input', render);
filters.addEventListener('change', render);
filters.addEventListener('reset', () => queueMicrotask(() => {
  updateNeighborhoods('');
  render();
}));
toggle.addEventListener('click', () => setSavedView(!favoritesOnly));
cards.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.empty === 'browse') return setSavedView(false);
  if (button.dataset.empty === 'reset') {
    filters.reset();
    city.focus();
    return;
  }
  const source = apartments.find(apartment => apartment.id === Number(button.dataset.save ?? button.dataset.open));
  if (!source) return;
  if (button.dataset.save) {
    toggleSaved(source.id);
    (cards.querySelector(`[data-save="${source.id}"]`) ?? byId('title')).focus();
    return;
  }
  openDetails(source);
});
details.addEventListener('click', event => {
  if (event.target.closest('#detailSave')) {
    toggleSaved(activeApartment.id);
    updateDetailSave();
  }
  if (event.target.closest('#copyListing')) copyListingLink();
});
details.addEventListener('close', () => { activeApartment = null; });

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
const linkedLanguage = pageUrl.searchParams.get('lang');
if (linkedLanguage === 'ar' || linkedLanguage === 'en') language = linkedLanguage;
const translations = {
  available: ['الشقق المتاحة', 'Available apartments'],
  favorites: ['الشقق المفضّلة', 'Saved apartments'],
  results: ['عدد النتائج:', 'Results:'],
  bedrooms: ['غرف النوم:', 'Bedrooms:'],
  details: ['عرض التفاصيل', 'View details'],
  photo: ['صورة توضيحية لداخل الشقة', 'Illustrative apartment interior'],
  empty: ['لا توجد شقق مطابقة. غيّر خيارات البحث لعرض نتائج أخرى.', 'No apartments match your filters. Try changing your search.'],
  emptySaved: ['لم تحفظ أي شقة بعد.', 'You haven’t saved an apartment yet.'],
  browse: ['تصفّح الشقق', 'Browse apartments'],
  reset: ['إعادة ضبط الفلاتر', 'Reset filters'],
  save: ['حفظ', 'Save'],
  remove: ['إزالة من المفضّلة', 'Remove from saved'],
  close: ['إغلاق', 'Close'],
  month: ['/ شهر', '/ month'],
  area: ['م²', 'm²'],
  cityFirst: ['اختر مدينة أولاً', 'Choose a city first'],
  allNeighborhoods: ['كل الأحياء', 'All neighborhoods'],
  copyLink: ['نسخ رابط الشقة', 'Copy apartment link'],
  copied: ['تم نسخ الرابط.', 'Link copied.'],
  copyManually: ['انسخ الرابط من هنا', 'Copy this link'],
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
  updateNeighborhoods();
  render();
}
languageButtons.forEach(button => button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('dar-language', language); } catch {}
  applyLanguage();
}));

applyLanguage();
const linkedApartment = apartments.find(item => item.id === Number(pageUrl.searchParams.get('apartment')));
if (linkedApartment) openDetails(linkedApartment);
