import {collectTrend, dateKey} from './domain';
import type {City, Workspace} from './domain';
import type {UI} from './locale';
import {CityChips, Empty, Icon, Metric, Panel, PropertyImage, StatusPill} from './ui';

export function Dashboard({workspace, city, setCity, ui}: {workspace: Workspace; city: City; setCity: (value: City) => void; ui: UI}) {
  const {t} = ui;
  const properties = workspace.properties.filter(unit => unit.status !== 'archived');
  const inCity = properties.filter(unit => unit.city === city);
  const leased = inCity.filter(unit => unit.status === 'leased').length;
  const occupancy = inCity.length ? Math.round(leased / inCity.length * 100) : 0;
  const pending = workspace.leads.filter(lead => lead.stage !== 'closed').length;
  const propertyIndex = new Map(workspace.properties.map(unit => [unit.id, unit]));
  const cityPayments = workspace.payments.filter(item => propertyIndex.get(item.propertyId)?.city === city);
  const trend = collectTrend(cityPayments);
  const max = Math.max(1, ...trend.map(point => point.amount));
  const upcoming = workspace.viewings.filter(item => item.status === 'scheduled' && item.date >= dateKey())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);

  return <>
    <div className="overview-heading">
      <p>{t('Rental activity, collections and upcoming viewings in one place.', 'تابع نشاط الإيجار والتحصيل والمعاينات القادمة من مكان واحد.')}</p>
      <CityChips value={city} onChange={setCity} ui={ui} />
    </div>
    <div className="metric-grid">
      <Metric title={t('Managed properties', 'العقارات المُدارة')} amount={ui.number(properties.length)} caption={t('Across Dubai and Riyadh', 'في دبي والرياض')} tone="mint" icon="properties" />
      <Metric title={t('Occupancy', 'الإشغال')} amount={ui.number(occupancy) + '%'} caption={ui.city(city) + ' · ' + ui.number(leased) + ' / ' + ui.number(inCity.length)} tone="sand" icon="leased" />
      <Metric title={t('Collected this month', 'المحصّل هذا الشهر')} amount={ui.money(trend.at(-1)?.amount ?? 0, city)} caption={ui.city(city)} tone="ice" icon="collection" />
      <Metric title={t('Open inquiries', 'الطلبات المفتوحة')} amount={ui.number(pending)} caption={t('Across all active stages', 'عبر مراحل المتابعة المفتوحة')} tone="rose" icon="open" />
    </div>
    <div className="dashboard-grid">
      <Panel title={t('Rent collections', 'تحصيل الإيجارات')} className="chart-panel"
        action={<span className="muted">{ui.city(city)} · {ui.currency(city)}</span>}>
        <p className="panel-subtitle">{t('Payments received over the last 6 months', 'الدفعات المستلمة خلال آخر ٦ أشهر')}</p>
        <ol className="bar-chart">
          {trend.map((point, index) => <li key={point.date} className={index === trend.length - 1 ? 'current' : ''}>
            <div className="chart-track"><div className="chart-fill" style={{height: (point.amount / max * 100) + '%'}} aria-hidden="true" /></div>
            <strong>{ui.number(point.amount)}</strong><span>{ui.month(point.date)}</span>
          </li>)}
        </ol>
      </Panel>
      <Panel title={t('Upcoming viewings', 'المعاينات القادمة')}
        action={<a className="text-button" href="#schedule">{t('Open schedule', 'عرض الجدول')}</a>}>
        {!upcoming.length ? <Empty message={t('No upcoming viewings.', 'لا توجد معاينات قادمة.')} /> :
          <ul className="timeline">
            {upcoming.map(item => {
              const unit = propertyIndex.get(item.propertyId);
              return <li key={item.id}>
                <span className="date-tile"><Icon name="calendar" /> <time dateTime={item.date}>{ui.date(item.date)}</time></span>
                <span className="timeline-info"><strong>{unit ? ui.name(unit) : item.guest}</strong><small>{item.guest}</small></span>
                <time className="timeline-time" dateTime={item.time}>{item.time}</time>
              </li>;
            })}
          </ul>}
      </Panel>
      <Panel title={t('Property portfolio', 'محفظة العقارات')}
        action={<a className="text-button" href="#properties">{t('View properties', 'عرض العقارات')}</a>}>
        {!properties.length ? <Empty message={t('Your portfolio is empty.', 'المحفظة فارغة.')} /> :
          <ul className="property-preview">
            {properties.slice(0, 4).map(unit => <li key={unit.id}>
              <PropertyImage property={unit} /><div><strong>{ui.name(unit)}</strong><small>{ui.area(unit)} · {ui.city(unit.city)}</small></div>
              <StatusPill tone={unit.status}>{ui.status(unit.status)}</StatusPill>
            </li>)}
          </ul>}
      </Panel>
      <Panel title={t('Recent activity', 'آخر النشاطات')}>
        {!workspace.activity.length ? <Empty message={t('Updates will appear here.', 'ستظهر تحديثات السجلات هنا.')} /> :
          <ul className="activity">
            {workspace.activity.slice(0, 4).map(item => <li key={item.id}>
              <span className="activity-mark"><Icon name={item.entity === 'property' ? 'properties' : item.entity === 'lead' ? 'inquiries' : item.entity === 'viewing' ? 'schedule' : 'finance'} /></span>
              <div><strong>{t(item.label, item.labelAr)}</strong><small>{ui.action(item.action)} · {ui.entity(item.entity)}</small></div>
              <time dateTime={item.timestamp}>{ui.date(item.timestamp)}</time>
            </li>)}
          </ul>}
      </Panel>
    </div>
  </>;
}
