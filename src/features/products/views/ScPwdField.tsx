import Select from '../../../shared/components/Select';
import type { ScPwdSetting } from '../models/scPwd';

interface ScPwdFieldProps {
  value: ScPwdSetting;
  onChange: (value: ScPwdSetting) => void;
  /** Where "same as" points, and whether that is covered; missing = there is nothing above to follow. */
  inherit?: { from: string; covered: boolean };
}

type Option = 'inherit' | 'yes' | 'no';

const ScPwdField: React.FC<ScPwdFieldProps> = ({ value, onChange, inherit }) => {
  const options: { value: Option; label: string }[] = [
    ...(inherit ? [{ value: 'inherit' as const, label: `Same as ${inherit.from} (${inherit.covered ? 'covered' : 'not covered'})` }] : []),
    { value: 'yes', label: 'Covered' },
    { value: 'no', label: 'Not covered' },
  ];
  const selected: Option = value === null ? (inherit ? 'inherit' : 'no') : value ? 'yes' : 'no';
  return (
    <div>
      <label className="block text-sm text-ink-secondary">Senior citizen / PWD discount</label>
      <Select
        value={selected}
        onChange={(v) => onChange(v === 'inherit' ? null : v === 'yes')}
        options={options}
        className="mt-1 w-full"
      />
      <p className="mt-1.5 text-xs text-ink-muted">
        Covered items are sold without VAT and with 20% off: meals, medicine, transport, admission and funeral services. Leave groceries
        out; the law gives them a separate 5% discount.
      </p>
    </div>
  );
};

export default ScPwdField;
