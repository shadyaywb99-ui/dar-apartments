import {cities, photographs, propertyTypes, validDate} from './domain';
import type {Property} from './domain';
import type {Language} from './locale';

export const maximumOfferUnits = 4;
export type OfferUnit = Pick<Property, 'name' | 'nameAr' | 'area' | 'areaAr' | 'city' | 'type' | 'rooms' | 'size' | 'rent' | 'photo'>;
export interface Offer {
  version: 1;
  title: string;
  language: Language;
  expires: string;
  properties: OfferUnit[];
}

export function buildOffer(title: string, language: Language, expires: string, properties: Property[]): Offer {
  return {
    version: 1, title: title.trim().slice(0, 80), language, expires,
    properties: properties.slice(0, maximumOfferUnits).map(unit => ({
      name: unit.name, nameAr: unit.nameAr, area: unit.area, areaAr: unit.areaAr, city: unit.city,
      type: unit.type, rooms: unit.rooms, size: unit.size, rent: unit.rent, photo: unit.photo
    })),
  };
}

export function encodeOffer(offer: Offer): string {
  const json = JSON.stringify(offer);
  const bytes = new TextEncoder().encode(json);
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function validUnit(unit: unknown): unit is OfferUnit {
  if (typeof unit !== 'object' || unit === null || Array.isArray(unit)) return false;
  const value = unit as Record<string, unknown>;
  const stringField = (key: string, required: boolean) => {
    const field = value[key];
    return typeof field === 'string' && field.length <= 160 && (!required || field.trim() !== '');
  };
  const intField = (key: string, min: number, max: number) => {
    const field = value[key];
    return typeof field === 'number' && Number.isInteger(field) && field >= min && field <= max;
  };
  return stringField('name', true) && stringField('area', true) && stringField('nameAr', false) &&
    stringField('areaAr', false) && cities.some(city => city === value.city) &&
    propertyTypes.some(type => type === value.type) && photographs.some(photo => photo === value.photo) &&
    intField('rooms', 0, 20) && intField('size', 10, 10000) && intField('rent', 1, 10000000);
}

export function decodeOffer(token: string): Offer | null {
  if (!/^[A-Za-z0-9_-]{1,16000}$/.test(token)) return null;
  try {
    const binary = atob(token.replaceAll('-', '+').replaceAll('_', '/'));
    const object: unknown = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(binary, char => char.charCodeAt(0))));
    if (typeof object !== 'object' || object === null || Array.isArray(object)) return null;
    const value = object as Record<string, unknown>;
    if (value.version !== 1 || (value.language !== 'ar' && value.language !== 'en') ||
      typeof value.title !== 'string' || value.title.length > 80 || !value.title.trim() ||
      typeof value.expires !== 'string' || !validDate(value.expires) || !Array.isArray(value.properties) ||
      value.properties.length < 1 || value.properties.length > maximumOfferUnits || !value.properties.every(validUnit)) return null;
    return {version: 1, title: value.title, language: value.language, expires: value.expires, properties: value.properties};
  } catch {
    return null;
  }
}

export function offerLocation(offer: Offer): string {
  const url = new URL(window.location.href);
  url.hash = 'offer/' + encodeOffer(offer);
  return url.href;
}
