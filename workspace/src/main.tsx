import {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {dateKey, hasViewingConflict, loadWorkspace, parseWorkspace, recordId, storageKey, upsert} from './domain';
import type {Activity, ActivityAction, City, Lead, SaveRecord, Workspace} from './domain';
import {initialLanguage, locale} from './locale';
import type {Language} from './locale';
import {Brand, Icon} from './ui';
import type {IconName} from './ui';
import {Dashboard} from './Dashboard';
import {Editor} from './Editor';
import type {EditorState} from './Editor';
import {Finance, Inquiries, Portfolio, Schedule} from './Operations';
import {Intelligence} from './Assistant';
import {Settings} from './Settings';
import {ClientRoom, ProposalBuilder} from './ProposalViews';
import {LeaseEditor, Leases} from './Leases';
import {Simulator} from './Simulator';
import {closeLease, createLease} from './leasing';
import type {LeaseDraft, LeaseError} from './leasing';
import {matchInquiry} from './intelligence';
import './styles.css';

const routes = [
  {key: 'overview', en: 'Overview', ar: 'نظرة عامة', icon: 'dashboard'},
  {key: 'properties', en: 'Properties', ar: 'العقارات', icon: 'properties'},
  {key: 'inquiries', en: 'Inquiries', ar: 'الطلبات', icon: 'inquiries'},
  {key: 'schedule', en: 'Viewings', ar: 'المعاينات', icon: 'schedule'},
  {key: 'leases', en: 'Leases', ar: 'العقود', icon: 'leases'},
  {key: 'finance', en: 'Finance', ar: 'التحصيل', icon: 'finance'},
  {key: 'proposals', en: 'Client proposals', ar: 'عروض العملاء', icon: 'proposals'},
  {key: 'simulator', en: 'Rent simulator', ar: 'محاكي الدخل', icon: 'simulator'},
  {key: 'intelligence', en: 'AI assistant', ar: 'المساعد الذكي', icon: 'intelligence'},
  {key: 'settings', en: 'Settings', ar: 'الإعدادات', icon: 'settings'},
] as const satisfies ReadonlyArray<{key: string; en: string; ar: string; icon: IconName}>;
type Route = typeof routes[number]['key'];

function readRoute(): Route {
  const hash = location.hash.slice(1);
  return routes.find(route => route.key === hash)?.key ?? 'overview';
}

function App() {
  const [workspace, setWorkspace] = useState(loadWorkspace);
  const [language, setLanguage] = useState(initialLanguage);
  const [route, setRoute] = useState(readRoute);
  const [city, setCity] = useState<City>('dubai');
  const [editor, setEditor] = useState<EditorState>();
  const [leaseEditor, setLeaseEditor] = useState<{lead?: Lead}>();
  const [proposalSelection, setProposalSelection] = useState<string[]>([]);
  const [notice, setNotice] = useState<{text: string; error: boolean}>();
  const ui = locale(language);
  const {t} = ui;
  const current = routes.find(item => item.key === route) ?? routes[0];

  useEffect(() => {
    function onNavigate() {
      const next = readRoute();
      setRoute(next);
      document.querySelector('.workspace-main')?.scrollTo(0, 0);
      window.scrollTo(0, 0);
    }
    function onStorage(event: StorageEvent) {
      if (event.key !== storageKey || !event.newValue) return;
      const next = parseWorkspace(event.newValue);
      if (next) setWorkspace(next);
    }
    window.addEventListener('hashchange', onNavigate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hashchange', onNavigate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = language === 'ar' ? 'دار | إدارة العقارات' : 'Dar | Property Workspace';
  }, [language]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(undefined), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function switchLanguage(next: Language) {
    setLanguage(next);
    try { localStorage.setItem('dar-language', next); } catch { /* The session choice still works. */ }
  }

  function commit(next: Workspace): boolean {
    try {
      const serialized = JSON.stringify(next);
      if (!parseWorkspace(serialized)) throw new Error('Invalid record');
      localStorage.setItem(storageKey, serialized);
      setWorkspace(next);
      setNotice({text: t('Changes saved.', 'تم حفظ التغييرات.'), error: false});
      return true;
    } catch {
      setNotice({text: t('The change could not be saved.', 'تعذّر حفظ التغيير.'), error: true});
      return false;
    }
  }

  function commitWithActivity(next: Workspace, item: Omit<Activity, 'id' | 'timestamp'>): boolean {
    const entry = {...item, id: recordId('activity'), timestamp: new Date().toISOString()};
    return commit({...next, activity: [entry, ...workspace.activity].slice(0, 50)});
  }

  function saveRecord(record: SaveRecord, action?: ActivityAction): boolean {
    let label: string;
    let labelAr: string;
    let exists: boolean;
    let next = workspace;
    switch (record.kind) {
      case 'property':
        exists = workspace.properties.some(item => item.id === record.value.id);
        label = record.value.name;
        labelAr = record.value.nameAr || label;
        next = {...workspace, properties: upsert(workspace.properties, record.value)};
        break;
      case 'lead':
        exists = workspace.leads.some(item => item.id === record.value.id);
        label = labelAr = record.value.name;
        next = {...workspace, leads: upsert(workspace.leads, record.value)};
        break;
      case 'viewing':
        if (hasViewingConflict(record.value, workspace.viewings)) return false;
        exists = workspace.viewings.some(item => item.id === record.value.id);
        label = labelAr = record.value.guest;
        next = {...workspace, viewings: upsert(workspace.viewings, record.value)};
        break;
      case 'payment':
        exists = workspace.payments.some(item => item.id === record.value.id);
        label = labelAr = record.value.tenant;
        next = {...workspace, payments: upsert(workspace.payments, record.value)};
        break;
    }
    return commitWithActivity(next, {entity: record.kind, action: action ?? (exists ? 'edited' : 'added'), label, labelAr});
  }

  function startLease(draft: LeaseDraft): LeaseError | 'save' | null {
    const result = createLease(workspace, draft, recordId('lease'));
    if ('error' in result) return result.error;
    const tenant = result.lease.tenant;
    if (!commitWithActivity(result.workspace, {entity: 'lease', action: 'added', label: tenant, labelAr: tenant})) return 'save';
    location.hash = 'leases';
    return null;
  }

  function endLease(id: string): boolean {
    const lease = workspace.leases.find(item => item.id === id);
    const next = closeLease(workspace, id);
    return !!(lease && next && commitWithActivity(next, {entity: 'lease', action: 'closed', label: lease.tenant, labelAr: lease.tenant}));
  }

  function openProposal(lead: Lead) {
    setProposalSelection(matchInquiry(lead, workspace.properties).map(item => item.unit.id));
    location.hash = 'proposals';
  }

  const action = route === 'properties' || route === 'overview'
    ? {kind: 'property' as const, title: t('Add property', 'إضافة عقار')}
    : route === 'inquiries' ? {kind: 'lead' as const, title: t('Add inquiry', 'إضافة طلب')}
    : route === 'schedule' ? {kind: 'viewing' as const, title: t('Schedule viewing', 'جدولة معاينة')}
    : route === 'finance' ? {kind: 'payment' as const, title: t('Record payment', 'تسجيل دفعة')} : null;

  return <div className="workspace-shell">
    <a className="skip-link" href="#workspace-content" onClick={event => {
      event.preventDefault();
      document.getElementById('workspace-content')?.focus();
    }}>{t('Skip to content', 'انتقل إلى المحتوى')}</a>
    <aside className="sidebar">
      <a className="sidebar-brand" href="#overview" aria-label={t('Dar overview', 'نظرة عامة على دار')}>
        <Brand name={t('Dar', 'دار')} />
        <small>{t('Property workspace', 'إدارة العقارات')}</small>
      </a>
      <nav aria-label={t('Workspace navigation', 'أقسام مساحة العمل')}>
        {routes.map(item => <a key={item.key} href={'#' + item.key} aria-current={route === item.key ? 'page' : undefined}>
          <Icon name={item.icon} /><span>{t(item.en, item.ar)}</span>
        </a>)}
      </nav>
      <div className="side-bottom"><a href="../"><Icon name="site" />{t('Public listings', 'واجهة عرض العقارات')}</a>
        <div className="workspace-profile"><span className="avatar" aria-hidden="true">{t('SA', 'ش')}</span><span><strong>{t('Shadi Ayoub', 'شادي أيوب')}</strong><small>{t('Demo workspace', 'مساحة عرض تجريبية')}</small></span></div>
      </div>
    </aside>
    <div className="workspace-main">
      <header className="topbar">
        <span className="topbar-context"><a href="#overview">{t('Workspace', 'مساحة العمل')}</a><span aria-hidden="true">/</span><strong>{t(current.en, current.ar)}</strong></span>
        <div className="topbar-tools">
          <span className="topbar-date"><Icon name="calendar" /> {ui.fullDate(dateKey())}</span>
          <div className="segment language-switch" role="group" aria-label={t('Language', 'اللغة')}>
            <button type="button" onClick={() => switchLanguage('ar')} aria-pressed={language === 'ar'} lang="ar">عربي</button>
            <button type="button" onClick={() => switchLanguage('en')} aria-pressed={language === 'en'} lang="en">EN</button>
          </div>
        </div>
      </header>
      <main className="content" id="workspace-content" tabIndex={-1}>
        <div className="page-heading">
          <h1>{t(current.en, current.ar)}</h1>
          {action && <button className="button primary page-action" type="button" onClick={() => setEditor({kind: action.kind})}><Icon name="add" />{action.title}</button>}
          {route === 'leases' && <button className="button primary page-action" type="button" onClick={() => setLeaseEditor({})}><Icon name="add" />{t('Create lease', 'إنشاء عقد')}</button>}
        </div>
        {route === 'overview' && <Dashboard workspace={workspace} city={city} setCity={setCity} ui={ui} />}
        {route === 'properties' && <Portfolio workspace={workspace} ui={ui} edit={setEditor} />}
        {route === 'inquiries' && <Inquiries workspace={workspace} ui={ui} edit={setEditor} move={value => saveRecord({kind: 'lead', value}, 'stage')}
          offer={openProposal} convert={lead => setLeaseEditor({lead})} />}
        {route === 'schedule' && <Schedule workspace={workspace} ui={ui} edit={setEditor} update={value => saveRecord({kind: 'viewing', value}, 'viewing')} />}
        {route === 'leases' && <Leases workspace={workspace} ui={ui} end={endLease} />}
        {route === 'finance' && <Finance workspace={workspace} city={city} setCity={setCity} ui={ui} edit={setEditor} markPaid={value => saveRecord({kind: 'payment', value}, 'payment')} />}
        {route === 'proposals' && <ProposalBuilder workspace={workspace} ui={ui} preselected={proposalSelection} />}
        {route === 'simulator' && <Simulator key={city} workspace={workspace} city={city} setCity={setCity} ui={ui} />}
        {route === 'intelligence' && <Intelligence workspace={workspace} ui={ui} edit={setEditor} offer={openProposal} />}
        {route === 'settings' && <Settings workspace={workspace} ui={ui} setLanguage={switchLanguage} replace={commit} />}
        <footer className="workspace-footer"><span>{t('Dar · Property workspace', 'دار · إدارة العقارات')}</span><span>{t('Sample records · Stored on this device', 'سجلات تجريبية · الحفظ على هذا الجهاز')}</span><a className="mobile-listings-link" href="../">{t('Public listings', 'واجهة عرض العقارات')}</a></footer>
      </main>
    </div>
    {editor && <Editor editor={editor} workspace={workspace} ui={ui} close={() => setEditor(undefined)} save={saveRecord} />}
    {leaseEditor && <LeaseEditor workspace={workspace} ui={ui} lead={leaseEditor.lead} close={() => setLeaseEditor(undefined)} create={startLease} />}
    {notice && <div className={'toast' + (notice.error ? ' error' : '')} role={notice.error ? 'alert' : 'status'}>{notice.text}</div>}
  </div>;
}

function Root() {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return hash.startsWith('#offer/') ? <ClientRoom key={hash} token={hash.slice(7)} /> : <App />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
