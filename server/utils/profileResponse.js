function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function firstText(...values) {
  return values.map(text).find(Boolean) || '';
}

export function sameDepartment(first, second) {
  const firstDepartment = text(first);
  const secondDepartment = text(second);
  return Boolean(firstDepartment && secondDepartment && firstDepartment === secondDepartment);
}

export function profileResponse(user, { student, teacher, assignedSubjects = [], attendance } = {}) {
  const id = user._id || user.id;
  const fullName = user.fullName || student?.name || teacher?.name || user.name || '';
  const photoUrl = user.profilePhotoFileId
    ? `/api/files/profile-photo/${id}`
    : null;
  const parsedDateOfBirth = user.dateOfBirth ? new Date(user.dateOfBirth) : null;
  const dateOfBirth = parsedDateOfBirth && Number.isFinite(parsedDateOfBirth.getTime())
    ? parsedDateOfBirth.toISOString().slice(0, 10)
    : null;

  return {
    _id: id,
    id,
    fullName,
    name: fullName,
    email: user.email || student?.email || teacher?.email || '',
    role: user.role,
    department: firstText(user.department, student?.department, teacher?.department),
    class: firstText(user.class, student?.class),
    semester: user.semester ?? student?.semester ?? null,
    rollNumber: user.rollNumber || student?.rollNumber || '',
    teacherId: teacher?.employeeId || '',
    mobile: user.mobileNumber || '',
    parentMobile: user.parentMobileNumber || '',
    village: user.villageName || '',
    address: user.address || '',
    dob: dateOfBirth,
    gender: user.gender || '',
    bloodGroup: user.bloodGroup || '',
    designation: user.designation || '',
    qualification: user.qualification || '',
    specialization: user.specialization || '',
    experience: user.experienceYears ?? 0,
    cabinLocation: user.cabinLocation || '',
    officeHours: user.officeHours || '',
    assignedSubjects,
    hasProfilePhoto: Boolean(user.profilePhotoFileId),
    profilePhotoUrl: photoUrl,
    profilePhoto: photoUrl,
    hasIdCard: Boolean(user.idCardFileId),
    mobileNumber: user.mobileNumber || '',
    parentMobileNumber: user.parentMobileNumber || '',
    villageName: user.villageName || '',
    dateOfBirth,
    experienceYears: user.experienceYears ?? 0,
    accountStatus: user.accountStatus || 'approved',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    ...(attendance === undefined ? {} : { attendance }),
  };
}
