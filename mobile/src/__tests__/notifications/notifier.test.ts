import { AppState } from 'react-native';
import {
  ensureNotificationPermission,
  notifyAnswerReady,
  notifyDocumentsAdded,
  resetNotificationsModuleForTests,
} from '../../notifications/notifier';
import { destinationFor } from '../../notifications/use-notifications';
import { saveNotificationPreferences } from '../../features/profile/notification-preferences';

const mockModule = {
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('id'),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  AndroidImportance: { DEFAULT: 3 },
};
jest.mock('expo-notifications', () => mockModule, { virtual: true });

const allOn = { answers: true, documents: true, reminders: false, studentLife: false, admin: false };

describe('notifications locales', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    resetNotificationsModuleForTests();
    mockModule.getPermissionsAsync.mockResolvedValue({ granted: true });
    await saveNotificationPreferences(allOn);
    (AppState as { currentState: string }).currentState = 'background';
  });

  it('notifie une réponse reçue quand l’appli n’est pas à l’écran, sans son contenu', async () => {
    await notifyAnswerReady('conv-1');
    expect(mockModule.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    const { content, trigger } = mockModule.scheduleNotificationAsync.mock.calls[0][0];
    expect(trigger).toBeNull();
    expect(content.data).toEqual({ kind: 'answer', conversationId: 'conv-1' });
    expect(content.title).toBe('Nouvelle réponse');
  });

  it('ne notifie pas une réponse quand l’appli est ouverte', async () => {
    (AppState as { currentState: string }).currentState = 'active';
    await notifyAnswerReady('conv-1');
    expect(mockModule.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('respecte les réglages désactivés', async () => {
    await saveNotificationPreferences({ ...allOn, answers: false, documents: false });
    await notifyAnswerReady('conv-1');
    await notifyDocumentsAdded(2);
    expect(mockModule.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('notifie les nouveaux documents avec le bon nombre', async () => {
    await notifyDocumentsAdded(3);
    expect(mockModule.scheduleNotificationAsync.mock.calls[0][0].content.body).toBe('3 nouveaux documents sont disponibles.');
    await notifyDocumentsAdded(0);
    expect(mockModule.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('ne fait rien sans autorisation du téléphone', async () => {
    mockModule.getPermissionsAsync.mockResolvedValue({ granted: false });
    await notifyDocumentsAdded(1);
    expect(mockModule.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('demande l’autorisation seulement si elle n’est pas déjà accordée', async () => {
    expect(await ensureNotificationPermission()).toBe(true);
    expect(mockModule.requestPermissionsAsync).not.toHaveBeenCalled();
    mockModule.getPermissionsAsync.mockResolvedValue({ granted: false });
    mockModule.requestPermissionsAsync.mockResolvedValue({ granted: true });
    expect(await ensureNotificationPermission()).toBe(true);
    expect(mockModule.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });
});

describe('destinationFor', () => {
  it('mène à la conversation ou à la liste des documents', () => {
    expect(destinationFor({ kind: 'answer', conversationId: 'c9' })).toBe('/chat/c9');
    expect(destinationFor({ kind: 'documents' })).toBe('/documents');
    expect(destinationFor({ kind: 'autre' })).toBeNull();
    expect(destinationFor(undefined)).toBeNull();
  });
});
