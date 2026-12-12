import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { loadUserSettings, saveUserSettings } from './userSettingsService';
import { mergeSavedUsersWithReadings, sanitizeApplianceUsers } from '../utils/userHelpers';

jest.mock('../firebase', () => ({
  auth: { currentUser: null },
  googleProvider: {},
  db: { __mockDb: true },
}));

jest.mock('firebase/auth', () => ({
  signInWithPopup: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db, collection, id) => ({ path: `${collection}/${id}` })),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'MOCK_SERVER_TIMESTAMP'),
}));

describe('userSettingsService & userHelpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('sanitizeApplianceUsers trims names and strips unit readings', () => {
    const result = sanitizeApplianceUsers([
      { id: 0, name: '  Alice  ', units: '120' },
      { id: 1, name: 'Bob', units: 45 },
    ]);

    expect(result).toEqual([
      { id: 0, name: 'Alice' },
      { id: 1, name: 'Bob' },
    ]);
  });

  test('mergeSavedUsersWithReadings preserves current readings for matching ids', () => {
    const saved = [
      { id: 0, name: 'Alice' },
      { id: 2, name: 'Charlie' },
    ];
    const current = [
      { id: 0, name: 'First', units: '80' },
      { id: 1, name: 'Second', units: '50' },
    ];

    expect(mergeSavedUsersWithReadings(saved, current)).toEqual([
      { id: 0, name: 'Alice', units: '80' },
      { id: 2, name: 'Charlie', units: '' },
    ]);
  });

  test('loadUserSettings returns null when uid missing or doc does not exist', async () => {
    expect(await loadUserSettings(null)).toBeNull();

    getDoc.mockResolvedValueOnce({ exists: () => false });
    expect(await loadUserSettings('user-123')).toBeNull();
    expect(doc).toHaveBeenCalledWith({ __mockDb: true }, 'users', 'user-123');
  });

  test('loadUserSettings returns applianceUsers when document exists', async () => {
    const savedList = [
      { id: 0, name: 'Alice' },
      { id: 1, name: 'Bob' },
    ];
    getDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ applianceUsers: savedList }),
    });

    const result = await loadUserSettings('user-123');
    expect(result).toEqual(savedList);
  });

  test('saveUserSettings creates document with serverTimestamp createdAt when new', async () => {
    getDoc.mockResolvedValueOnce({ exists: () => false });
    setDoc.mockResolvedValueOnce();

    const saved = await saveUserSettings('user-123', [
      { id: 0, name: ' Alice ', units: '10' },
      { id: 1, name: 'Bob', units: '' },
    ]);

    expect(saved).toEqual([
      { id: 0, name: 'Alice' },
      { id: 1, name: 'Bob' },
    ]);
    expect(serverTimestamp).toHaveBeenCalledTimes(2);
    expect(setDoc).toHaveBeenCalledWith(
      { path: 'users/user-123' },
      {
        uid: 'user-123',
        applianceUsers: [
          { id: 0, name: 'Alice' },
          { id: 1, name: 'Bob' },
        ],
        createdAt: 'MOCK_SERVER_TIMESTAMP',
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      }
    );
  });

  test('saveUserSettings preserves existing createdAt on update', async () => {
    const existingTimestamp = { seconds: 1700000000, nanoseconds: 0 };
    getDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ createdAt: existingTimestamp }),
    });
    setDoc.mockResolvedValueOnce();

    await saveUserSettings('user-123', [{ id: 0, name: 'Alice', units: '55' }]);

    expect(setDoc).toHaveBeenCalledWith(
      { path: 'users/user-123' },
      {
        uid: 'user-123',
        applianceUsers: [{ id: 0, name: 'Alice' }],
        createdAt: existingTimestamp,
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      }
    );
  });

  test('saveUserSettings rejects unauthenticated or invalid inputs', async () => {
    await expect(saveUserSettings('', [{ id: 0, name: 'Alice' }])).rejects.toThrow(
      'signed in with Google'
    );
    await expect(saveUserSettings('user-123', [])).rejects.toThrow('At least one username');
    await expect(saveUserSettings('user-123', [{ id: 0, name: '   ' }])).rejects.toThrow(
      'between 1 and 50 characters'
    );
  });
});
