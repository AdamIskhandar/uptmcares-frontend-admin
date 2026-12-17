// Every backend endpoint the web app uses, grouped by resource.
// Each function returns the response body: { success, message, data, meta }.
import client from './client';

const body = (p) => p.then((res) => res.data);
// Drop empty filters so the URL stays clean (?status=&search= becomes nothing)
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));

export const authApi = {
  login: (email, password) => body(client.post('/auth/login', { email, password })),
  me: () => body(client.get('/auth/me')),
  updateMe: (data) => body(client.put('/auth/me', data)),
  changePassword: (currentPassword, newPassword) =>
    body(client.put('/auth/change-password', { currentPassword, newPassword })),
  forgotPassword: (email) => body(client.post('/auth/forgot-password', { email })),
  resetPassword: (token, password) => body(client.post(`/auth/reset-password/${token}`, { password })),
};

export const dashboardApi = {
  admin: () => body(client.get('/dashboard/admin')),
  department: () => body(client.get('/dashboard/department')),
};

export const complaintApi = {
  list: (params) => body(client.get('/complaints', { params: clean(params) })),
  get: (id) => body(client.get(`/complaints/${id}`)),
  categorize: (id, category) => body(client.patch(`/complaints/${id}/categorize`, { category })),
  assign: (id, department, remark) => body(client.patch(`/complaints/${id}/assign`, clean({ department, remark }))),
  transfer: (id, department, reason) => body(client.patch(`/complaints/${id}/transfer`, { department, reason })),
  setStatus: (id, status, remark) => body(client.patch(`/complaints/${id}/status`, clean({ status, remark }))),
  // Mark as resolved: note and proof files are both optional (up to 3 JPG/PNG/WEBP/PDF)
  resolve: (id, note, files = []) => {
    const form = new FormData();
    if (note) form.append('note', note);
    files.forEach((f) => form.append('proof', f));
    return body(client.patch(`/complaints/${id}/resolve`, form, { timeout: 60000 }));
  },
  respond: (id, message) => body(client.post(`/complaints/${id}/responses`, { message })),
  // Department staff: take a complaint, give it back, or (person in charge / admin) give it to someone
  claim: (id) => body(client.patch(`/complaints/${id}/claim`)),
  release: (id) => body(client.patch(`/complaints/${id}/release`)),
  setHandler: (id, user) => body(client.patch(`/complaints/${id}/handler`, { user })),
  reject: (id, reason, note) => body(client.patch(`/complaints/${id}/reject`, { reason, note })),
};

export const userApi = {
  list: (params) => body(client.get('/users', { params: clean(params) })),
  create: (data) => body(client.post('/users', clean(data))),
  update: (id, data) => body(client.put(`/users/${id}`, data)),
  setStatus: (id, isActive) => body(client.patch(`/users/${id}/status`, { isActive })),
};

// "My team": only for a department's person in charge
export const teamApi = {
  list: () => body(client.get('/team')),
  add: (data) => body(client.post('/team', clean(data))),
  update: (id, data) => body(client.put(`/team/${id}`, data)),
  resetPassword: (id) => body(client.post(`/team/${id}/reset-password`)),
  setStatus: (id, isActive) => body(client.patch(`/team/${id}/status`, { isActive })),
};

export const departmentApi = {
  list: (includeInactive = false) => body(client.get('/departments', { params: includeInactive ? { includeInactive: true } : {} })),
  create: (data) => body(client.post('/departments', data)),
  update: (id, data) => body(client.put(`/departments/${id}`, data)),
  setStatus: (id, isActive) => body(client.patch(`/departments/${id}/status`, { isActive })),
};

export const categoryApi = {
  list: (includeInactive = false) => body(client.get('/categories', { params: includeInactive ? { includeInactive: true } : {} })),
  create: (data) => body(client.post('/categories', data)),
  update: (id, data) => body(client.put(`/categories/${id}`, data)),
  setStatus: (id, isActive) => body(client.patch(`/categories/${id}/status`, { isActive })),
};

export const notificationApi = {
  list: (params) => body(client.get('/notifications', { params: clean(params) })),
  markRead: (id) => body(client.patch(`/notifications/${id}/read`)),
  markAllRead: () => body(client.patch('/notifications/read-all')),
  remove: (id) => body(client.delete(`/notifications/${id}`)),
  clearRead: () => body(client.delete('/notifications/read')),
};

export const reportApi = {
  summary: (params) => body(client.get('/reports/summary', { params: clean(params) })),
  // Downloads the PDF or Excel file and saves it in the browser
  export: async (format, params) => {
    const res = await client.get('/reports/export', { params: clean({ ...params, format }), responseType: 'blob' });
    const disposition = res.headers['content-disposition'] || '';
    const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] || `uptmcares-report.${format}`;
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
