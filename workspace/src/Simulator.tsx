import {useState} from 'react';
import {csv, downloadFile} from './domain';
import type {City, Workspace} from './domain';
import {simulateRent} from './leasing';
import type {UI} from './locale';
import {CityChips, Empty, Icon, Metric, Panel} from './ui';

export function Simulator({workspace, city, setCity, ui}: {workspace: Workspace; city: City; setCity: (city: City) => void; ui: UI}) {
  const {t} = ui;
  const candidates = workspace.properties.filter(unit => unit.city === city && unit.status === 'available');
  const [selected, setSelected] = useState(() => new Set(candidates.map(unit => unit.id)));
  const [change, setChange] = useState(0);
  const projection = simulateRent(workspace, city, selected, change);
  const delta = projection.projected - projection.current;
  const occupancy = projection.total ? Math.round(projection.leased / projection.total * 100) : 0;
  const proposedOccupancy = projection.total ? Math.round((projection.leased + projection.additions.length) / projection.total * 100) : 0;
  const largest = Math.max(1, projection.projected);
  const series = [
    {label: t('Current contracted rent', 'الإيجار المتعاقد عليه حالياً'), amount: projection.current},
    {label: t('Monthly rent in this scenario', 'الإيجار الشهري في السيناريو'), amount: projection.projected},
  ];
  function exportScenario() {
    downloadFile('dar-scenario-' + city + '.csv', csv([
      [t('City', 'المدينة'), ui.city(city)],
      [t('Currency', 'العملة'), ui.currency(city)],
      ...series.map(item => [item.label, item.amount]),
      [t('Property', 'العقار'), t('Listed rent', 'الإيجار المعروض'), t('Scenario rent', 'الإيجار بالسيناريو')],
      ...projection.additions.map(({unit, proposed}) => [ui.name(unit), unit.rent, proposed])
    ]), 'text/csv;charset=utf-8');
  }

  return <>
    <div className="feature-banner">
      <span className="insight-mark"><Icon name="simulator" /></span>
      <div><h2>{t('Model a leasing scenario', 'جرّب سيناريو تأجير')}</h2>
        <p>{t('Select available units and see how a price adjustment would change monthly rent and occupancy.', 'اختار العقارات المتاحة وشوف أثر تعديل أسعارها على الإيجار الشهري ونسبة الإشغال.')}</p></div>
    </div>
    <div className="overview-heading">
      <CityChips value={city} onChange={setCity} ui={ui} />
      <button type="button" className="button" onClick={exportScenario}><Icon name="export" />{t('Export scenario', 'تصدير السيناريو')}</button>
    </div>
    <div className="metric-grid finance-metrics">
      <Metric title={t('Current monthly rent', 'الإيراد الشهري الحالي')} amount={ui.money(projection.current, city)} caption={ui.city(city)} tone="mint" icon="collection" />
      <Metric title={t('Scenario monthly rent', 'الإيراد الشهري في السيناريو')} amount={ui.money(projection.projected, city)}
        caption={'+' + ui.money(delta, city)} tone="ice" icon="finance" />
      <Metric title={t('Scenario occupancy', 'الإشغال في السيناريو')} amount={ui.number(proposedOccupancy) + '%'}
        caption={t('Current', 'حالياً') + ' · ' + ui.number(occupancy) + '%'} tone="sand" icon="leased" />
    </div>
    <div className="proposal-grid">
      <Panel title={t('Scenario assumptions', 'افتراضات السيناريو')}>
        <label className="range-field"><span>{t('Price adjustment on selected units', 'تعديل السعر للعقارات المختارة')}</span>
          <output>{change > 0 ? '+' : ''}{ui.number(change)}%</output>
          <input type="range" min="-20" max="30" step="1" value={change} onChange={event => setChange(Number(event.currentTarget.value))} />
        </label>
        {!candidates.length ? <Empty message={t('No available units in this city.', 'لا توجد عقارات متاحة في هذه المدينة.')} /> :
          <div className="proposal-options">{candidates.map(unit => <label className="proposal-option scenario-option" key={unit.id} data-selected={selected.has(unit.id)}>
            <input type="checkbox" checked={selected.has(unit.id)} aria-label={ui.name(unit)} onChange={() => setSelected(current => {
              const next = new Set(current);
              if (!next.delete(unit.id)) next.add(unit.id);
              return next;
            })} />
            <span><strong>{ui.name(unit)}</strong><small>{ui.area(unit)}</small></span><b>{ui.money(unit.rent, city)}</b>
          </label>)}</div>}
      </Panel>
      <Panel title={t('Current vs. scenario', 'الحالي مقابل السيناريو')}>
        <ul className="scenario-chart">
          {series.map((point, index) => <li key={point.label}>
            <div><strong>{point.label}</strong><span>{ui.money(point.amount, city)}</span></div>
            <div className="scenario-track" aria-hidden="true"><span className={index ? 'projected' : ''} style={{width: (point.amount / largest * 100) + '%'}} /></div>
          </li>)}
        </ul>
        <p className="panel-note">{t('The scenario assumes the selected units are leased at the adjusted rents. Current contracts stay at their recorded rents.', 'يفترض السيناريو تأجير العقارات المختارة بالأسعار المعدّلة. تبقى العقود الحالية بأسعارها المسجّلة.')}</p>
      </Panel>
    </div>
  </>;
}
