import type { Activity, ActivityEntity, City, Lead, Property, PropertyType, Status, ViewingStatus } from './domain';

export type Language = 'ar' | 'en';
export function initialLanguage(): Language {
  try { return localStorage.getItem('dar-language') === 'en' ? 'en' : 'ar'; } catch { return 'ar'; }
}

export function locale(language: Language) {
  const t = (en: string, ar: string) => language === 'en' ? en : ar;
  const numberFormat = new Intl.NumberFormat(t('en', 'ar'), {maximumFractionDigits: 1});
  const shortDate = new Intl.DateTimeFormat(t('en', 'ar'), {month: 'short', day: 'numeric'});
  const monthDate = new Intl.DateTimeFormat(t('en', 'ar'), {month: 'short'});
  const longDate = new Intl.DateTimeFormat(t('en', 'ar'), {year: 'numeric', month: 'short', day: 'numeric'});
  const number = (value: number) => numberFormat.format(value);
  const dateValue = (value: string) => new Date(value.length === 10 ? value + 'T12:00:00' : value);
  const name = (property: Property) => t(property.name, property.nameAr || property.name);
  const area = (property: Property) => t(property.area, property.areaAr || property.area);
  const city = (value: City) => value === 'dubai' ? t('Dubai', 'دبي') : t('Riyadh', 'الرياض');
  const currency = (value: City) => value === 'dubai' ? 'AED' : 'SAR';
  const money = (value: number, place: City) => number(value) + ' ' + currency(place);
  const status = (value: Status) => ({
    available: t('Available', 'متاح'), leased: t('Leased', 'مؤجّر'),
    maintenance: t('Maintenance', 'صيانة'), archived: t('Archived', 'مؤرشف')
  })[value];
  const propertyType = (value: PropertyType) => ({
    apartment: t('Apartment', 'شقة'), villa: t('Villa', 'فيلا'), studio: t('Studio', 'استوديو')
  })[value];
  const stage = (value: Lead['stage']) => ({
    new: t('New', 'جديد'), contacted: t('Contacted', 'تم التواصل'),
    negotiating: t('Negotiating', 'تفاوض'), closed: t('Closed', 'مغلق')
  })[value];
  const viewing = (value: ViewingStatus) => ({
    scheduled: t('Scheduled', 'مجدولة'), completed: t('Completed', 'مكتملة'),
    cancelled: t('Cancelled', 'ملغاة')
  })[value];
  const payment = (value: 'paid' | 'overdue' | 'due' | 'voided') => ({
    paid: t('Paid', 'مدفوع'), overdue: t('Overdue', 'متأخر'), due: t('Upcoming', 'قادم'), voided: t('Voided', 'ملغاة')
  })[value];
  const entity = (value: ActivityEntity) => ({
    property: t('Property', 'عقار'), lead: t('Inquiry', 'طلب'),
    viewing: t('Viewing', 'معاينة'), payment: t('Payment', 'دفعة'), lease: t('Lease', 'عقد')
  })[value];
  const action = (value: Activity['action']) => ({
    added: t('Created', 'إضافة'), edited: t('Updated', 'تحديث'), stage: t('Stage changed', 'تغيير المرحلة'),
    payment: t('Payment updated', 'تحديث الدفع'), viewing: t('Viewing updated', 'تحديث المعاينة'), closed: t('Closed', 'إغلاق')
  })[value];
  return {
    language, t, number, name, area, city, currency, money, status, propertyType, stage, viewing, payment, entity, action,
    date: (value: string) => shortDate.format(dateValue(value)),
    month: (value: string) => monthDate.format(dateValue(value)),
    fullDate: (value: string) => longDate.format(dateValue(value)),
  };
}

export type UI = ReturnType<typeof locale>;
