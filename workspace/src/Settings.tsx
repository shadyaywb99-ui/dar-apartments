import {useState} from 'react';
import type {ChangeEvent} from 'react';
import {dateKey, downloadFile, parseWorkspace, seedWorkspace} from './domain';
import type {Workspace} from './domain';
import type {Language, UI} from './locale';
import {Dialog, Icon, Panel} from './ui';

export function Settings({workspace, ui, setLanguage, replace}: {
  workspace: Workspace; ui: UI; setLanguage: (lang: Language) => void; replace: (next: Workspace) => boolean;
}) {
  const {t} = ui;
  const [pending, setPending] = useState<{kind: 'restore' | 'reset'; workspace: Workspace}>();
  const [error, setError] = useState('');
  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setError('');
    try {
      const parsed = file.size < 2_000_000 ? parseWorkspace(await file.text()) : null;
      if (!parsed) throw new Error('Invalid backup');
      setPending({kind: 'restore', workspace: parsed});
    } catch {
      setError(t('Choose a valid Dar JSON backup under 2 MB.', 'اختر نسخة دار الاحتياطية بصيغة JSON وبحجم أقل من ٢ ميغابايت.'));
    }
  }
  return <div className="settings-grid">
    <Panel title={t('Workspace language', 'لغة مساحة العمل')}>
      <div className="segment" role="group" aria-label={t('Language', 'اللغة')}>
        <button type="button" onClick={() => setLanguage('ar')} aria-pressed={ui.language === 'ar'} lang="ar">العربية</button>
        <button type="button" onClick={() => setLanguage('en')} aria-pressed={ui.language === 'en'} lang="en">English</button>
      </div>
    </Panel>
    <Panel title={t('Data and backups', 'البيانات والنسخ الاحتياطية')}>
      <p className="panel-subtitle">{t('This demo saves changes in your current browser. Download a backup before clearing browser data or switching devices.', 'تحفظ هذه النسخة التجريبية التغييرات في متصفحك الحالي. نزّل نسخة احتياطية قبل مسح بيانات المتصفح أو تبديل الجهاز.')}</p>
      <div className="row-actions">
        <button type="button" className="button" onClick={() => downloadFile('dar-backup-' + dateKey() + '.json', JSON.stringify(workspace, null, 2), 'application/json')}><Icon name="export" /> {t('Download backup', 'تنزيل نسخة احتياطية')}</button>
        <label className="button file-button">{t('Import backup', 'استيراد نسخة')}<input type="file" accept=".json,application/json" onChange={event => void readBackup(event)} /></label>
        <button type="button" className="button" onClick={() => {setError(''); setPending({kind: 'reset', workspace: seedWorkspace()});}}>{t('Restore demo data', 'استعادة بيانات العرض')}</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </Panel>
    {pending && <Dialog title={t('Replace workspace data?', 'استبدال بيانات مساحة العمل؟')} close={() => setPending(undefined)} ui={ui}>
      <div className="confirmation"><p>{pending.kind === 'restore'
        ? t('The imported backup will replace the records in this browser.', 'ستستبدل النسخة المستوردة السجلات في هذا المتصفح.')
        : t('The original demo records will replace the records in this browser.', 'ستستبدل بيانات العرض الأصلية السجلات في هذا المتصفح.')}</p>
        <div className="dialog-actions">
          <button type="button" className="button" onClick={() => setPending(undefined)}>{t('Cancel', 'إلغاء')}</button>
          <button type="button" className="button danger" onClick={() => {
            if (!replace(pending.workspace)) setError(t('Unable to save in this browser.', 'تعذّر الحفظ في هذا المتصفح.'));
            setPending(undefined);
          }}>{t('Replace data', 'استبدال البيانات')}</button>
        </div>
      </div>
    </Dialog>}
  </div>;
}
