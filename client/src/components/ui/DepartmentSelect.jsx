import { DEPARTMENTS } from '../../constants/academics.js';

export default function DepartmentSelect({
  value,
  onChange,
  className = 'ios-input',
  ...props
}) {
  return (
    <select
      {...props}
      required
      value={value}
      onChange={onChange}
      className={className}
    >
      {DEPARTMENTS.map((department) => (
        <option key={department} value={department}>
          {department}
        </option>
      ))}
    </select>
  );
}
