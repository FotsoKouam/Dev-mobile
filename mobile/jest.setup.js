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

jest.mock('expo-sqlite', () => require('./jest/expo-sqlite-mock'));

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

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => {
  const { useRef } = require('react');
  const { View, Text } = require('react-native');
  const shared = (value) => ({ value, get() { return this.value; }, set(next) { this.value = next; } });
  return {
    __esModule: true,
    default: { View, Text },
    useSharedValue: (initial) => useRef(shared(initial)).current,
    useAnimatedStyle: (style) => style(),
  };
});

jest.mock(
  'expo-sharing',
  () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => {}) }),
  { virtual: true },
);
