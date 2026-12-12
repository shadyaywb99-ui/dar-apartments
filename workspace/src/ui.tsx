import {useEffect, useRef} from 'react';
import type {ReactNode} from 'react';
import {cities} from './domain';
import type {City, Property} from './domain';
import type {UI} from './locale';

export const icons = {
  dashboard: '▦', properties: '▤', inquiries: '◫', schedule: '▣', finance: '≋',
  intelligence: '✦', settings: '⚙', site: '↗', add: '+', search: '⌕', close: '×',
  leased: '◈', open: '◎', collection: '◉', property: '⌂', calendar: '▣', export: '↓',
  leases: '▧', proposals: '◇', simulator: '⌁'
} as const;
export type IconName = keyof typeof icons;

export function Icon({name}: {name: IconName}) {
  return <span className="icon" aria-hidden="true">{icons[name]}</span>;
}

export function Brand({name = 'Dar'}: {name?: string}) {
  return <span className="brand"><span className="brand-mark" aria-hidden="true">د</span><span>{name}</span></span>;
}

export function Panel({title, action, children, className = ''}: {
  title: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return <section className={'panel ' + className}>
    <div className="panel-head"><h2>{title}</h2>{action}</div>
    {children}
  </section>;
}

export function Empty({message, action}: {message: string; action?: ReactNode}) {
  return <div className="empty"><span aria-hidden="true" className="empty-mark">◇</span><p>{message}</p>{action}</div>;
}

export function StatusPill({tone, children}: {tone: string; children: ReactNode}) {
  return <span className={'pill ' + tone}>{children}</span>;
}

export function CityChips({value, onChange, ui}: {value: City; onChange: (city: City) => void; ui: UI}) {
  return <div className="segment" aria-label={ui.t('Portfolio city', 'مدينة المحفظة')} role="group">
    {cities.map(city => <button key={city} type="button" aria-pressed={city === value}
      onClick={() => onChange(city)}>{ui.city(city)}</button>)}
  </div>;
}

export function PropertyImage({property, className = ''}: {property: Property; className?: string}) {
  return <img className={'property-image ' + className} src={'../images/' + property.photo + '.webp'} alt="" loading="lazy" />;
}

export function Dialog({title, close, children, ui}: {title: string; close: () => void; children: ReactNode; ui: UI}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  return <dialog ref={ref} className="dialog" aria-labelledby="dialog-heading" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="dialog-head"><h2 id="dialog-heading">{title}</h2>
      <button type="button" className="icon-button" onClick={close} aria-label={ui.t('Close', 'إغلاق')}><Icon name="close" /></button>
    </div>
    {children}
  </dialog>;
}

export function Field({label, children, wide = false}: {label: string; children: ReactNode; wide?: boolean}) {
  return <label className={'field' + (wide ? ' wide' : '')}><span>{label}</span>{children}</label>;
}

export function Metric({title, amount, caption, icon, tone}: {title: string; amount: string; caption: string; icon: IconName; tone: string}) {
  return <div className="metric">
    <div className="metric-head"><span>{title}</span><span className={'metric-icon ' + tone}><Icon name={icon} /></span></div>
    <strong>{amount}</strong><small>{caption}</small>
  </div>;
}
