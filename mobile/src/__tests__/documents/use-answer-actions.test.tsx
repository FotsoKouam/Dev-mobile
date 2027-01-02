import * as Clipboard from 'expo-clipboard';
import * as SecureStore from 'expo-secure-store';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { useAnswerActions } from '../../features/chat/use-answer-actions';
import * as netStatus from '../../hooks/use-network-status';
import { __closeAllForTests } from '../../offline/db';
import * as reportsSync from '../../offline/reports-sync';
import type { ChatMessage } from '../../types/chat';

jest.mock('../../hooks/use-network-status');
jest.mock('../../offline/reports-sync');

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn().mockResolvedValue(true) }));

const answer: ChatMessage = {
  id: 'm1',
  role: 'assistant',
  content: ' Une dérivée mesure une variation. ',
  createdAt: '2026-12-29T10:00:00Z',
  references: [],
  status: 'sent',
};

const onlineMock = netStatus.useIsOnline as jest.Mock;
const flushMock = reportsSync.flushReports as jest.Mock;

beforeEach(async () => {
  onlineMock.mockReturnValue(true);
  flushMock.mockReset().mockResolvedValue(undefined);
  await SecureStore.setItemAsync('userId', 'actions-user');
  await SecureStore.setItemAsync('userEmail', 'actions@example.test');
});
afterEach(async () => {
  await __closeAllForTests();
});

describe('useAnswerActions', () => {
  it('enregistre puis retire une réponse', async () => {
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.toggleSave('m1'));
    expect(result.current.savedIds.has('m1')).toBe(true);
    await act(async () => result.current.toggleSave('m1'));
    expect(result.current.savedIds.has('m1')).toBe(false);
  });

  it('un signalement en ligne est mis en file puis envoyé tout de suite', async () => {
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.report('m1', 'wrong'));
    expect(result.current.reportedIds.has('m1')).toBe(true);
    expect(flushMock).toHaveBeenCalledTimes(1);
  });

  it('hors ligne : le signalement reste en file, sans tentative d’envoi', async () => {
    onlineMock.mockReturnValue(false);
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.report('m1', 'outdated'));
    expect(result.current.reportedIds.has('m1')).toBe(true);
    expect(flushMock).not.toHaveBeenCalled();
  });

  it('une erreur d’envoi ne fait pas perdre le signalement', async () => {
    flushMock.mockRejectedValue(new Error('réseau'));
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.report('m1', 'other'));
    expect(result.current.reportedIds.has('m1')).toBe(true);
  });

  it('annule un signalement : le drapeau se retire', async () => {
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.report('m9', 'wrong'));
    expect(result.current.reportedIds.has('m9')).toBe(true);
    await act(async () => result.current.unreport('m9'));
    expect(result.current.reportedIds.has('m9')).toBe(false);
  });

  it('retrouve les réponses déjà enregistrées au démarrage', async () => {
    const first = await renderHook(() => useAnswerActions());
    await act(async () => first.result.current.toggleSave('m9'));
    await first.unmount();
    const second = await renderHook(() => useAnswerActions());
    await waitFor(() => expect(second.result.current.savedIds.has('m9')).toBe(true));
  });

  it('copie la réponse puis efface la confirmation', async () => {
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.copyAnswer(answer));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('Une dérivée mesure une variation.');
    expect(result.current.copiedId).toBe('m1');
    await waitFor(() => expect(result.current.copiedId).toBeNull(), { timeout: 4000 });
  });

  it('partage la réponse et supporte un refus du téléphone', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValueOnce({ action: 'sharedAction', activityType: undefined });
    const { result } = await renderHook(() => useAnswerActions());
    await act(async () => result.current.shareAnswer(answer));
    expect(share).toHaveBeenCalledWith({ message: 'Une dérivée mesure une variation.' });
    share.mockRejectedValueOnce(new Error('indisponible'));
    await act(async () => result.current.shareAnswer(answer));
    expect(share).toHaveBeenCalledTimes(2);
  });
});
