import PageLayout from '../../../shared/components/PageLayout';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import ShiftLogs from '../../shifts/views/ShiftLogs';
import TerminalList from './TerminalList';

type Section = 'terminals' | 'shifts';

const TABS: { section: Section; label: string }[] = [
  { section: 'terminals', label: 'Terminals' },
  { section: 'shifts', label: 'Shift Logs' },
];

/** The terminals and the shifts on them. A chosen branch stays chosen when the tab changes. */
const Terminals: React.FC = () => {
  const [active, setActive] = useUrlSection<Section>('section', 'terminals', (v) => (v === 'shifts' ? v : null));
  return (
    <PageLayout title="Terminals">
      <div className="mb-6 inline-flex flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1">
        {TABS.map(({ section, label }) => (
          <button
            key={section}
            type="button"
            aria-pressed={active === section}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              active === section ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
            }`}
            onClick={() => setActive(section)}
          >
            {label}
          </button>
        ))}
      </div>
      {active === 'shifts' ? <ShiftLogs /> : <TerminalList />}
    </PageLayout>
  );
};

export default Terminals;
