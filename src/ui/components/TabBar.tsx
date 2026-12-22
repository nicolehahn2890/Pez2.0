import { text } from '../../i18n';
import { TABS, type Tab } from '../state/ui';
import { TabIcon } from './TabIcon';

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav className="tabbar" aria-label={text.app.nav}>
      {TABS.map((t) => (
        <button key={t} type="button" className="tab" aria-current={tab === t ? 'page' : undefined} onClick={() => onChange(t)}>
          <TabIcon tab={t} />
          {text.tabs[t]}
        </button>
      ))}
    </nav>
  );
}
