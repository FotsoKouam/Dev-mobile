import { renderHook, waitFor } from '@testing-library/react-native';
import NetInfo from '@react-native-community/netinfo';
import { router } from 'expo-router';
import { useConversations } from '../../features/conversations/use-conversations';
import { fr } from '../../i18n/fr';
import * as api from '../../services/conversations';
import { ApiError } from '../../services/http';

jest.mock('../../services/conversations');
const mocked = jest.mocked(api);

describe('useConversations', () => {
  it('succès : charge la première page', async () => {
    mocked.listConversations.mockResolvedValue({
      items: [{ id: 'c1', title: 'Matrices', updatedAt: '2025-01-01T00:00:00Z' }],
      total: 1,
    });
    const { result } = await renderHook(() => useConversations());
    await waitFor(() => expect(result.current.conversations).toHaveLength(1));
    expect(mocked.listConversations).toHaveBeenCalledWith(1, 50);
    expect(result.current.errorMessage).toBeNull();
  });

  it('401 : session effacée et retour à /login', async () => {
    mocked.listConversations.mockRejectedValue(new ApiError('unauthorized', 401));
    await renderHook(() => useConversations());
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/login', params: { reason: 'expired' } }),
    );
  });

  it.each([
    [new ApiError('forbidden', 403), fr.chatForbidden],
    [new ApiError('unavailable', 503), fr.chatUnavailable],
    [new ApiError('network'), fr.errorNetwork],
  ])('erreur %p → message utilisateur', async (error, message) => {
    mocked.listConversations.mockRejectedValue(error);
    const { result } = await renderHook(() => useConversations());
    await waitFor(() => expect(result.current.errorMessage).toBe(message));
  });

  it('hors ligne : aucun appel, état hors ligne exposé', async () => {
    jest.mocked(NetInfo.useNetInfo).mockReturnValue({ isConnected: false } as never);
    const { result } = await renderHook(() => useConversations());
    expect(result.current.online).toBe(false);
    expect(mocked.listConversations).not.toHaveBeenCalled();
  });
});
