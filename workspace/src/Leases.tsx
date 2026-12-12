import {useState} from 'react';
import {dateKey, validDate} from './domain';
import type {Lead, Lease, Workspace} from './domain';
import {shiftMonths} from './leasing';
import type {LeaseDraft, LeaseError} from './leasing';
import type {UI} from './locale';
import {Dialog, Empty, Field, Icon, Panel, StatusPill} from './ui';

export function LeaseEditor({workspace, ui, lead, close, create}: {
  workspace: Workspace; ui: UI; lead?: Lead; close: () => void;
  create: (draft: LeaseDraft) => LeaseError | 'save' | null;
}) {
  const {t} = ui;
  const available = workspace.properties.filter(unit => unit.status === 'available');
  const [propertyId, setProperty] = useState(lead?.propertyId ?? available[0]?.id ?? '');
  const unit = available.find(item => item.id === propertyId);
  const [start, setStart] = useState(dateKey);
  const [months, setMonths] = useState(12);
  const [rent, setRent] = useState(unit?.rent ?? 0);
  const [error, setError] = useState('');
  const term = Number.isInteger(months) && months >= 1 && months <= 24 ? months : 0;
  return <Dialog title={t('Create lease record', 'إنشاء سجل عقد')} close={close} ui={ui}>
    {unit ? <form className="editor" onSubmit={event => {
      event.preventDefault();
      const tenant = String(new FormData(event.currentTarget).get('tenant') ?? '').trim();
      const outcome = create({propertyId, leadId: lead?.id ?? '', tenant, start, months, rent});
      if (!outcome) {
        close();
        return;
      }
      setError({
        unavailable: t('This property is no longer available.', 'العقار لم يعد متاحاً.'),
        inquiry: t('This inquiry is closed or linked to a different property.', 'هذا الطلب مغلق أو مرتبط بعقار آخر.'),
        invalid: t('Check the tenant, start date, term and monthly rent.', 'راجع اسم المستأجر وتاريخ البداية والمدة والإيجار.'),
        save: t('This browser could not save the lease.', 'تعذّر حفظ سجل العقد في المتصفح.'),
      }[outcome]);
    }}>
      <div className="field-grid">
        <Field label={t('Tenant name', 'اسم المستأجر')} wide><input name="tenant" defaultValue={lead?.name} maxLength={160} required autoFocus /></Field>
        <Field label={t('Property', 'العقار')} wide><select value={propertyId} disabled={Boolean(lead)} onChange={event => {
          const next = available.find(item => item.id === event.currentTarget.value);
          if (next) {setProperty(next.id); setRent(next.rent);}
        }}>{available.map(item => <option key={item.id} value={item.id}>{ui.name(item)} · {ui.city(item.city)}</option>)}</select></Field>
        <Field label={t('Start date', 'تاريخ البداية')}><input type="date" value={start} required onChange={event => setStart(event.currentTarget.value)} /></Field>
        <Field label={t('Term in months', 'المدة بالأشهر')}><input type="number" value={months || ''} min="1" max="24" required onChange={event => setMonths(Number(event.currentTarget.value))} /></Field>
        <Field label={t('Monthly rent', 'الإيجار الشهري') + ' · ' + ui.currency(unit.city)} wide>
          <input type="number" value={rent || ''} min="1" max="10000000" required onChange={event => setRent(Number(event.currentTarget.value))} />
        </Field>
      </div>
      {!!term && validDate(start) && <div className="lease-preview">
        <div><small>{t('Scheduled payments', 'الدفعات المجدولة')}</small><strong>{ui.number(term)}</strong></div>
        <div><small>{t('Total rent', 'إجمالي الإيجار')}</small><strong>{ui.money(term * rent, unit.city)}</strong></div>
        <div><small>{t('Last payment due', 'استحقاق آخر دفعة')}</small><strong>{ui.fullDate(shiftMonths(start, term - 1))}</strong></div>
      </div>}
      <p className="panel-note">{t('Saving marks the property leased and creates monthly ledger entries. A linked inquiry moves to Closed.', 'الحفظ يغيّر حالة العقار لمؤجّر ويضيف دفعات شهرية إلى سجل التحصيل. الطلب المرتبط ينتقل إلى مغلق.')}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="button" type="button" onClick={close}>{t('Cancel', 'إلغاء')}</button>
        <button className="button primary" type="submit">{t('Create lease and payments', 'أنشئ العقد والدفعات')}</button></div>
    </form> : <div className="confirmation"><Empty message={t('Choose an available property before creating a lease.', 'يلزم عقار متاح قبل إنشاء سجل عقد.')} />
      <div className="dialog-actions"><button className="button" type="button" onClick={close}>{t('Close', 'إغلاق')}</button></div>
    </div>}
  </Dialog>;
}

export function Leases({workspace, ui, end}: {workspace: Workspace; ui: UI; end: (id: string) => boolean}) {
  const {t} = ui;
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [pending, setPending] = useState<Lease>();
  const [activeId, setActiveId] = useState('');
  const units = new Map(workspace.properties.map(unit => [unit.id, unit]));
  const today = dateKey();
  const shown = workspace.leases.filter(lease => filter === 'all' || (filter === 'closed') === Boolean(lease.closedOn));
  const selected = shown.find(lease => lease.id === activeId) ?? shown[0];
  const linked = selected ? workspace.payments.filter(payment => payment.leaseId === selected.id)
    .sort((a, b) => a.due.localeCompare(b.due)) : [];
  const selectedUnit = selected && units.get(selected.propertyId);
  const relevant = linked.filter(payment => !payment.voided);
  const received = relevant.reduce((sum, item) => sum + (item.paidOn ? item.amount : 0), 0);
  const remaining = relevant.reduce((sum, item) => sum + (!item.paidOn ? item.amount : 0), 0);

  return <div className="lease-grid">
    <Panel title={t('Lease register', 'سجل العقود')} action={<select aria-label={t('Filter leases', 'تصفية العقود')} value={filter}
      onChange={event => setFilter(event.currentTarget.value as typeof filter)}>
      <option value="all">{t('All leases', 'كل العقود')}</option><option value="open">{t('Open', 'مفتوحة')}</option>
      <option value="closed">{t('Closed', 'مغلقة')}</option>
    </select>}>
      {!shown.length ? <Empty message={t('No leases match this view.', 'لا توجد عقود ضمن هذا العرض.')} /> :
        <ul className="lease-list">{shown.map(lease => {
          const unit = units.get(lease.propertyId);
          const expired = shiftMonths(lease.start, lease.months) <= today;
          const tone = lease.closedOn ? 'archived' : expired ? 'due' : 'available';
          return <li key={lease.id}><button type="button" className="lease-row" aria-pressed={selected?.id === lease.id} onClick={() => setActiveId(lease.id)}>
            <span><strong>{lease.tenant}</strong><small>{unit && ui.name(unit)} · {ui.date(lease.start)}</small></span>
            <StatusPill tone={tone}>{lease.closedOn ? t('Closed', 'مغلق') : expired ? t('Term ended', 'انتهت المدة') : t('Open', 'مفتوح')}</StatusPill>
          </button></li>;
        })}</ul>}
    </Panel>
    {selected && selectedUnit && <Panel title={t('Installment schedule', 'جدول الدفعات')}
      action={<a className="text-button" href="#finance">{t('Open rent ledger', 'عرض سجل التحصيل')}</a>}>
      <div className="lease-detail">
        <div><strong>{selected.tenant}</strong><small>{ui.name(selectedUnit)} · {ui.fullDate(selected.start)} – {ui.fullDate(shiftMonths(selected.start, selected.months))}</small></div>
        <div className="lease-preview"><div><small>{t('Received', 'المحصّل')}</small><strong>{ui.money(received, selectedUnit.city)}</strong></div>
          <div><small>{t('Open balance', 'الرصيد المتبقي')}</small><strong>{ui.money(remaining, selectedUnit.city)}</strong></div></div>
      </div>
      {!linked.length ? <Empty message={t('No installments linked to this lease.', 'لا توجد دفعات مرتبطة بهذا العقد.')} /> :
        <ol className="comparison-list installments">{linked.map((item, index) => <li key={item.id}>
          <span><strong>{t('Installment', 'الدفعة')} {ui.number(index + 1)}</strong><small>{ui.fullDate(item.due)}</small></span>
          <b>{ui.money(item.amount, selectedUnit.city)}</b>
          <StatusPill tone={item.voided ? 'voided' : item.paidOn ? 'paid' : item.due < today ? 'overdue' : 'due'}>
            {ui.payment(item.voided ? 'voided' : item.paidOn ? 'paid' : item.due < today ? 'overdue' : 'due')}
          </StatusPill>
        </li>)}</ol>}
      {!selected.closedOn && <button className="button lease-close" type="button" onClick={() => setPending(selected)}>{t('Close lease', 'إغلاق العقد')}</button>}
    </Panel>}
    {pending && <Dialog ui={ui} title={t('Close this lease?', 'إغلاق هذا العقد؟')} close={() => setPending(undefined)}>
      <div className="confirmation">
        <p>{t('The property becomes available. Future unpaid installments are voided. Paid and currently due records stay in the ledger.', 'يصبح العقار متاحاً. تُلغى الدفعات المستقبلية غير المحصّلة، وتبقى الدفعات المدفوعة والمستحقة في السجل.')}</p>
        <div className="dialog-actions"><button className="button" type="button" onClick={() => setPending(undefined)}>{t('Cancel', 'إلغاء')}</button>
          <button className="button danger" type="button" onClick={() => {if (end(pending.id)) setPending(undefined);}}>{t('Close lease', 'إغلاق العقد')}</button></div>
      </div>
    </Dialog>}
  </div>;
}
