// Données simulées des paramètres (aucune API correspondante pour l'instant).
export const mockStorageUsage = '115 Mo / 2 Go';

export type NotificationKey = 'newAnswers' | 'newDocuments' | 'reminders' | 'studentLife' | 'admin';

export const mockNotificationPrefs: Record<NotificationKey, boolean> = {
  newAnswers: true,
  newDocuments: true,
  reminders: false,
  studentLife: false,
  admin: false,
};
