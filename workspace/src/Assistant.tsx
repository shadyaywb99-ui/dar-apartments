import {useEffect, useRef, useState} from 'react';
import type {Lead, Property, Workspace} from './domain';
import type {EditorState} from './Editor';
import {browserDraftAvailable, estimateRent, generateBrowserDraft, matchInquiry} from './intelligence';
import type {UI} from './locale';
import {Empty, Field, Icon, Panel, PropertyImage, StatusPill} from './ui';

type Draft = {text: string; source: 'model' | 'template'; language: UI['language']; unit: string};

export function Intelligence({workspace, ui, edit, offer}: {workspace: Workspace; ui: UI; edit: (value: EditorState) => void; offer: (lead: Lead) => void}) {
  const {t} = ui;
  const units = workspace.properties.filter(unit => unit.status !== 'archived');
  const [picked, setPicked] = useState('');
  const unit = units.find(item => item.id === picked) ?? units[0];
  const [leadPicked, setLead] = useState('');
  const lead = workspace.leads.find(item => item.id === leadPicked) ?? workspace.leads[0];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [running, setRunning] = useState(false);
  const [fallback, setFallback] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    active.current?.abort();
    active.current = null;
    setRunning(false);
    setFallback(false);
  }, [unit?.id, ui.language]);
  const price = unit && estimateRent(unit, workspace.properties);
  const matches = lead ? matchInquiry(lead, workspace.properties) : [];
  const visibleDraft = draft && draft.unit === unit?.id && draft.language === ui.language ? draft : null;

  function template(property: Property) {
    const rooms = property.rooms === 0 ? '' : t(' · ' + ui.number(property.rooms) + ' bedrooms', ' · ' + ui.number(property.rooms) + ' غرف نوم');
    return t(
      ui.propertyType(property.type) + ' in ' + ui.area(property) + ', ' + ui.city(property.city) + '. ' +
        ui.number(property.size) + ' m²' + rooms + '. Monthly rent ' + ui.money(property.rent, property.city) + '.',
      ui.propertyType(property.type) + ' في ' + ui.area(property) + '، ' + ui.city(property.city) + '. ' +
        'المساحة ' + ui.number(property.size) + ' م²' + rooms + '. الإيجار الشهري ' + ui.money(property.rent, property.city) + '.'
    );
  }

  async function buildDraft(useModel: boolean) {
    if (!unit) return;
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setFallback(false);
    setRunning(useModel);
    try {
      const result = useModel ? await generateBrowserDraft(unit, controller.signal) : null;
      if (controller.signal.aborted || active.current !== controller) return;
      setDraft({text: result ?? template(unit), source: result ? 'model' : 'template', language: ui.language, unit: unit.id});
      setFallback(useModel && !result);
    } finally {
      if (active.current === controller) setRunning(false);
    }
  }

  function cancelDraft() {
    active.current?.abort();
    active.current = null;
    setRunning(false);
  }

  return <>
    <div className="insight-banner">
      <span className="insight-mark"><Icon name="intelligence" /></span>
      <div><h2>{t('Pricing and listing intelligence', 'مساعد التسعير والإعلانات')}</h2>
        <p>{t('Compare similar homes, match inquiries and prepare listing drafts from your portfolio.', 'قارن العقارات المتشابهة وطابق طلبات العملاء وجهّز مسودات الإعلانات من بيانات محفظتك.')}</p></div>
    </div>
    {!unit ? <Panel title={t('Portfolio', 'المحفظة')}><Empty message={t('Add a property to use these tools.', 'أضف عقاراً لاستخدام هذه الأدوات.')} /></Panel> : <>
      <div className="insight-grid">
        <Panel title={t('Monthly rent estimate', 'تقدير الإيجار الشهري')}>
          <Field label={t('Property to compare', 'العقار المراد مقارنته')}>
            <select value={unit.id} onChange={event => setPicked(event.currentTarget.value)}>
              {units.map(item => <option value={item.id} key={item.id}>{ui.name(item)} · {ui.city(item.city)}</option>)}
            </select>
          </Field>
          {price ? <>
            <div className="estimate">
              <div><small>{t('Suggested estimate', 'التقدير المقترح')}</small><strong>{ui.money(price.amount, unit.city)}</strong></div>
              <StatusPill tone="available">{ui.number(price.neighbors.length)} {t('comparables', 'عقارات مقارنة')}</StatusPill>
            </div>
            <p className="muted">{t('Comparable range', 'نطاق المقارنة')} · {ui.number(price.low)}–{ui.money(price.high, unit.city)}</p>
            <ul className="comparison-list">
              {price.neighbors.map(item => <li key={item.id}><span><strong>{ui.name(item)}</strong><small>{ui.area(item)} · {ui.number(item.size)} {t('m²', 'م²')}</small></span><b>{ui.money(item.rent, item.city)}</b></li>)}
            </ul>
            <button type="button" className="button" onClick={() => edit({kind: 'property', item: unit, defaults: {rent: price.amount}})}>{t('Review in property editor', 'راجع السعر في محرر العقار')}</button>
          </> : <Empty message={t('At least two other properties of this type in the same city are needed.', 'التقدير يحتاج عقارين آخرين من النوع نفسه ضمن المدينة.')}/>}
          <p className="panel-note">{t('The local model weights area, room count and neighborhood. The range uses portfolio records, including demo data.', 'النموذج المحلي يرجّح المساحة وعدد الغرف والحي. النطاق مبني على سجلات المحفظة، بما فيها البيانات التجريبية.')}</p>
        </Panel>
        <Panel title={t('Listing draft', 'مسودة الإعلان')}>
          <div className="draft-property"><PropertyImage property={unit} /><span><strong>{ui.name(unit)}</strong><small>{ui.area(unit)} · {ui.money(unit.rent, unit.city)}</small></span></div>
          <div className="row-actions">
            <button type="button" className="button primary" disabled={running} onClick={() => void buildDraft(false)}>{t('Draft from property facts', 'صغ مسودة من بيانات العقار')}</button>
            {ui.language === 'en' && browserDraftAvailable() && <button type="button" className="button" disabled={running} onClick={() => void buildDraft(true)}>Draft with browser AI</button>}
            {running && <button type="button" className="text-button" onClick={cancelDraft}>{t('Cancel', 'إلغاء')}</button>}
          </div>
          {running && <p className="panel-note" role="status">{t('Preparing the browser model. A first-time model download may take a while.', 'جارٍ تجهيز نموذج المتصفح. قد يستغرق تنزيله أول مرة بعض الوقت.')}</p>}
          {fallback && <p className="panel-note" role="status">{t('The browser model was unavailable. The draft below uses the property facts.', 'تعذّر تشغيل نموذج المتصفح. المسودة التالية مبنية على بيانات العقار.')}</p>}
          {visibleDraft && <>
            <Field label={visibleDraft.source === 'model' ? t('Browser AI draft', 'مسودة ذكاء المتصفح') : t('Facts-based draft', 'مسودة مبنية على البيانات')}>
              <textarea rows={5} value={visibleDraft.text} dir="auto" maxLength={2000}
                onChange={event => setDraft({...visibleDraft, text: event.currentTarget.value})} />
            </Field>
            <button type="button" className="button" onClick={() => edit({kind: 'property', item: unit, defaults: {description: visibleDraft.text}})}>{t('Review in property editor', 'راجع المسودة في محرر العقار')}</button>
          </>}
          <p className="panel-note">{t('Facts-based drafting works in both languages. The optional browser model writes in English on supported devices.', 'المسودة المبنية على بيانات العقار متاحة باللغتين. نموذج المتصفح الاختياري يكتب بالإنجليزية على الأجهزة المدعومة.')}</p>
        </Panel>
      </div>
      <Panel title={t('Match inquiries to available homes', 'مطابقة الطلبات مع العقارات المتاحة')}
        action={lead && matches.length > 0 && <button type="button" className="button" onClick={() => offer(lead)}>{t('Turn matches into a proposal', 'حوّل المطابقات إلى عرض')}</button>}>
        {!lead ? <Empty message={t('Add an inquiry to see matching homes.', 'أضف طلباً لعرض العقارات المطابقة.')} /> :
          <div className="match-layout">
            <Field label={t('Inquiry', 'الطلب')}><select value={lead.id} onChange={event => setLead(event.currentTarget.value)}>
              {workspace.leads.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></Field>
            {!matches.length ? <Empty message={t('No available homes in the city fit this budget.', 'لا توجد عقارات متاحة في المدينة ضمن هذه الميزانية.')} /> :
              <ul className="comparison-list">{matches.map(match => <li key={match.unit.id}><span>
                <strong>{ui.name(match.unit)}</strong><small>{match.sameArea ? t('Same neighborhood', 'نفس الحي') : ui.area(match.unit)}{match.sameRooms ? ' · ' + t('Matching bedrooms', 'نفس عدد الغرف') : ''}</small>
              </span><b>{ui.money(match.unit.rent, match.unit.city)}</b></li>)}</ul>}
          </div>}
      </Panel>
    </>}
  </>;
}
