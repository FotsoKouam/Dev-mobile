import React from 'react';
import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { HelpContactScreen, supportMailUrl } from '../../features/profile/HelpContactScreen';
import { HelpFaqScreen } from '../../features/profile/HelpFaqScreen';
import { HelpGuideScreen } from '../../features/profile/HelpGuideScreen';
import { HelpLegalScreen } from '../../features/profile/HelpLegalScreen';
import { HelpTermsScreen } from '../../features/profile/HelpTermsScreen';
import { fr } from '../../i18n/fr';
import { en } from '../../i18n/en';

describe('Guide rapide', () => {
  it('affiche les étapes et mène au chat', async () => {
    await render(<HelpGuideScreen />);
    for (const step of fr.help.guide) expect(screen.getByText(step.title)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('guide-start'));
    expect(router.navigate).toHaveBeenCalledWith('/chat');
  });
});

describe('FAQ', () => {
  it('ouvre une réponse à la fois et la referme', async () => {
    await render(<HelpFaqScreen />);
    const [first, second] = fr.help.faq;
    expect(screen.queryByText(first.answer)).toBeNull();
    await fireEvent.press(screen.getByTestId('faq-0'));
    expect(screen.getByText(first.answer)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('faq-1'));
    expect(screen.queryByText(first.answer)).toBeNull();
    expect(screen.getByText(second.answer)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('faq-1'));
    expect(screen.queryByText(second.answer)).toBeNull();
  });

  it('mène au support', async () => {
    await render(<HelpFaqScreen />);
    await fireEvent.press(screen.getByTestId('faq-contact'));
    expect(router.push).toHaveBeenCalledWith('/profile/help-contact');
  });
});

describe('Contacter le support', () => {
  let openURL: jest.SpyInstance;
  beforeEach(() => {
    openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });
  afterEach(() => openURL.mockRestore());

  it('refuse un message trop court', async () => {
    await render(<HelpContactScreen />);
    await fireEvent.press(screen.getByTestId('contact-send'));
    expect(screen.getByText(fr.help.contactMessageRequired)).toBeTruthy();
    expect(openURL).not.toHaveBeenCalled();
  });

  it('prépare un e-mail avec le sujet et le message', async () => {
    await render(<HelpContactScreen />);
    await fireEvent.press(screen.getByTestId('contact-subject-bug'));
    await fireEvent.changeText(screen.getByTestId('contact-message'), 'Le chat ne répond plus & reste bloqué');
    await fireEvent.press(screen.getByTestId('contact-send'));
    const url = openURL.mock.calls[0][0] as string;
    expect(url.startsWith('mailto:')).toBe(true);
    expect(url).toContain(encodeURIComponent(`[CampusIA] ${fr.help.contactSubjects.bug}`));
    expect(url).toContain(encodeURIComponent('Le chat ne répond plus & reste bloqué'));
  });

  it('prévient si aucune messagerie ne s’ouvre', async () => {
    openURL.mockRejectedValue(new Error('no app'));
    await render(<HelpContactScreen />);
    await fireEvent.changeText(screen.getByTestId('contact-message'), 'Un message assez long');
    await fireEvent.press(screen.getByTestId('contact-send'));
    expect(await screen.findByText(fr.help.contactFailed)).toBeTruthy();
  });

  it('place l’adresse du support dans le lien', () => {
    expect(supportMailUrl('aide@example.test', 'Sujet', 'Texte')).toMatch(/^mailto:aide@example\.test\?subject=/);
  });
});

describe('Textes légaux', () => {
  it('affiche toutes les sections', async () => {
    await render(<HelpTermsScreen />);
    for (const s of fr.help.terms) expect(screen.getByText(s.title)).toBeTruthy();
    await render(<HelpLegalScreen />);
    for (const s of fr.help.legal) expect(screen.getByText(s.body)).toBeTruthy();
  });

  it('a autant de contenu en anglais qu’en français', () => {
    for (const key of ['guide', 'faq', 'terms', 'legal'] as const) expect(en.help[key]).toHaveLength(fr.help[key].length);
  });
});
