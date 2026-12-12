import {dateKey, validDate} from './domain';
import type {City, Lease, Payment, Workspace} from './domain';

export type LeaseDraft = Pick<Lease, 'propertyId' | 'leadId' | 'tenant' | 'start' | 'months' | 'rent'>;
export type LeaseError = 'unavailable' | 'inquiry' | 'invalid';

export function shiftMonths(start: string, months: number): string {
  const date = new Date(start + 'T12:00:00Z');
  const requestedDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(date);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(requestedDay, lastDay.getUTCDate()));
  return date.toISOString().split('T')[0];
}

export function createLease(workspace: Workspace, draft: LeaseDraft, id: string):
  {workspace: Workspace; lease: Lease} | {error: LeaseError} {
  const unit = workspace.properties.find(item => item.id === draft.propertyId);
  if (!unit || unit.status !== 'available' || workspace.leases.some(lease => !lease.closedOn && lease.propertyId === unit.id)) {
    return {error: 'unavailable'};
  }
  if (draft.leadId && !workspace.leads.some(lead => lead.id === draft.leadId &&
    lead.propertyId === unit.id && lead.stage !== 'closed')) return {error: 'inquiry'};
  if (!draft.tenant.trim() || draft.tenant.length > 160 || !validDate(draft.start) ||
    !Number.isInteger(draft.months) || draft.months < 1 || draft.months > 24 ||
    !Number.isInteger(draft.rent) || draft.rent < 1 || draft.rent > 10000000 ||
    !validDate(shiftMonths(draft.start, draft.months))) return {error: 'invalid'};
  const lease: Lease = {...draft, tenant: draft.tenant.trim(), id, closedOn: ''};
  const payments: Payment[] = Array.from({length: lease.months}, (_, index) => ({
    id: lease.id + '-' + (index + 1),
    leaseId: lease.id,
    propertyId: unit.id,
    tenant: lease.tenant,
    amount: lease.rent,
    due: shiftMonths(lease.start, index),
    paidOn: '',
  }));
  return {
    lease,
    workspace: {
      ...workspace,
      properties: workspace.properties.map(item => item.id === unit.id ? {...item, status: 'leased'} : item),
      leads: workspace.leads.map(lead => lead.id === lease.leadId ? {...lead, stage: 'closed'} : lead),
      leases: [lease, ...workspace.leases],
      payments: [...payments, ...workspace.payments],
    },
  };
}

export function closeLease(workspace: Workspace, id: string, closedOn = dateKey()): Workspace | null {
  const lease = workspace.leases.find(item => item.id === id && !item.closedOn);
  if (!lease || !validDate(closedOn)) return null;
  return {
    ...workspace,
    leases: workspace.leases.map(item => item.id === id ? {...item, closedOn} : item),
    properties: workspace.properties.map(unit => unit.id === lease.propertyId ? {...unit, status: 'available'} : unit),
    payments: workspace.payments.map(payment => payment.leaseId === id && !payment.paidOn && payment.due > closedOn
      ? {...payment, voided: true} : payment),
  };
}

export function simulateRent(workspace: Workspace, city: City, selectedIds: ReadonlySet<string>, rentChange: number) {
  const units = workspace.properties.filter(unit => unit.city === city && unit.status !== 'archived');
  const leased = units.filter(unit => unit.status === 'leased');
  const rentById = new Map(workspace.leases.filter(lease => !lease.closedOn).map(lease => [lease.propertyId, lease.rent]));
  const current = leased.reduce((sum, unit) => sum + (rentById.get(unit.id) ?? unit.rent), 0);
  const additions = units.filter(unit => unit.status === 'available' && selectedIds.has(unit.id)).map(unit => ({
    unit,
    proposed: Math.round(unit.rent * (1 + rentChange / 100)),
  }));
  const projected = current + additions.reduce((sum, item) => sum + item.proposed, 0);
  return {current, projected, total: units.length, leased: leased.length, additions};
}
