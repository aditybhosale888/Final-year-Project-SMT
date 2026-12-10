import { SEMESTERS_BY_CLASS } from '../../constants/academics.js';

export default function SemesterSelect({
  selectedClass,
  value,
  onChange,
  required = false,
  className = 'ios-input',
  ...props
}) {
  const semesters = SEMESTERS_BY_CLASS[selectedClass] || [];

  return (
    <select
      {...props}
      disabled={!selectedClass || semesters.length === 0}
      required={required}
      value={value}
      onChange={onChange}
      className={className}
    >
      <option value="">{selectedClass ? 'Select semester' : 'Select class first'}</option>
      {semesters.map((semester) => (
        <option key={semester} value={semester}>
          Semester {semester}
        </option>
      ))}
    </select>
  );
}
