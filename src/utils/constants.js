// Must match the backend (src/config/constants.js)
export const ROLES = { ADMIN: 'admin', DEPARTMENT: 'department', STUDENT: 'student', STAFF: 'staff' };

export const ROLE_LABELS = {
  admin: 'Administrator',
  department: 'Department',
  student: 'Student',
  staff: 'Staff',
};

export const STAFF_TYPE_LABELS = { lecturer: 'Lecturer', admin_staff: 'Admin staff' };

export const STATUS = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
};

export const STATUS_ORDER = Object.values(STATUS);

export const REJECT_REASONS = [
  'Duplicate complaint',
  'Not enough information',
  "Outside the university's scope",
  'Other',
];

export const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'A number', test: (p) => /\d/.test(p) },
  { label: 'A symbol', test: (p) => /[^A-Za-z0-9]/.test(p) },
];
