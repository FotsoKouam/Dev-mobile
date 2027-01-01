import React from 'react';
import { useT } from '../../i18n';
import { HelpTextPage } from './HelpPage';

export function HelpLegalScreen() {
  const t = useT();
  return <HelpTextPage title={t.helpLegal} sections={t.help.legal} />;
}
