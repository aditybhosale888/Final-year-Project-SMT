export const DEPARTMENTS = Object.freeze([
  'AIML',
  'Computer Engineering',
  'Information Technology',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Electronics and Telecommunication',
]);

export const SEMESTERS_BY_CLASS = Object.freeze({
  '1st Year': Object.freeze([1, 2]),
  '2nd Year': Object.freeze([3, 4]),
  '3rd Year': Object.freeze([5, 6]),
});

export function isSemesterForClass(className, semester) {
  const semesterNumber = Number(semester);
  return Number.isInteger(semesterNumber) &&
    SEMESTERS_BY_CLASS[className]?.includes(semesterNumber) === true;
}

export const SESSION_TYPES = Object.freeze([
  'Theory',
  'Practical',
  'Seminar / Project',
]);
