import React from 'react';
import { useT } from '../../i18n';
import { HelpTextPage } from './HelpPage';

export function HelpTermsScreen() {
  const t = useT();
  return <HelpTextPage title={t.helpTerms} sections={t.help.terms} />;
}
