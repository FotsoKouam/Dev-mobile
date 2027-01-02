import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useStorageUsed } from '../../features/profile/use-storage-used';

let mockTotal = 0;
let mockFocus: () => void = () => {};
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = require('react');
    mockFocus = effect;
    useEffect(() => effect(), [effect]);
  },
}));
jest.mock('../../offline/documents-cache', () => ({ downloadedBytes: async () => mockTotal }));
jest.mock('../../offline/db', () => ({ currentDb: async () => ({ db: {} }), __closeAllForTests: async () => {} }));

function Probe() {
  return <Text testID="bytes">{useStorageUsed()}</Text>;
}

it('relit la place occupée à chaque retour sur la page', async () => {
  await render(<Probe />);
  expect(screen.getByTestId('bytes').props.children).toBe(0);
  mockTotal = 722_000;
  mockFocus();
  await waitFor(() => expect(screen.getByTestId('bytes').props.children).toBe(722_000));
});
