import {useEffect, useState} from 'react';
import {dateKey, offsetDate} from './domain';
import type {Workspace} from './domain';
import {initialLanguage, locale} from './locale';
import type {Language, UI} from './locale';
import {buildOffer, decodeOffer, maximumOfferUnits, offerLocation} from './proposals';
import type {Offer, OfferUnit} from './proposals';
import {Brand, Empty, Field, Icon, Panel, StatusPill} from './ui';

const unitName = (property: OfferUnit, ui: UI) => ui.t(property.name, property.nameAr || property.name);
const unitArea = (property: OfferUnit, ui: UI) => ui.t(property.area, property.areaAr || property.area);

export function ProposalBuilder({workspace, ui, preselected}: {workspace: Workspace; ui: UI; preselected: string[]}) {
  const {t} = ui;
  const available = workspace.properties.filter(unit => unit.status === 'available');
  const [selected, setSelected] = useState(() => preselected.filter(id => available.some(unit => unit.id === id)).slice(0, maximumOfferUnits));
  const [title, setTitle] = useState(t('Selected homes for rent', 'خيارات مختارة للإيجار'));
  const [expires, setExpires] = useState(() => offsetDate(7));
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const chosen = available.filter(unit => selected.includes(unit.id));

  function toggle(id: string) {
    setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id].slice(0, maximumOfferUnits));
    setResult('');
    setCopied(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
    } catch {
      const field = document.getElementById('proposal-url') as HTMLInputElement | null;
      field?.focus();
      field?.select();
    }
  }

  return <div className="proposal-builder">
    <div className="feature-banner">
      <span className="insight-mark"><Icon name="proposals" /></span>
      <div><h2>{t('A client-ready property shortlist', 'عرض عقارات جاهز للعميل')}</h2>
        <p>{t('Clients can compare selected properties side by side and print the offer on any device.', 'العميل بيقدر يقارن العقارات المختارة جنب بعض ويطبع العرض من أي جهاز.')}</p></div>
    </div>
    <div className="proposal-grid">
      <Panel title={t('Choose available properties', 'اختر العقارات المتاحة')}
        action={<StatusPill tone="available">{ui.number(chosen.length)} / {ui.number(maximumOfferUnits)}</StatusPill>}>
        {!available.length ? <Empty message={t('No available properties to share.', 'لا توجد عقارات متاحة للمشاركة.')} /> :
          <div className="proposal-options">
            {available.map(unit => {
              const checked = selected.includes(unit.id);
              return <label className="proposal-option" key={unit.id} data-selected={checked}>
                <input type="checkbox" checked={checked} disabled={!checked && chosen.length >= maximumOfferUnits}
                  aria-label={ui.name(unit)} onChange={() => toggle(unit.id)} />
                <img className="property-image" src={'../images/' + unit.photo + '.webp'} alt="" loading="lazy" />
                <span><strong>{ui.name(unit)}</strong><small>{ui.area(unit)} · {ui.city(unit.city)}</small></span>
                <b>{ui.money(unit.rent, unit.city)}</b>
              </label>;
            })}
          </div>}
      </Panel>
      <Panel title={t('Prepare the client link', 'جهّز رابط العميل')}>
        <form className="proposal-form" onSubmit={event => {
          event.preventDefault();
          if (!chosen.length || !title.trim()) return;
          setCopied(false);
          setResult(offerLocation(buildOffer(title, ui.language, expires, chosen)));
        }}>
          <Field label={t('Title shown to the client', 'العنوان الظاهر للعميل')}><input value={title} maxLength={80} required
            onChange={event => {setTitle(event.currentTarget.value); setResult(''); setCopied(false);}} /></Field>
          <Field label={t('Valid through', 'صالح لغاية')}><input type="date" min={dateKey()} value={expires} required
            onChange={event => {setExpires(event.currentTarget.value); setResult(''); setCopied(false);}} /></Field>
          <button className="button primary" type="submit" disabled={!chosen.length || !title.trim()}>{t('Create client link', 'أنشئ رابط العميل')}</button>
        </form>
        {result && <div className="proposal-share">
          <Field label={t('Shareable link', 'رابط قابل للمشاركة')}><input id="proposal-url" value={result} readOnly dir="ltr"
            onFocus={event => event.currentTarget.select()} /></Field>
          <div className="row-actions">
            <button className="button primary" type="button" onClick={() => void copy()}>{t('Copy link', 'نسخ الرابط')}</button>
            <a className="button" href={result} target="_blank" rel="noopener">{t('Preview client room', 'معاينة عرض العميل')}</a>
          </div>
          <p className="panel-note" role="status">{copied ? t('Link copied.', 'تم نسخ الرابط.') : t('The link opens without a workspace login.', 'الرابط بيفتح بدون دخول للوحة الإدارة.')}</p>
        </div>}
        <p className="panel-note">{t('Anyone with the link can see the property names, specs and quoted rents. Client contacts and internal notes are excluded.', 'أي حدا معه الرابط بيقدر يشوف أسماء العقارات ومواصفاتها والأسعار المعروضة. بيانات تواصل العملاء والملاحظات الداخلية تبقى ضمن اللوحة.')}</p>
      </Panel>
    </div>
  </div>;
}

function Comparison({offer, ui}: {offer: Offer; ui: UI}) {
  const {t} = ui;
  const rows = [
    {label: t('City', 'المدينة'), value: (unit: OfferUnit) => ui.city(unit.city)},
    {label: t('Neighborhood', 'الحي'), value: (unit: OfferUnit) => unitArea(unit, ui)},
    {label: t('Property type', 'نوع العقار'), value: (unit: OfferUnit) => ui.propertyType(unit.type)},
    {label: t('Bedrooms', 'غرف النوم'), value: (unit: OfferUnit) => ui.number(unit.rooms)},
    {label: t('Area', 'المساحة'), value: (unit: OfferUnit) => ui.number(unit.size) + ' ' + t('m²', 'م²')},
    {label: t('Monthly rent', 'الإيجار الشهري'), value: (unit: OfferUnit) => ui.money(unit.rent, unit.city)},
  ];
  return <Panel title={t('Side-by-side comparison', 'مقارنة جنباً إلى جنب')}>
    <div className="table-wrap client-comparison"><table>
      <caption className="sr-only">{t('Compare the shortlisted properties', 'مقارنة العقارات المختارة')}</caption>
      <thead><tr><th scope="col">{t('Feature', 'المواصفة')}</th>
        {offer.properties.map((unit, index) => <th key={index} scope="col">{unitName(unit, ui)}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>
        {offer.properties.map((unit, index) => <td key={index}>{row.value(unit)}</td>)}</tr>)}</tbody>
    </table></div>
  </Panel>;
}

export function ClientRoom({token}: {token: string}) {
  const offer = decodeOffer(token);
  const [language, setLanguage] = useState<Language>(() => offer?.language ?? initialLanguage());
  const ui = locale(language);
  const {t} = ui;
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = t('Dar | Client proposal', 'دار | عرض العقارات');
  }, [language, t]);
  const expired = !!offer && dateKey() > offer.expires;
  return <div className="client-room">
    <header className="client-header">
      <a href="../" className="client-brand"><Brand name={t('Dar', 'دار')} /></a>
      <div className="row-actions">
        <div className="segment" role="group" aria-label={t('Language', 'اللغة')}>
          <button type="button" lang="ar" aria-pressed={language === 'ar'} onClick={() => setLanguage('ar')}>عربي</button>
          <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
        </div>
        {offer && <button className="button" type="button" onClick={() => window.print()}>{t('Print / PDF', 'طباعة / PDF')}</button>}
      </div>
    </header>
    {offer ? <main>
      <section className="client-hero">
        <div><p>{t('Rental proposal', 'عرض إيجار')}</p><h1 dir="auto">{offer.title}</h1>
          <span>{ui.number(offer.properties.length)} {t('selected properties', 'عقارات مختارة')}</span></div>
        <span className="client-expiration">{expired ? t('Expired', 'انتهت الصلاحية') : t('Valid through', 'صالح لغاية')}
          <time dateTime={offer.expires}>{ui.fullDate(offer.expires)}</time></span>
      </section>
      <div className="client-card-grid">
        {offer.properties.map((property, index) => <article className="client-card" key={index}>
          <img src={'../images/' + property.photo + '.webp'} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
          <div><p>{unitArea(property, ui)} · {ui.city(property.city)}</p><h2>{unitName(property, ui)}</h2>
            <p>{ui.propertyType(property.type)} · {ui.number(property.size)} {t('m²', 'م²')} · {ui.number(property.rooms)} {t('bedrooms', 'غرف')}</p>
            <strong>{ui.money(property.rent, property.city)} <small>{t('/ month', '/ شهر')}</small></strong></div>
        </article>)}
      </div>
      {offer.properties.length > 1 && <Comparison offer={offer} ui={ui} />}
      <footer className="workspace-footer"><span>{t('Dar · Sample property proposal', 'دار · عرض عقاري تجريبي')}</span>
        <span>{t('Prices and availability reflect the shared snapshot.', 'الأسعار والتوفّر كما كانت عند تجهيز الرابط.')}</span></footer>
    </main> : <main><Panel title={t('Proposal unavailable', 'العرض غير متاح')}>
      <Empty message={t('This link is incomplete. Ask the sender for a new copy.', 'الرابط ناقص. اطلب من المرسل نسخة جديدة.')} />
    </Panel></main>}
  </div>;
}
