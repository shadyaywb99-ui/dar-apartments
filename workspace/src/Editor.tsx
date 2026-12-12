import {useState} from 'react';
import type {FormEvent} from 'react';
import {cities, dateKey, hasViewingConflict, photographs, propertyTypes, recordId, stages, statuses, viewingStatuses} from './domain';
import type {City, Entity, Lead, Payment, Photograph, Property, SaveRecord, Viewing, Workspace} from './domain';
import type {UI} from './locale';
import {Dialog, Field} from './ui';

export type EditorState =
  | {kind: 'property'; item?: Property; defaults?: {rent?: number; description?: string}}
  | {kind: 'lead'; item?: Lead}
  | {kind: 'viewing'; item?: Viewing}
  | {kind: 'payment'; item?: Payment};

type Props = {editor: EditorState; workspace: Workspace; ui: UI; close: () => void; save: (record: SaveRecord) => boolean};

export function Editor({editor, workspace, ui, close, save}: Props) {
  const {t} = ui;
  const [error, setError] = useState('');
  const title = editor.item
    ? {property: t('Edit property', 'تعديل العقار'), lead: t('Edit inquiry', 'تعديل الطلب'), viewing: t('Edit viewing', 'تعديل المعاينة'), payment: t('Edit payment', 'تعديل الدفعة')}[editor.kind]
    : {property: t('Add property', 'إضافة عقار'), lead: t('Add inquiry', 'إضافة طلب'), viewing: t('Schedule viewing', 'جدولة معاينة'), payment: t('Record payment', 'تسجيل دفعة')}[editor.kind];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    const id = editor.item?.id ?? recordId(editor.kind.slice(0, 1).toUpperCase());
    const validName = text(editor.kind === 'viewing' ? 'guest' : editor.kind === 'payment' ? 'tenant' : 'name');
    if (!validName || (editor.kind === 'property' && !text('area'))) {
      return setError(t('Enter a name and location where required.', 'أدخل الاسم والموقع في الحقول المطلوبة.'));
    }
    let record: SaveRecord;
    switch (editor.kind) {
      case 'property':
        record = {kind: editor.kind, value: {
          id, name: text('name'), nameAr: text('nameAr'), area: text('area'), areaAr: text('areaAr'),
          city: (text('city') || editor.item?.city) as City, type: text('type') as Property['type'], rooms: Number(text('rooms')),
          size: Number(text('size')), rent: Number(text('rent')), status: (text('status') || editor.item?.status) as Property['status'],
          photo: text('photo') as Photograph, description: text('description'),
        }};
        break;
      case 'lead':
        record = {kind: editor.kind, value: {
          id, name: text('name'), propertyId: text('propertyId') || editor.item?.propertyId || '',
          stage: (text('stage') || editor.item?.stage) as Lead['stage'],
          budget: Number(text('budget')), contact: text('contact'), note: text('note'), date: editor.item?.date ?? dateKey(),
        }};
        break;
      case 'viewing': {
        const value: Viewing = {id, propertyId: text('propertyId'), guest: text('guest'),
          date: text('date'), time: text('time'), status: text('status') as Viewing['status']};
        if (hasViewingConflict(value, workspace.viewings)) {
          return setError(t('This property already has a viewing at that time.', 'لهذا العقار معاينة مجدولة في الوقت نفسه.'));
        }
        record = {kind: editor.kind, value};
        break;
      }
      case 'payment':
        record = {kind: editor.kind, value: {
          id, propertyId: text('propertyId'), tenant: text('tenant'), amount: Number(text('amount')),
          due: text('due'), paidOn: data.has('paid') ? editor.item?.paidOn || dateKey() : '',
        }};
        break;
    }
    if (save(record)) close();
    else setError(t('Unable to save in this browser. Your previous records are still available.', 'تعذّر الحفظ في هذا المتصفح. سجلاتك السابقة ما زالت متاحة.'));
  }

  const propertyField = (defaultValue?: string, locked = false) => <Field label={t('Property · local currency', 'العقار · العملة المحلية')} wide>
    <select name="propertyId" defaultValue={defaultValue || ''} required disabled={locked}>
      <option value="" disabled>{t('Choose a property', 'اختر عقاراً')}</option>
      {workspace.properties.filter(item => item.status !== 'archived' || item.id === defaultValue).map(item =>
        <option key={item.id} value={item.id}>{ui.name(item)} · {ui.currency(item.city)}</option>)}
    </select>
  </Field>;

  function fields(kind: Entity) {
    if (kind === 'property' && editor.kind === 'property') {
      const item = editor.item;
      const activeLease = item && workspace.leases.some(lease => lease.propertyId === item.id && !lease.closedOn);
      const cityLocked = Boolean(item && (workspace.leads.some(lead => lead.propertyId === item.id) ||
        workspace.payments.some(payment => payment.propertyId === item.id)));
      return <>
        <Field label={t('Property name · English or original', 'اسم العقار · بالإنجليزية أو الاسم الأصلي')}><input name="name" defaultValue={item?.name} maxLength={160} required autoFocus /></Field>
        <Field label={t('Property name · Arabic', 'اسم العقار بالعربية')}><input name="nameAr" defaultValue={item?.nameAr} maxLength={160} /></Field>
        <Field label={t('Neighborhood · English or original', 'الحي · بالإنجليزية أو الاسم الأصلي')}><input name="area" defaultValue={item?.area} maxLength={160} required /></Field>
        <Field label={t('Neighborhood · Arabic', 'الحي بالعربية')}><input name="areaAr" defaultValue={item?.areaAr} maxLength={160} /></Field>
        <Field label={t('City', 'المدينة')}>
          <select name="city" defaultValue={item?.city ?? 'dubai'} disabled={cityLocked}>
            {cities.map(city => <option key={city} value={city}>{ui.city(city)}</option>)}
          </select>
          {cityLocked && <small className="muted">{t('Locked to preserve the currency of linked records.', 'ثابتة للحفاظ على عملة السجلات المرتبطة.')}</small>}
        </Field>
        <Field label={t('Property type', 'نوع العقار')}><select name="type" defaultValue={item?.type ?? 'apartment'}>{propertyTypes.map(type => <option key={type} value={type}>{ui.propertyType(type)}</option>)}</select></Field>
        <Field label={t('Bedrooms', 'غرف النوم')}><input name="rooms" type="number" min="0" max="20" defaultValue={item?.rooms ?? 1} required /></Field>
        <Field label={t('Area in m²', 'المساحة بالمتر المربع')}><input name="size" type="number" min="10" max="10000" defaultValue={item?.size} required /></Field>
        <Field label={t('Monthly rent · local currency', 'الإيجار الشهري · العملة المحلية')}><input name="rent" type="number" min="1" max="10000000" defaultValue={editor.defaults?.rent ?? item?.rent} required /></Field>
        <Field label={t('Status', 'الحالة')}><select name="status" defaultValue={item?.status ?? 'available'} disabled={activeLease}>{statuses.map(status => <option key={status} value={status}>{ui.status(status)}</option>)}</select>
          {activeLease && <small className="muted">{t('Managed in the lease register.', 'تُدار الحالة من سجل العقود.')}</small>}
        </Field>
        <Field label={t('Illustrative photo', 'الصورة التوضيحية')} wide><select name="photo" defaultValue={item?.photo ?? 'marina'}>{photographs.map((photo, index) => <option key={photo} value={photo}>{t('Interior', 'تصميم داخلي')} {ui.number(index + 1)}</option>)}</select></Field>
        <Field label={t('Listing description', 'وصف الإعلان')} wide><textarea name="description" maxLength={2000} rows={3} defaultValue={editor.defaults?.description ?? item?.description} dir="auto" /></Field>
      </>;
    }
    if (editor.kind === 'lead') {
      const item = editor.item;
      const converted = Boolean(item && workspace.leases.some(lease => lease.leadId === item.id));
      return <>
        <Field label={t('Contact name', 'اسم العميل')}><input name="name" maxLength={160} defaultValue={item?.name} required autoFocus /></Field>
        <Field label={t('Phone or email', 'رقم الهاتف أو البريد')}><input name="contact" maxLength={200} defaultValue={item?.contact} dir="auto" /></Field>
        {propertyField(item?.propertyId, converted)}
        <Field label={t('Monthly budget', 'الميزانية الشهرية')}><input name="budget" type="number" min="1" max="10000000" defaultValue={item?.budget} required /></Field>
        <Field label={t('Stage', 'المرحلة')}><select name="stage" defaultValue={item?.stage ?? 'new'} disabled={converted}>{stages.map(stage => <option key={stage} value={stage}>{ui.stage(stage)}</option>)}</select></Field>
        <Field label={t('Notes', 'ملاحظات')} wide><textarea name="note" maxLength={1000} rows={3} defaultValue={item?.note} dir="auto" /></Field>
      </>;
    }
    if (editor.kind === 'viewing') {
      const item = editor.item;
      return <>
        <Field label={t('Visitor name', 'اسم الزائر')} wide><input name="guest" maxLength={160} defaultValue={item?.guest} required autoFocus /></Field>
        {propertyField(item?.propertyId)}
        <Field label={t('Date', 'التاريخ')}><input name="date" type="date" defaultValue={item?.date ?? dateKey()} required /></Field>
        <Field label={t('Time', 'الوقت')}><input name="time" type="time" defaultValue={item?.time ?? '11:00'} required /></Field>
        <Field label={t('Status', 'الحالة')} wide><select name="status" defaultValue={item?.status ?? 'scheduled'}>{viewingStatuses.map(status => <option key={status} value={status}>{ui.viewing(status)}</option>)}</select></Field>
      </>;
    }
    if (editor.kind === 'payment') {
      const item = editor.item;
      return <>
        <Field label={t('Tenant name', 'اسم المستأجر')} wide><input name="tenant" maxLength={160} defaultValue={item?.tenant} required autoFocus /></Field>
        {propertyField(item?.propertyId)}
        <Field label={t('Amount', 'المبلغ')}><input name="amount" type="number" min="1" max="10000000" defaultValue={item?.amount} required /></Field>
        <Field label={t('Due date', 'تاريخ الاستحقاق')}><input name="due" type="date" defaultValue={item?.due ?? dateKey()} required /></Field>
        <label className="check-field"><input name="paid" type="checkbox" defaultChecked={Boolean(item?.paidOn)} /> {t('Payment received', 'تم تحصيل الدفعة')}</label>
      </>;
    }
    return null;
  }

  return <Dialog title={title} close={close} ui={ui}>
    <form className="editor" onSubmit={submit}>
      <div className="field-grid">{fields(editor.kind)}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button type="button" className="button" onClick={close}>{t('Cancel', 'إلغاء')}</button>
        <button type="submit" className="button primary">{t('Save changes', 'حفظ التغييرات')}</button></div>
    </form>
  </Dialog>;
}
