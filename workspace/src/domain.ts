export const cities = ['dubai', 'riyadh'] as const;
export const statuses = ['available', 'leased', 'maintenance', 'archived'] as const;
export const stages = ['new', 'contacted', 'negotiating', 'closed'] as const;
export const viewingStatuses = ['scheduled', 'completed', 'cancelled'] as const;
export const propertyTypes = ['apartment', 'villa', 'studio'] as const;
export const photographs = ['marina', 'yasmin', 'business-bay', 'narjis', 'jvc', 'malqa'] as const;
export type City = typeof cities[number];
export type Status = typeof statuses[number];
export type Stage = typeof stages[number];
export type ViewingStatus = typeof viewingStatuses[number];
export type PropertyType = typeof propertyTypes[number];
export type Photograph = typeof photographs[number];
export type Entity = 'property' | 'lead' | 'viewing' | 'payment';
export type ActivityEntity = Entity | 'lease';
export type ActivityAction = 'added' | 'edited' | 'stage' | 'payment' | 'viewing' | 'closed';

export interface Property {
  id: string;
  name: string;
  nameAr: string;
  area: string;
  areaAr: string;
  city: City;
  type: PropertyType;
  rooms: number;
  size: number;
  rent: number;
  status: Status;
  photo: Photograph;
  description: string;
}
export interface Lead {
  id: string;
  name: string;
  propertyId: string;
  stage: Stage;
  budget: number;
  contact: string;
  note: string;
  date: string;
}
export interface Viewing {
  id: string;
  propertyId: string;
  guest: string;
  date: string;
  time: string;
  status: ViewingStatus;
}
export interface Payment {
  id: string;
  propertyId: string;
  tenant: string;
  amount: number;
  due: string;
  paidOn: string;
  leaseId?: string;
  voided?: boolean;
}
export interface Lease {
  id: string;
  propertyId: string;
  leadId: string;
  tenant: string;
  start: string;
  months: number;
  rent: number;
  closedOn: string;
}
export interface Activity {
  id: string;
  entity: ActivityEntity;
  action: ActivityAction;
  label: string;
  labelAr: string;
  timestamp: string;
}
export interface Workspace {
  version: 2;
  properties: Property[];
  leads: Lead[];
  viewings: Viewing[];
  payments: Payment[];
  activity: Activity[];
  leases: Lease[];
}
export type RecordByEntity = {property: Property; lead: Lead; viewing: Viewing; payment: Payment};
export type SaveRecord = { [K in Entity]: { kind: K; value: RecordByEntity[K] } }[Entity];

export const storageKey = 'dar-workspace-v1';

export function dateKey(date = new Date()): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function offsetDate(days: number): string {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return dateKey(day);
}

export function monthDate(monthOffset: number, day = 1): string {
  const now = new Date();
  return dateKey(new Date(now.getFullYear(), now.getMonth() + monthOffset, day));
}

export function recordId(prefix: string): string {
  return prefix + '-' + crypto.randomUUID();
}

function property(id: string, name: string, nameAr: string, area: string, areaAr: string, city: City, type: PropertyType, rooms: number, size: number, rent: number, status: Status, photo: Photograph): Property {
  return {id, name, nameAr, area, areaAr, city, type, rooms, size, rent, status, photo, description: ''};
}

const demoProperties: Property[] = [
  property('DAR-101', 'Marina Quays', 'مارينا كوايز', 'Dubai Marina', 'دبي مارينا', 'dubai', 'apartment', 2, 105, 9800, 'leased', 'marina'),
  property('DAR-102', 'The Terraces', 'ذا تراسز', 'Business Bay', 'الخليج التجاري', 'dubai', 'apartment', 1, 72, 6400, 'available', 'business-bay'),
  property('DAR-103', 'Park View', 'بارك فيو', 'Jumeirah Village Circle', 'قرية جميرا الدائرية', 'dubai', 'apartment', 2, 97, 7800, 'leased', 'jvc'),
  property('DAR-104', 'Harbour Point', 'هاربر بوينت', 'Dubai Marina', 'دبي مارينا', 'dubai', 'apartment', 2, 118, 10900, 'available', 'marina'),
  property('DAR-105', 'Creek Studio', 'استوديو الخور', 'Business Bay', 'الخليج التجاري', 'dubai', 'studio', 0, 49, 4700, 'maintenance', 'business-bay'),
  property('DAR-106', 'Cedar Residence', 'سيدار ريزيدنس', 'Jumeirah Village Circle', 'قرية جميرا الدائرية', 'dubai', 'apartment', 3, 139, 11300, 'leased', 'jvc'),
  property('DAR-201', 'Al Yasmin Residence', 'سكن الياسمين', 'Al Yasmin', 'الياسمين', 'riyadh', 'apartment', 2, 112, 5100, 'leased', 'yasmin'),
  property('DAR-202', 'Narjis Court', 'دار النرجس', 'Al Narjis', 'النرجس', 'riyadh', 'apartment', 3, 156, 6900, 'available', 'narjis'),
  property('DAR-203', 'Al Malqa Suites', 'أجنحة الملقا', 'Al Malqa', 'الملقا', 'riyadh', 'apartment', 1, 66, 3900, 'leased', 'malqa'),
  property('DAR-204', 'Al Yasmin Gardens', 'حدائق الياسمين', 'Al Yasmin', 'الياسمين', 'riyadh', 'apartment', 2, 125, 5600, 'available', 'yasmin'),
  property('DAR-205', 'Al Malqa Villa', 'فيلا الملقا', 'Al Malqa', 'الملقا', 'riyadh', 'villa', 4, 230, 12500, 'leased', 'malqa'),
  property('DAR-206', 'Narjis Heights', 'مرتفعات النرجس', 'Al Narjis', 'النرجس', 'riyadh', 'apartment', 2, 122, 5600, 'leased', 'narjis')
];

export function seedWorkspace(): Workspace {
  const properties = demoProperties.map(unit => ({...unit}));
  const leased = properties.filter(unit => unit.status === 'leased');
  const tenants = ['Omar S.', 'Lina K.', 'Noor A.', 'Fahad M.', 'Sara N.', 'Maha R.', 'Yousef A.'];
  const leases: Lease[] = [leased[0], leased[3]].map((unit, index) => ({
    id: 'LEASE-' + (101 + index), propertyId: unit.id, leadId: '', tenant: tenants[index * 3],
    start: monthDate(-1), months: 6, rent: unit.rent, closedOn: '',
  }));
  const payments: Payment[] = Array.from({length: 6}, (_, index) => {
    const month = index - 5;
    return leased.flatMap((unit, slot) => {
      if (month < 0 && (slot + index * 2) % 7 > index + 1) return [];
      const lease = month >= -1 ? leases.find(item => item.propertyId === unit.id) : undefined;
      const due = lease ? monthDate(month) : month === 0 ? offsetDate(slot % 2 ? -3 : 5) : monthDate(month, 5);
      return [{
        id: 'INV-' + index + '-' + unit.id,
        propertyId: unit.id,
        tenant: tenants[slot] ?? 'Tenant',
        amount: unit.rent,
        due,
        paidOn: month < 0 || slot % 3 !== 0 ? (month === 0 ? offsetDate(-1) : monthDate(month, 3 + slot)) : '',
        leaseId: lease?.id,
      }];
    });
  }).flat();
  for (const lease of leases) {
    for (let month = 1; month <= 4; month++) payments.push({
      id: lease.id + '-F' + month, propertyId: lease.propertyId, tenant: lease.tenant,
      amount: lease.rent, due: monthDate(month), paidOn: '', leaseId: lease.id,
    });
  }
  payments.sort((first, second) => second.due.localeCompare(first.due));
  return {
    version: 2,
    properties,
    leases,
    leads: [
      {id: 'L-124', name: 'Maya Haddad', propertyId: 'DAR-104', stage: 'new', budget: 11500, contact: '', note: 'Interested in a two-bedroom apartment.', date: offsetDate(0)},
      {id: 'L-123', name: 'Abdullah S.', propertyId: 'DAR-202', stage: 'new', budget: 7400, contact: '', note: '', date: offsetDate(-1)},
      {id: 'L-121', name: 'Noura A.', propertyId: 'DAR-102', stage: 'contacted', budget: 6800, contact: '', note: 'Prefers an evening viewing.', date: offsetDate(-2)},
      {id: 'L-118', name: 'Rami Khalil', propertyId: 'DAR-204', stage: 'contacted', budget: 5900, contact: '', note: '', date: offsetDate(-3)},
      {id: 'L-115', name: 'Rana H.', propertyId: 'DAR-104', stage: 'negotiating', budget: 11000, contact: '', note: 'Requested lease terms.', date: offsetDate(-5)},
      {id: 'L-110', name: 'Khaled N.', propertyId: 'DAR-206', stage: 'closed', budget: 5700, contact: '', note: '', date: offsetDate(-9)}
    ],
    viewings: [
      {id: 'V-51', guest: 'Maya Haddad', propertyId: 'DAR-104', date: offsetDate(1), time: '11:30', status: 'scheduled'},
      {id: 'V-52', guest: 'Abdullah S.', propertyId: 'DAR-202', date: offsetDate(2), time: '16:00', status: 'scheduled'},
      {id: 'V-53', guest: 'Noura A.', propertyId: 'DAR-102', date: offsetDate(4), time: '18:00', status: 'scheduled'},
      {id: 'V-49', guest: 'Khaled N.', propertyId: 'DAR-206', date: offsetDate(-9), time: '15:30', status: 'completed'}
    ],
    payments,
    activity: [
      {id: 'AC-3', entity: 'lead', action: 'added', label: 'Maya Haddad', labelAr: 'Maya Haddad', timestamp: new Date().toISOString()},
      {id: 'AC-2', entity: 'viewing', action: 'added', label: 'Harbour Point', labelAr: 'هاربر بوينت', timestamp: new Date(offsetDate(-1) + 'T14:30:00').toISOString()},
      {id: 'AC-1', entity: 'property', action: 'edited', label: 'Al Yasmin Residence', labelAr: 'سكن الياسمين', timestamp: new Date(offsetDate(-2) + 'T10:00:00').toISOString()}
    ]
  };
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const text = (value: unknown, max = 500) => typeof value === 'string' && value.length <= max;
const required = (value: unknown, max = 160) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const range = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const oneOf = (value: unknown, choices: readonly string[]) => typeof value === 'string' && choices.includes(value);
export function validDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T12:00:00Z');
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function parseWorkspace(raw: string): Workspace | null {
  try {
    const state: unknown = JSON.parse(raw);
    if (!object(state) || (state.version !== 1 && state.version !== 2)) return null;
    const {properties, leads, viewings, payments, activity} = state;
    const leases = state.version === 1 ? [] : state.leases;
    if (!Array.isArray(properties) || !Array.isArray(leads) || !Array.isArray(viewings) || !Array.isArray(payments) || !Array.isArray(activity) || !Array.isArray(leases)) return null;
    for (const entries of [properties, leads, viewings, payments, activity, leases]) {
      if (entries.length > 5000 || !entries.every(row => object(row) && required(row.id, 60))) return null;
      if (new Set(entries.map(row => row.id)).size !== entries.length) return null;
    }
    const ids = new Set(properties.map(row => row.id));
    if (!properties.every(p => required(p.name) && text(p.nameAr, 160) && required(p.area) && text(p.areaAr, 160) &&
      oneOf(p.city, cities) && oneOf(p.type, propertyTypes) && oneOf(p.status, statuses) && oneOf(p.photo, photographs) &&
      range(p.rooms, 0, 20) && range(p.size, 10, 10000) && range(p.rent, 1, 10000000) && text(p.description, 2000))) return null;
    if (!leads.every(l => ids.has(l.propertyId) && required(l.name) && range(l.budget, 1, 10000000) &&
      oneOf(l.stage, stages) && text(l.contact, 200) && text(l.note, 1000) && validDate(l.date))) return null;
    const leadsById = new Map(leads.map(lead => [lead.id, lead]));
    const leasesById = new Map(leases.map(lease => [lease.id, lease]));
    if (!leases.every(l => ids.has(l.propertyId) && required(l.tenant) && validDate(l.start) &&
      range(l.months, 1, 24) && range(l.rent, 1, 10000000) && (l.closedOn === '' || validDate(l.closedOn)) &&
      (l.leadId === '' || leadsById.get(l.leadId)?.propertyId === l.propertyId))) return null;
    const activePropertyIds = leases.filter(lease => !lease.closedOn).map(lease => lease.propertyId);
    if (new Set(activePropertyIds).size !== activePropertyIds.length || activePropertyIds.some(id =>
      properties.find(unit => unit.id === id)?.status !== 'leased')) return null;
    if (!viewings.every(v => ids.has(v.propertyId) && required(v.guest) && validDate(v.date) &&
      typeof v.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) && oneOf(v.status, viewingStatuses))) return null;
    if (!payments.every(p => ids.has(p.propertyId) && required(p.tenant) && range(p.amount, 1, 10000000) &&
      validDate(p.due) && (p.paidOn === '' || validDate(p.paidOn)) &&
      (p.leaseId === undefined || leasesById.get(p.leaseId)?.propertyId === p.propertyId) &&
      (p.voided === undefined || (typeof p.voided === 'boolean' && (!p.voided || (!p.paidOn && leasesById.get(p.leaseId)?.closedOn)))))) return null;
    if (!activity.every(a => oneOf(a.entity, ['property', 'lead', 'viewing', 'payment', 'lease']) &&
      oneOf(a.action, ['added', 'edited', 'stage', 'payment', 'viewing', 'closed']) && required(a.label) && required(a.labelAr) &&
      typeof a.timestamp === 'string' && !Number.isNaN(Date.parse(a.timestamp)))) return null;
    return {...state, version: 2, leases} as unknown as Workspace;
  } catch {
    return null;
  }
}

export function loadWorkspace(): Workspace {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const value = parseWorkspace(stored);
      if (value) return value;
    }
  } catch { /* Storage may be disabled. */ }
  return seedWorkspace();
}

export function upsert<T extends {id: string}>(items: T[], record: T): T[] {
  return items.some(item => item.id === record.id)
    ? items.map(item => item.id === record.id ? record : item)
    : [record, ...items];
}

export function hasViewingConflict(viewing: Viewing, viewings: Viewing[]): boolean {
  return viewing.status === 'scheduled' && viewings.some(other =>
    other.id !== viewing.id && other.status === 'scheduled' && other.propertyId === viewing.propertyId &&
    other.date === viewing.date && other.time === viewing.time);
}

export function dueStatus(payment: Payment, today = dateKey()): 'paid' | 'overdue' | 'due' | 'voided' {
  if (payment.voided) return 'voided';
  if (payment.paidOn) return 'paid';
  return payment.due < today ? 'overdue' : 'due';
}

export function collectTrend(payments: Payment[]) {
  return Array.from({length: 6}, (_, index) => {
    const date = monthDate(index - 5);
    const month = date.slice(0, 7);
    return {
      date,
      amount: payments.filter(payment => payment.paidOn.startsWith(month)).reduce((total, payment) => total + payment.amount, 0),
    };
  });
}

export function downloadFile(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], {type: mime}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function csv(rows: (string | number)[][]): string {
  return '\ufeff' + rows.map(row => row.map(value => {
    const input = String(value);
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(input) ? "'" + input : input;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
}
