import React from 'react';
import { ViroNode, ViroParticleEmitter, ViroSpinner } from '@reactvision/react-viro';
import { useT } from '../../i18n';
import type { AssistanceSheet, InterventionDetail } from '../../types/assistance';
import { Appear, ArButton, Arrow, at, BUTTON_HEIGHT, Card, CARD_WIDTH, Label, Picture, Ripple } from './ar-parts';
import { arDots, arIcons, arImages } from './ar-images';
import { fitText } from './fit-text';

const FRAME = 134;
const GAP = 10;
const ARROW_Y = 88;
const CARD_BOTTOM = 106;
const ACTIONS_TOP = -84;
const DOT_SPACING = 40;
const DOT_COUNT = 5;
const TEXT_WIDTH = CARD_WIDTH - 30;

export interface Notice {
  kind: 'success' | 'info';
  text: string;
}

export interface ArContentProps {
  sheet: AssistanceSheet;
  intervention: InterventionDetail | null;
  stepIndex: number;
  warningRead: boolean;
  notice: Notice | null;
  onWarningRead: () => void;
  onStepChange: (index: number) => void;
  onProof: () => void;
  onPhoto: () => void;
  onConfirm: () => void;
  onSeeIntervention: () => void;
  onScanAnother: () => void;
}

type ReadyProps = ArContentProps & { intervention: InterventionDetail };

export function ArContent(props: ArContentProps) {
  const t = useT();
  const { sheet, intervention, notice, stepIndex } = props;
  if (!intervention) return <ViroSpinner type="Light" position={at(0, CARD_BOTTOM)} />;
  const finished = !!intervention.finishedAt && !notice;
  const working = !intervention.finishedAt;
  const ready = { ...props, intervention };
  return (
    <>
      <Picture source={arImages.frame} width={FRAME} height={FRAME} />
      <Arrow success={finished || notice?.kind === 'success'} y={ARROW_Y} />
      {notice ? (
        <Message key={notice.text} icon={notice.kind === 'success' ? arIcons.success : arIcons.info} title={notice.text} success={notice.kind === 'success'} />
      ) : finished ? (
        <Message key="done" icon={arIcons.trophy} title={t.assist.doneTitle} body={t.assist.doneBody(sheet.steps.length)} success />
      ) : (
        <StepPanel key={stepIndex} {...ready} />
      )}
      {working ? (
        <>
          <StepDots {...ready} />
          <Tools {...ready} />
        </>
      ) : null}
      {finished ? (
        <>
          <Confetti />
          <Appear>
            <ArButton label={t.assist.seeHistory} icon={arIcons.list} pulse y={ACTIONS_TOP - BUTTON_HEIGHT / 2} onPress={props.onSeeIntervention} testID="see-intervention" />
            <ArButton
              label={t.assist.scanAnother}
              icon={arIcons.scan}
              tone="light"
              y={ACTIONS_TOP - BUTTON_HEIGHT * 1.5 - GAP}
              onPress={props.onScanAnother}
              testID="scan-another"
            />
          </Appear>
        </>
      ) : null}
      {working && notice?.kind !== 'success' ? <StepActions key={`actions-${stepIndex}`} {...ready} /> : null}
    </>
  );
}

function StepPanel({ sheet, stepIndex }: ReadyProps) {
  const t = useT();
  const step = sheet.steps[stepIndex];
  const title = fitText(step.title, 25, 2);
  const instruction = fitText(step.instruction, 33, 5);
  const titleHeight = title.lines * 23;
  const instructionHeight = instruction.lines * 20;
  const height = 28 + 18 + titleHeight + 6 + instructionHeight;
  const top = height / 2 - 14;
  return (
    <Appear y={CARD_BOTTOM + height / 2}>
      <Card kind="step" height={height} />
      <Label text={t.assist.stepOf(stepIndex + 1, sheet.steps.length)} size={13} bold color="#F5A623" width={TEXT_WIDTH} height={18} y={top - 9} />
      <Label text={title.text} size={18} bold serif color="#FFFFFF" width={TEXT_WIDTH} height={titleHeight} lines={title.lines} y={top - 18 - titleHeight / 2} />
      <Label
        text={instruction.text}
        size={15}
        color="#E5ECF5"
        width={TEXT_WIDTH}
        height={instructionHeight}
        lines={instruction.lines}
        y={top - 24 - titleHeight - instructionHeight / 2}
      />
    </Appear>
  );
}

function Message({ icon, title, body, success }: { icon: number; title: string; body?: string; success: boolean }) {
  const heading = fitText(title, 25, 3);
  const details = body ? fitText(body, 33, 4) : { text: '', lines: 0 };
  const headingHeight = heading.lines * 23;
  const detailsHeight = details.lines * 20;
  const height = 28 + 50 + headingHeight + detailsHeight;
  const top = height / 2 - 14;
  return (
    <Appear y={CARD_BOTTOM + height / 2}>
      <Card kind={success ? 'success' : 'step'} height={height} />
      {success ? <Ripple y={top - 23} /> : null}
      <Picture source={icon} width={46} height={46} y={top - 23} layer={2} />
      <Label
        text={heading.text}
        size={18}
        bold
        serif
        color="#FFFFFF"
        align="center"
        width={TEXT_WIDTH}
        height={headingHeight}
        lines={heading.lines}
        y={top - 50 - headingHeight / 2}
      />
      {body ? (
        <Label
          text={details.text}
          size={15}
          color="#E5ECF5"
          align="center"
          width={TEXT_WIDTH}
          height={detailsHeight}
          lines={details.lines}
          y={top - 50 - headingHeight - detailsHeight / 2}
        />
      ) : null}
    </Appear>
  );
}

function StepActions({ sheet, intervention, stepIndex, warningRead, onWarningRead, onConfirm, onStepChange }: ReadyProps) {
  const t = useT();
  const { warning } = sheet.steps[stepIndex];
  const confirmed = !!intervention.confirmedSteps[stepIndex];
  const mustRead = !!warning && !warningRead && !confirmed;
  const nextOpen = sheet.steps.findIndex((_, i) => !intervention.confirmedSteps[i]);
  const alert = warning ? fitText(warning, 28, 4) : null;
  const alertHeight = alert ? 24 + 18 + alert.lines * 19 : 0;
  const buttonY = ACTIONS_TOP - (alert ? alertHeight + GAP : 0) - BUTTON_HEIGHT / 2;
  return (
    <Appear>
      {alert ? (
        <ViroNode position={at(0, ACTIONS_TOP - alertHeight / 2)}>
          <Card kind={mustRead ? 'alert' : 'alertRead'} height={alertHeight} />
          <Picture source={arIcons.warning} width={26} height={26} x={-108} layer={2} />
          <Label text={t.assist.warning} size={14} bold color="#FFFFFF" width={204} height={18} x={20} y={alertHeight / 2 - 21} />
          <Label text={alert.text} size={14} color="#FFFFFF" width={204} height={alert.lines * 19} lines={alert.lines} x={20} y={-9} />
        </ViroNode>
      ) : null}
      {mustRead ? (
        <ArButton label={t.assist.warningRead} icon={arIcons.eye} tone="light" pulse y={buttonY} onPress={onWarningRead} testID="warning-read" />
      ) : confirmed ? (
        <ArButton label={t.assist.continueTo(nextOpen + 1)} icon={arIcons.forward} tone="success" y={buttonY} onPress={() => onStepChange(nextOpen)} testID="step-continue" />
      ) : (
        <ArButton label={t.assist.confirm} icon={arIcons.checkmark} pulse y={buttonY} onPress={onConfirm} testID="step-confirm" />
      )}
    </Appear>
  );
}

function StepDots({ sheet, intervention, stepIndex, onStepChange }: ReadyProps) {
  const first = Math.max(0, Math.min(stepIndex - 2, sheet.steps.length - DOT_COUNT));
  const shown = sheet.steps.slice(first, first + DOT_COUNT);
  return (
    <ViroNode position={at(-102, ((shown.length - 1) * DOT_SPACING) / 2)}>
      {shown.map((step, i) => {
        const index = first + i;
        const done = !!intervention.confirmedSteps[index];
        const current = index === stepIndex;
        const size = current ? 40 : 32;
        const source = current ? (done ? arDots.currentDone : arDots.current) : done ? arDots.done : arDots.todo;
        return (
          <ViroNode key={`${index}-${step.title}`} position={at(0, -i * DOT_SPACING)} onClick={() => onStepChange(index)} testID={`step-dot-${index}`}>
            <Picture source={source} width={size} height={size} />
            {done ? null : <Label text={String(index + 1)} size={14} bold color="#FFFFFF" align="center" width={30} height={20} />}
          </ViroNode>
        );
      })}
    </ViroNode>
  );
}

function Tools({ sheet, intervention, stepIndex, onProof, onPhoto }: ReadyProps) {
  const t = useT();
  const { proof } = sheet.steps[stepIndex];
  const count = intervention.photos.filter((photo) => photo.stepIndex === stepIndex).length;
  return (
    <ViroNode position={at(104, 0)}>
      {proof ? <Tool source={arImages.toolProof} label={t.assist.proofShort} y={40} onPress={onProof} testID="step-proof" /> : null}
      <Tool source={arImages.toolPhoto} label={count > 0 ? t.assist.photoCount(count) : t.assist.photo} y={proof ? -40 : 0} onPress={onPhoto} testID="step-photo" />
    </ViroNode>
  );
}

function Tool({ source, label, y, onPress, testID }: { source: number; label: string; y: number; onPress: () => void; testID: string }) {
  return (
    <ViroNode position={at(0, y)} onClick={onPress} testID={testID}>
      <Picture source={source} width={64} height={68} />
      <Label text={label} size={12} bold color="#FFFFFF" align="center" width={62} height={16} y={-24} />
    </ViroNode>
  );
}

function Confetti() {
  return (
    <ViroParticleEmitter
      position={at(0, 60, 4)}
      duration={600}
      run
      loop={false}
      fixedToEmitter
      image={{ source: arImages.confetti, height: 0.12, width: 0.09, bloomThreshold: 1 }}
      spawnBehavior={{ particleLifetime: [1600, 2400], emissionRatePerSecond: [120, 160], maxParticles: 90 }}
      particleAppearance={{
        color: { initialRange: ['#F5A623', '#4ADE80'] },
        rotation: { initialRange: [0, 360] },
      }}
      particlePhysics={{
        velocity: { initialRange: [[-1.6, 0.4, -0.2], [1.6, 2.4, 0.4]] },
        acceleration: { initialRange: [[0, -2, 0], [0, -2.6, 0]] },
      }}
    />
  );
}
