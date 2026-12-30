import { act, renderHook } from '@testing-library/react-native';
import { useSearch } from '../../features/search/use-search';
import * as api from '../../services/search';
import * as netStatus from '../../hooks/use-network-status';
import { ApiError } from '../../services/http';
import * as SecureStore from 'expo-secure-store';
import { __closeAllForTests } from '../../offline/db';

jest.mock('../../services/search', () => ({ ...jest.requireActual('../../services/search'), searchPassages: jest.fn() }));
jest.mock('../../hooks/use-network-status');
jest.mock('../../hooks/use-session-expired', () => ({ useSessionExpired: () => jest.fn() }));

const searchMock = api.searchPassages as jest.Mock;
const onlineMock = netStatus.useIsOnline as jest.Mock;
const passage = { chunkId: 'c1', documentId: 'd1', documentName: 'Cours.pdf', spaceId: 's', spaceName: 'Algo', page: 1, content: 'x' };

beforeEach(async () => {
  searchMock.mockReset();
  onlineMock.mockReturnValue(true);
  await SecureStore.setItemAsync('userId', 'hook-user');
  await SecureStore.setItemAsync('userEmail', 'hook@example.test');
});
afterEach(async () => {
  await __closeAllForTests();
});

describe('useSearch', () => {
  it('moins de 3 caractères : aucun appel', async () => {
    const { result } = await renderHook(() => useSearch());
    await act(async () => result.current.setQuery('ab'));
    await act(async () => result.current.submit());
    expect(searchMock).not.toHaveBeenCalled();
    expect(result.current.searched).toBe(false);
  });

  it('en ligne : interroge le serveur', async () => {
    searchMock.mockResolvedValue([passage]);
    const { result } = await renderHook(() => useSearch());
    await act(async () => result.current.setQuery('graphe'));
    await act(async () => result.current.submit());
    expect(searchMock).toHaveBeenCalledWith('graphe');
    expect(result.current.results).toEqual([passage]);
    expect(result.current.searched).toBe(true);
  });

  it('hors ligne : aucun appel réseau, recherche locale', async () => {
    onlineMock.mockReturnValue(false);
    const { result } = await renderHook(() => useSearch());
    await act(async () => result.current.setQuery('graphe'));
    await act(async () => result.current.submit());
    expect(searchMock).not.toHaveBeenCalled();
    expect(result.current.searched).toBe(true);
    expect(result.current.results).toEqual([]);
  });

  it('erreur réseau : message et pas de faux « aucun résultat »', async () => {
    searchMock.mockRejectedValue(new ApiError('network'));
    const { result } = await renderHook(() => useSearch());
    await act(async () => result.current.setQuery('graphe'));
    await act(async () => result.current.submit());
    expect(result.current.errorMessage).toBeTruthy();
    expect(result.current.searched).toBe(false);
  });
});
