/* global jest */
// Mocks globaux des modules natifs utilisés par l'app (aucun appel réseau ni stockage réel en test).
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (k) => (store.has(k) ? store.get(k) : null)),
    setItemAsync: jest.fn(async (k, v) => {
      store.set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k) => {
      store.delete(k);
    }),
    __reset: () => store.clear(),
  };
});

// SQLite réel (sql.js) à la place du module natif.
jest.mock('expo-sqlite', () => require('./jest/expo-sqlite-mock'));

// Stockage clé-valeur non sensible d'expo-sqlite (apparence) : en mémoire.
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map();
  const Storage = {
    getItem: jest.fn(async (k) => (store.has(k) ? store.get(k) : null)),
    setItem: jest.fn(async (k, v) => {
      store.set(k, v);
    }),
    removeItem: jest.fn(async (k) => {
      store.delete(k);
    }),
    __reset: () => store.clear(),
  };
  return { __esModule: true, default: Storage };
});

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Routeur simulé : les tests vérifient les navigations via `require('expo-router').router`.
jest.mock('expo-router', () => {
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    setParams: jest.fn(),
    canGoBack: jest.fn(() => true),
  };
  return {
    router,
    useRouter: () => router,
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (effect) => {
      const React = require('react');
      React.useEffect(() => effect(), [effect]);
    },
  };
});

beforeEach(async () => {
  await require('./src/offline/db').__closeAllForTests();
  require('expo-sqlite').__reset();
  require('./src/offline/sync').resetOfflineEngine();
  jest.clearAllMocks();
  require('expo-secure-store').__reset();
  require('./src/i18n').__resetLanguageForTests();
  require('expo-sqlite/kv-store').default.__reset();
  require('./src/theme/theme').__resetThemeForTests();
  const NetInfo = require('@react-native-community/netinfo');
  NetInfo.useNetInfo.mockReturnValue({ isConnected: true, isInternetReachable: true });
});

// Reanimated / Worklets n'ont pas de runtime natif sous Jest.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Module de partage de fichiers (ouverture d'un document téléchargé).
jest.mock(
  'expo-sharing',
  () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => {}) }),
  { virtual: true },
);
