import React from 'react';
import { findLabel, moveCamera, viro } from '../fixtures/viro';
import * as SecureStore from 'expo-secure-store';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AssistanceScreen } from '../../features/assistance/AssistanceScreen';
import { HistoryScreen } from '../../features/assistance/HistoryScreen';
import { InterventionScreen } from '../../features/assistance/InterventionScreen';
import { fr } from '../../i18n/fr';
import { ApiError } from '../../services/http';
import { fetchAssistanceSheet } from '../../services/assistance';
import { sheet } from '../fixtures/assistance';

const mockCamera: { props: any; permission: any; request: jest.Mock; take: jest.Mock } = {
  props: null,
  permission: { granted: true, canAskAgain: true },
  request: jest.fn(),
  take: jest.fn(),
};
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    useCameraPermissions: () => [mockCamera.permission, mockCamera.request],
    CameraView: React.forwardRef((props: any, ref: any) => {
      mockCamera.props = props;
      React.useImperativeHandle(ref, () => ({ takePictureAsync: mockCamera.take }));
      return React.createElement(View, { testID: props.testID, onLayout: props.onLayout });
    }),
  };
});
const mockGyro: { available: boolean; listener: ((r: { x: number; y: number; z: number }) => void) | null } = { available: true, listener: null };
jest.mock('expo-sensors', () => ({
  Gyroscope: {
    isAvailableAsync: async () => mockGyro.available,
    setUpdateInterval: jest.fn(),
    addListener: (listener: any) => {
      mockGyro.listener = listener;
      return { remove: () => (mockGyro.listener = null) };
    },
  },
}));
jest.mock('@reactvision/react-viro', () => require('../fixtures/viro').viroModule);
jest.mock('../../services/assistance', () => ({ fetchAssistanceSheet: jest.fn() }));
jest.mock('../../offline/intervention-photos', () => ({
  storeInterventionPhoto: jest.fn((_u: string, id: string) => `file:///photos/${id}.jpg`),
  deleteInterventionPhoto: jest.fn(),
  deleteAllInterventionPhotos: jest.fn(),
}));

const fetchSheet = fetchAssistanceSheet as jest.Mock;
const T = fr.assist;
const scan = (data: string) =>
  act(async () => {
    mockCamera.props.onBarcodeScanned({
      type: 'qr',
      data,
      cornerPoints: [{ x: 100, y: 300 }, { x: 200, y: 300 }, { x: 200, y: 400 }, { x: 100, y: 400 }],
    });
  });

async function openScreen() {
  await render(<AssistanceScreen />);
  const camera = screen.queryByTestId('ar-camera');
  if (camera) await fireEvent(camera, 'layout', { nativeEvent: { layout: { width: 400, height: 800 } } });
  await act(async () => {});
}

async function openInAr() {
  await openScreen();
  await scan('CAMPUSIA-AR:PROJ-A12');
  await screen.findByTestId('ar-scene');
  await findLabel();
}

describe('Assistance AR', () => {
  beforeEach(async () => {
    mockCamera.permission = { granted: true, canAskAgain: true };
    viro.support.mockReset().mockResolvedValue({ isARSupported: true });
    viro.screenshot.mockReset().mockResolvedValue({ success: true, url: '/cache/a.png' });
    await SecureStore.setItemAsync('userId', 'u1');
    fetchSheet.mockReset().mockResolvedValue(sheet);
  });

  it('ouvre la fiche au QR code et pose les étapes sur l’étiquette', async () => {
    await openScreen();
    await scan('CAMPUSIA-AR:PROJ-A12');
    expect(await screen.findByText(T.aimLabel)).toBeTruthy();
    expect(screen.queryByTestId('ar-camera')).toBeNull();
    expect(screen.queryByText('Branchez le câble.')).toBeNull();
    await findLabel();
    expect(screen.getByText('Branchez le câble.')).toBeTruthy();
    expect(screen.queryByText(T.aimLabel)).toBeNull();
    expect(screen.queryByTestId('step-card')).toBeNull();
  });

  it('pose les étapes devant l’utilisateur si l’étiquette n’est pas reconnue', async () => {
    await openScreen();
    await scan('CAMPUSIA-AR:PROJ-A12');
    await screen.findByTestId('ar-scene');
    await act(async () => viro.scene.onTrackingUpdated(3, 1));
    await moveCamera();
    expect(await screen.findByText('Branchez le câble.', {}, { timeout: 5000 })).toBeTruthy();
  });

  it('prévient pour un QR code étranger', async () => {
    await openScreen();
    await scan('https://example.com');
    expect(screen.getByText(T.unknownQr)).toBeTruthy();
    expect(fetchSheet).not.toHaveBeenCalled();
  });

  it('ouvre la preuve à la bonne page', async () => {
    await openInAr();
    await fireEvent.press(await screen.findByTestId('step-proof'));
    const target = String((router.push as jest.Mock).mock.calls[0][0]);
    expect(target).toContain('name=Guide.pdf');
    expect(target).toContain('page=3');
  });

  it('exige la lecture de l’avertissement, puis termine l’intervention', async () => {
    await openInAr();
    await fireEvent.press(await screen.findByTestId('step-confirm'));
    expect(await screen.findByText(T.stepConfirmed(1))).toBeTruthy();
    expect(screen.queryByTestId('step-confirm')).toBeNull();
    expect(screen.queryByTestId('warning-read')).toBeNull();
    expect(await screen.findByText('Laissez refroidir 10 minutes.', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.queryByTestId('step-confirm')).toBeNull();
    await fireEvent.press(screen.getByTestId('warning-read'));
    await fireEvent.press(screen.getByTestId('step-confirm'));
    expect(await screen.findByText(T.doneTitle, {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByTestId('ar-scene')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('see-intervention'));
    expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/assistance\/int-/));
  });

  it('indique où est l’objet quand on regarde ailleurs', async () => {
    await openInAr();
    await moveCamera([1, 0, 0]);
    expect(screen.getByText(T.lookTo.left)).toBeTruthy();
    await moveCamera();
    expect(screen.queryByText(T.lookTo.left)).toBeNull();
  });

  it('passe de la réalité augmentée à la fiche, et inversement', async () => {
    await openInAr();
    await fireEvent.press(await screen.findByTestId('show-card'));
    expect(screen.getByTestId('step-card')).toBeTruthy();
    expect(screen.getAllByText('Branchez le câble.')).toHaveLength(1);
    await fireEvent.press(screen.getByTestId('show-ar'));
    expect(screen.queryByTestId('step-card')).toBeNull();
    expect(screen.getByText('Branchez le câble.')).toBeTruthy();
  });

  describe.each([
    ['incompatible', () => viro.support.mockRejectedValue(new Error('UNSUPPORTED'))],
    ['sans réponse', () => viro.support.mockResolvedValue({ isARSupported: false })],
  ])('téléphone %s : étapes autour de l’objet avec la caméra', (_name, prepare) => {
    beforeEach(() => {
      mockGyro.available = true;
      prepare();
    });

    it('pose les étapes et les garde en place', async () => {
      await openScreen();
      await scan('CAMPUSIA-AR:PROJ-A12');
      expect(await screen.findByTestId('step-confirm')).toBeTruthy();
      expect(screen.getByTestId('camera-scene')).toBeTruthy();
      expect(screen.queryByTestId('ar-scene')).toBeNull();
      const now = jest.spyOn(Date, 'now');
      await act(async () => {
        for (let i = 0; i < 12; i += 1) {
          now.mockReturnValue(1_000_000 + i * 100);
          mockGyro.listener?.({ x: 0, y: -1, z: 0 });
        }
      });
      now.mockRestore();
      expect(screen.getByText(T.lookTo.left)).toBeTruthy();
    });

    it('termine l’intervention', async () => {
      await openScreen();
      await scan('CAMPUSIA-AR:PROJ-A12');
      await fireEvent.press(await screen.findByTestId('step-confirm'));
      await fireEvent.press(await screen.findByTestId('warning-read', {}, { timeout: 3000 }));
      await fireEvent.press(screen.getByTestId('step-confirm'));
      expect(await screen.findByText(T.doneTitle, {}, { timeout: 3000 })).toBeTruthy();
    });

    it('sans gyroscope, revient à la fiche quand le QR code sort de l’image', async () => {
      mockGyro.available = false;
      await openScreen();
      await scan('CAMPUSIA-AR:PROJ-A12');
      expect(await screen.findByTestId('camera-scene')).toBeTruthy();
      expect(await screen.findByTestId('step-card', {}, { timeout: 3000 })).toBeTruthy();
    });
  });

  it('annote une photo et la retrouve dans l’historique', async () => {
    await openInAr();
    await fireEvent.press(await screen.findByTestId('step-photo'));
    const photo = await screen.findByTestId('annotate-photo');
    await fireEvent(photo, 'layout', { nativeEvent: { layout: { width: 300, height: 400 } } });
    await fireEvent.press(photo, { nativeEvent: { locationX: 150, locationY: 100 } });
    await fireEvent.changeText(screen.getByTestId('annotate-note'), 'Câble abîmé');
    await fireEvent.press(screen.getByTestId('annotate-save'));
    await screen.findByTestId('ar-scene');
    await findLabel();
    expect(await screen.findByText(T.photoCount(1))).toBeTruthy();
    await screen.unmount();

    await render(<HistoryScreen />);
    await fireEvent.press(await screen.findByText('Vidéoprojecteur'));
    const id = decodeURIComponent(String((router.push as jest.Mock).mock.calls.at(-1)[0]).split('/').pop()!);
    await screen.unmount();
    (useLocalSearchParams as jest.Mock).mockReturnValue({ id });
    await render(<InterventionScreen />);
    expect(await screen.findByText('Câble abîmé')).toBeTruthy();
    expect(screen.getByLabelText(T.photoLabel(1))).toBeTruthy();
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
  });

  it('rouvre hors ligne une fiche déjà consultée, une fois le QR code sorti de l’image', async () => {
    await openInAr();
    await fireEvent.press(screen.getByLabelText(T.close));
    fetchSheet.mockRejectedValue(new ApiError('network'));
    await scan('CAMPUSIA-AR:PROJ-A12');
    expect(fetchSheet).toHaveBeenCalledTimes(1);
    const now = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 5000);
    await scan('CAMPUSIA-AR:PROJ-A12');
    now.mockRestore();
    await screen.findByTestId('ar-scene');
    await findLabel();
    expect(await screen.findByText(T.offlineCopy)).toBeTruthy();
    expect(await screen.findByText('Branchez le câble.', {}, { timeout: 4000 })).toBeTruthy();
  });

  it('touche un numéro pour ouvrir une étape', async () => {
    await openInAr();
    await fireEvent.press(await screen.findByTestId('step-dot-1'));
    expect(screen.getByText('Nettoyez la lentille.')).toBeTruthy();
    expect(screen.getByTestId('warning-read')).toBeTruthy();
  });

  it('explique qu’une fiche est introuvable', async () => {
    fetchSheet.mockRejectedValue(new ApiError('notFound', 404));
    await openScreen();
    await scan('CAMPUSIA-AR:AUTRE-1');
    expect(await screen.findByText(T.sheetNotFound('AUTRE-1'))).toBeTruthy();
  });

  it('sans caméra : demande l’autorisation et accepte le code écrit', async () => {
    mockCamera.permission = { granted: false, canAskAgain: true };
    await render(<AssistanceScreen />);
    await fireEvent.press(screen.getByTestId('camera-permission'));
    expect(mockCamera.request).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('enter-code'));
    await fireEvent.changeText(screen.getByTestId('code-input'), 'proj-a12');
    await fireEvent.press(screen.getByTestId('code-open'));
    await waitFor(() => expect(fetchSheet).toHaveBeenCalledWith('PROJ-A12'));
    expect(await screen.findByText('Branchez le câble.')).toBeTruthy();
    expect(screen.queryByTestId('step-photo')).toBeNull();
  });
});
