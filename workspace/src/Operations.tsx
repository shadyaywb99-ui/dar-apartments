import {useState} from 'react';
import {cities, csv, dateKey, downloadFile, dueStatus, stages, statuses, viewingStatuses} from './domain';
import type {City, Lead, Payment, Property, Viewing, Workspace} from './domain';
import type {EditorState} from './Editor';
import type {UI} from './locale';
import {CityChips, Empty, Icon, Metric, Panel, PropertyImage, StatusPill} from './ui';

type Props = {workspace: Workspace; ui: UI; edit: (state: EditorState) => void};

function queryKey(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '').trim();
}

export function Portfolio({workspace, ui, edit}: Props) {
  const {t} = ui;
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('recent');
  const normalized = queryKey(query);
  const matching = workspace.properties.filter(unit =>
    (!city || unit.city === city) && (!status || unit.status === status) &&
    (!normalized || queryKey([unit.name, unit.nameAr, unit.area, unit.areaAr].join(' ')).includes(normalized)));
  if (sort === 'name') matching.sort((first, second) => ui.name(first).localeCompare(ui.name(second), ui.language));
  if (sort === 'rent' && city) matching.sort((first, second) => first.rent - second.rent);
  function exportPortfolio() {
    downloadFile('dar-properties.csv', csv([
      ['Name', 'City', 'Neighborhood', 'Bedrooms', 'Area m2', 'Monthly rent', 'Currency', 'Status'],
      ...matching.map(unit => [ui.name(unit), ui.city(unit.city), ui.area(unit), unit.rooms, unit.size, unit.rent, ui.currency(unit.city), ui.status(unit.status)])
    ]), 'text/csv;charset=utf-8');
  }
  return <Panel title={t('All properties', 'كل العقارات')} action={<button className="button" type="button" onClick={exportPortfolio}><Icon name="export" /> CSV</button>}>
    <div className="toolbar">
      <label className="search"><Icon name="search" /><input aria-label={t('Search properties', 'ابحث في العقارات')} placeholder={t('Search name or neighborhood', 'ابحث بالاسم أو الحي')} value={query} onChange={event => setQuery(event.currentTarget.value)} /></label>
      <select aria-label={t('City', 'المدينة')} value={city} onChange={event => {setCity(event.currentTarget.value); if (!event.currentTarget.value && sort === 'rent') setSort('recent');}}>
        <option value="">{t('All cities', 'كل المدن')}</option>{cities.map(place => <option key={place} value={place}>{ui.city(place)}</option>)}
      </select>
      <select aria-label={t('Status', 'الحالة')} value={status} onChange={event => setStatus(event.currentTarget.value)}>
        <option value="">{t('All statuses', 'كل الحالات')}</option>{statuses.map(item => <option key={item} value={item}>{ui.status(item)}</option>)}
      </select>
      <select value={sort} aria-label={t('Sort by', 'الترتيب')} onChange={event => setSort(event.currentTarget.value)}>
        <option value="recent">{t('Latest added', 'آخر إضافة')}</option>
        <option value="name">{t('Property name', 'اسم العقار')}</option>
        <option value="rent" disabled={!city}>{t('Rent · low to high', 'الإيجار · من الأقل')}</option>
      </select>
    </div>
    {!matching.length ? <Empty message={t('No properties match your search.', 'لا توجد عقارات مطابقة.')} /> :
      <div className="table-wrap"><table>
        <caption className="sr-only">{t('Properties', 'العقارات')}</caption>
        <thead><tr><th>{t('Property', 'العقار')}</th><th>{t('Type', 'النوع')}</th><th>{t('Monthly rent', 'الإيجار الشهري')}</th><th>{t('Status', 'الحالة')}</th><th>{t('Manage', 'إدارة')}</th></tr></thead>
        <tbody>{matching.map(unit => <tr key={unit.id}>
          <td><div className="table-property"><PropertyImage property={unit} /><span><strong>{ui.name(unit)}</strong><small>{ui.area(unit)} · {ui.city(unit.city)}</small></span></div></td>
          <td>{ui.propertyType(unit.type)}<small>{ui.number(unit.size)} {t('m²', 'م²')}</small></td>
          <td className="nowrap">{ui.money(unit.rent, unit.city)}</td>
          <td><StatusPill tone={unit.status}>{ui.status(unit.status)}</StatusPill></td>
          <td><button className="text-button" type="button" onClick={() => edit({kind: 'property', item: unit})}>{t('Edit', 'تعديل')}</button></td>
        </tr>)}</tbody>
      </table></div>}
  </Panel>;
}

export function Inquiries({workspace, ui, edit, move, convert, offer}: Props & {
  move: (lead: Lead) => void; convert: (lead: Lead) => void; offer: (lead: Lead) => void;
}) {
  const {t} = ui;
  const [query, setQuery] = useState('');
  const units = new Map(workspace.properties.map(unit => [unit.id, unit]));
  const converted = new Set(workspace.leases.map(lease => lease.leadId));
  const normalized = queryKey(query);
  const filtered = workspace.leads.filter(lead => {
    const unit = units.get(lead.propertyId);
    return queryKey([lead.name, unit?.name, unit?.nameAr].join(' ')).includes(normalized);
  });
  return <>
    <div className="overview-heading">
      <p>{t('Track leads from first contact through the rental decision.', 'تابع طلبات العملاء من أول تواصل حتى قرار التأجير.')}</p>
      <label className="search"><Icon name="search" /><input aria-label={t('Search inquiries', 'ابحث في الطلبات')} placeholder={t('Search a name or property', 'ابحث عن اسم أو عقار')} value={query} onChange={event => setQuery(event.currentTarget.value)} /></label>
    </div>
    <div className="pipeline">
      {stages.map(stage => {
        const leads = filtered.filter(lead => lead.stage === stage);
        return <section key={stage} className="pipeline-column">
          <h2><StatusPill tone={stage}>{ui.stage(stage)}</StatusPill><span>{ui.number(leads.length)}</span></h2>
          {leads.length === 0 && <p className="pipeline-empty">{t('No inquiries here yet.', 'لا توجد طلبات في هذه المرحلة.')}</p>}
          {leads.map(lead => {
            const unit = units.get(lead.propertyId);
            return <article className="lead-card" key={lead.id}>
              <strong>{lead.name}</strong>
              <small>{unit && ui.name(unit)}</small>
              {unit && <p>{t('Budget', 'الميزانية')} · {ui.money(lead.budget, unit.city)}</p>}
              {lead.note && <p className="lead-note" dir="auto">{lead.note}</p>}
              <div className="lead-actions">
                <button className="text-button" type="button" onClick={() => edit({kind: 'lead', item: lead})}>{t('Edit', 'تعديل')}</button>
                <select disabled={converted.has(lead.id)} aria-label={t('Move inquiry', 'نقل الطلب') + ' · ' + lead.name} value={lead.stage}
                  onChange={event => move({...lead, stage: event.currentTarget.value as Lead['stage']})}>
                  {stages.map(value => <option value={value} key={value}>{ui.stage(value)}</option>)}
                </select>
              </div>
              {lead.stage !== 'closed' && <div className="lead-actions lead-next">
                <button className="text-button" type="button" onClick={() => offer(lead)}>{t('Client proposal', 'عرض للعميل')}</button>
                {unit?.status === 'available' && <button className="text-button" type="button" onClick={() => convert(lead)}>{t('Create lease', 'إنشاء عقد')}</button>}
              </div>}
            </article>;
          })}
        </section>;
      })}
    </div>
  </>;
}

export function Schedule({workspace, ui, edit, update}: Props & {update: (viewing: Viewing) => void}) {
  const {t} = ui;
  const [filter, setFilter] = useState<'upcoming' | 'all' | Viewing['status']>('upcoming');
  const units = new Map(workspace.properties.map(unit => [unit.id, unit]));
  const today = dateKey();
  const matches = workspace.viewings.filter(item => filter === 'all' ||
    (filter === 'upcoming' ? item.status === 'scheduled' && item.date >= today : item.status === filter))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const groups = new Map<string, Viewing[]>();
  for (const item of matches) groups.set(item.date, [...(groups.get(item.date) ?? []), item]);
  return <Panel title={t('Viewing calendar', 'جدول المعاينات')} action={<select aria-label={t('Filter viewings', 'تصفية المعاينات')} value={filter}
    onChange={event => setFilter(event.currentTarget.value as typeof filter)}>
    <option value="upcoming">{t('Upcoming', 'القادمة')}</option><option value="all">{t('All viewings', 'كل المعاينات')}</option>
    {viewingStatuses.map(status => <option key={status} value={status}>{ui.viewing(status)}</option>)}
  </select>}>
    {!matches.length ? <Empty message={t('No viewings in this view.', 'لا توجد معاينات ضمن هذا العرض.')} /> :
      <div className="schedule-list">{Array.from(groups, ([date, entries]) => <section key={date}>
        <h3><time dateTime={date}>{ui.fullDate(date)}</time></h3>
        {entries.map(item => {
          const unit = units.get(item.propertyId);
          return <article className="schedule-item" key={item.id}>
            <time className="time-box" dateTime={item.time}>{item.time}</time>
            <div className="schedule-name"><strong>{item.guest}</strong><small>{unit ? ui.name(unit) + ' · ' + ui.city(unit.city) : ''}</small></div>
            <StatusPill tone={item.status}>{ui.viewing(item.status)}</StatusPill>
            <div className="row-actions">
              {item.status === 'scheduled' && <button type="button" className="text-button" onClick={() => update({...item, status: 'completed'})}>{t('Complete', 'إكمال')}</button>}
              <button type="button" className="text-button" onClick={() => edit({kind: 'viewing', item})}>{t('Edit', 'تعديل')}</button>
            </div>
          </article>;
        })}
      </section>)}</div>}
  </Panel>;
}

export function Finance({workspace, city, setCity, ui, edit, markPaid}: Props & {city: City; setCity: (city: City) => void; markPaid: (payment: Payment) => void}) {
  const {t} = ui;
  const [filter, setFilter] = useState<'current' | 'all' | 'overdue'>('current');
  const units = new Map(workspace.properties.map(unit => [unit.id, unit]));
  const cityPayments = workspace.payments.filter(item => units.get(item.propertyId)?.city === city);
  const month = dateKey().slice(0, 7);
  const collected = cityPayments.filter(item => item.paidOn.startsWith(month)).reduce((sum, item) => sum + item.amount, 0);
  const outstanding = cityPayments.filter(item => !item.paidOn && !item.voided).reduce((sum, item) => sum + item.amount, 0);
  const overdue = cityPayments.filter(item => dueStatus(item) === 'overdue').reduce((sum, item) => sum + item.amount, 0);
  const matches = cityPayments.filter(item => filter === 'all' || (filter === 'overdue' ? dueStatus(item) === 'overdue' :
    item.due.startsWith(month) || item.paidOn.startsWith(month))).sort((a, b) => b.due.localeCompare(a.due));

  function exportPayments() {
    downloadFile('dar-payments-' + city + '.csv', csv([
      ['Tenant', 'Property', 'Amount', 'Currency', 'Due date', 'Paid on', 'Status'],
      ...matches.map(item => [item.tenant, ui.name(units.get(item.propertyId) as Property), item.amount, ui.currency(city), item.due, item.paidOn, ui.payment(dueStatus(item))])
    ]), 'text/csv;charset=utf-8');
  }

  return <>
    <div className="overview-heading"><p>{t('Track rent collected, upcoming payments and overdue balances.', 'تابع التحصيل والدفعات القادمة والمبالغ المتأخرة.')}</p>
      <CityChips value={city} onChange={setCity} ui={ui} /></div>
    <div className="metric-grid finance-metrics">
      <Metric title={t('Collected this month', 'المحصّل هذا الشهر')} amount={ui.money(collected, city)} caption={ui.city(city)} icon="collection" tone="mint" />
      <Metric title={t('Outstanding', 'غير محصّل')} amount={ui.money(outstanding, city)} caption={t('All unpaid records', 'كل الدفعات غير المدفوعة')} icon="finance" tone="sand" />
      <Metric title={t('Overdue', 'متأخر')} amount={ui.money(overdue, city)} caption={t('Past due date', 'تجاوزت تاريخ الاستحقاق')} icon="open" tone="rose" />
    </div>
    <Panel title={t('Rent ledger', 'سجل الإيجارات')} action={<div className="row-actions">
      <select aria-label={t('Filter payments', 'تصفية الدفعات')} value={filter} onChange={event => setFilter(event.currentTarget.value as typeof filter)}>
        <option value="current">{t('This month', 'هذا الشهر')}</option><option value="all">{t('All payments', 'كل الدفعات')}</option>
        <option value="overdue">{t('Overdue only', 'المتأخرة فقط')}</option>
      </select>
      <button className="button" type="button" onClick={exportPayments}><Icon name="export" /> CSV</button></div>}>
      {!matches.length ? <Empty message={t('No payments in this view.', 'لا توجد دفعات ضمن هذا العرض.')} /> :
        <div className="table-wrap"><table>
          <caption className="sr-only">{t('Rent payments', 'دفعات الإيجار')}</caption>
          <thead><tr><th>{t('Tenant and property', 'المستأجر والعقار')}</th><th>{t('Due date', 'الاستحقاق')}</th><th>{t('Amount', 'المبلغ')}</th><th>{t('Status', 'الحالة')}</th><th>{t('Manage', 'إدارة')}</th></tr></thead>
          <tbody>{matches.map(item => {
            const status = dueStatus(item);
            const unit = units.get(item.propertyId);
            return <tr key={item.id}><td><strong>{item.tenant}</strong><small>{unit && ui.name(unit)}</small></td>
              <td className="nowrap"><time dateTime={item.due}>{ui.date(item.due)}</time></td>
              <td className="nowrap">{ui.money(item.amount, city)}</td><td><StatusPill tone={status}>{ui.payment(status)}</StatusPill></td>
              <td><div className="row-actions">{!item.paidOn && !item.voided && <button className="text-button" onClick={() => markPaid({...item, paidOn: dateKey()})}>{t('Mark paid', 'تم الدفع')}</button>}
                {item.leaseId ? <a className="text-button" href="#leases">{t('Lease register', 'سجل العقود')}</a>
                  : <button className="text-button" onClick={() => edit({kind: 'payment', item})}>{t('Edit', 'تعديل')}</button>}</div></td></tr>;
          })}</tbody>
        </table></div>}
    </Panel>
  </>;
}
