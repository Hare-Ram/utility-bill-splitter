export const STORAGE_KEY = 'utility-bill-users';
export const MAX_APPLIANCE_USERS = 20;
export const MAX_USERNAME_LENGTH = 50;

export const DEFAULT_USERS = [
  { id: 0, name: 'First', units: '' },
  { id: 1, name: 'Second', units: '' },
  { id: 2, name: 'Third', units: '' },
];

const defaultNames = [
  'First',
  'Second',
  'Third',
  'Fourth',
  'Fifth',
  'Sixth',
  'Seventh',
  'Eighth',
  'Ninth',
  'Tenth',
];

export const getNextUserName = (namesInUse) => {
  const inUse = new Set(namesInUse);
  return defaultNames.find((name) => !inUse.has(name)) || `User ${namesInUse.length + 1}`;
};

export const loadLocalUsers = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_USERS;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_USERS;
  } catch (error) {
    return DEFAULT_USERS;
  }
};

export const saveLocalUsers = (users) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  } catch (error) {
    // Ignore storage quota or private-mode errors
  }
};

export const sanitizeApplianceUsers = (users) =>
  (users || []).map((user) => ({
    id: user.id,
    name: String(user.name || '').trim(),
  }));

export const mergeSavedUsersWithReadings = (savedUsers, currentUsers = []) => {
  const readingsById = new Map(currentUsers.map((user) => [user.id, user.units]));
  return savedUsers.map((user) => ({
    id: user.id,
    name: user.name,
    units: readingsById.has(user.id) ? readingsById.get(user.id) : '',
  }));
};
