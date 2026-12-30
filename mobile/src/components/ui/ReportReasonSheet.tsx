import React from 'react';
import { useT } from '../../i18n';
import { REPORT_REASONS, type ReportReason } from '../../offline/answers';
import { OptionsSheet, type SheetOption } from './OptionsSheet';

interface Props {
  visible: boolean;
  onSelect: (reason: ReportReason) => void;
  onClose: () => void;
}

/** Choix de la raison d'un signalement de réponse incorrecte. */
export function ReportReasonSheet({ visible, onSelect, onClose }: Props) {
  const t = useT();
  const labels: Record<ReportReason, string> = {
    wrong: t.reportReasonWrong,
    outdated: t.reportReasonOutdated,
    unsupported: t.reportReasonUnsupported,
    other: t.reportReasonOther,
  };
  const options: SheetOption[] = REPORT_REASONS.map((r) => ({ key: r, label: labels[r], icon: 'flag-outline' }));
  return (
    <OptionsSheet
      visible={visible}
      title={t.reportTitle}
      options={options}
      onSelect={(key) => onSelect(key as ReportReason)}
      onClose={onClose}
      testID="report-sheet"
    />
  );
}
