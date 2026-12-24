// Données simulées du profil (personne fictive). Le rôle n'est pas renvoyé par le backend.
export const mockProfile = {
  name: 'Camille Martin',
  role: 'Étudiant',
  className: 'Terminale S',
};

export const mockStorageUsage = '115 Mo / 2 Go';

export type NotificationKey = 'newAnswers' | 'newDocuments' | 'reminders' | 'studentLife' | 'admin';

export const mockNotificationPrefs: Record<NotificationKey, boolean> = {
  newAnswers: true,
  newDocuments: true,
  reminders: false,
  studentLife: false,
  admin: false,
};
