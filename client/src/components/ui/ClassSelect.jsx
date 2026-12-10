import { CLASSES } from '../../constants/academics.js';

const COMPUTER_CLASSES = CLASSES;

export default function ClassSelect({
  value,
  onChange,
  required = false,
  includeAll = false,
  className = 'ios-input',
  ...props
}) {
  return (
    <select
      {...props}
      required={required}
      value={value}
      onChange={onChange}
      className={className}
    >
      <option value="">{includeAll ? 'All' : 'Select year'}</option>
      {COMPUTER_CLASSES.map((computerClass) => (
        <option key={computerClass} value={computerClass}>
          {computerClass}
        </option>
      ))}
    </select>
  );
}

export { COMPUTER_CLASSES };
