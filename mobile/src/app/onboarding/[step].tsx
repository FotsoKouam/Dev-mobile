import React, { useMemo } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  SafeAreaView,
  type ImageSourcePropType,
} from 'react-native';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { useT } from '../../i18n';
import { fonts } from '../../theme/campus';
import { makeStyles } from '../../theme/theme';
import { markOnboardingSeen } from '../../services/onboarding';

type StepKey = '1' | '2' | '3' | '4';
type TextKey = 'onboarding1Title' | 'onboarding1Desc' | 'onboarding2Title' | 'onboarding2Desc' | 'onboarding3Title' | 'onboarding3Desc' | 'onboarding4Title' | 'onboarding4Desc';

interface StepData {
  title: TextKey;
  desc: TextKey;
  // TODO: replace require() paths with actual onboarding illustrations
  image: ImageSourcePropType;
}

const STEPS: Record<StepKey, StepData> = {
  '1': {
    title: 'onboarding1Title',
    desc: 'onboarding1Desc',
    image: require('../../../assets/onboarding/step1.png'),
  },
  '2': {
    title: 'onboarding2Title',
    desc: 'onboarding2Desc',
    image: require('../../../assets/onboarding/step2.png'),
  },
  '3': {
    title: 'onboarding3Title',
    desc: 'onboarding3Desc',
    image: require('../../../assets/onboarding/step3.png'),
  },
  '4': {
    title: 'onboarding4Title',
    desc: 'onboarding4Desc',
    image: require('../../../assets/onboarding/step4.png'),
  },
};

const TOTAL_STEPS = 4;

export default function OnboardingStep() {
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const { step } = useLocalSearchParams<{ step: string }>();

  // Guard: default to step 1 for unexpected values
  const stepKey: StepKey = (['1', '2', '3', '4'] as StepKey[]).includes(step as StepKey)
    ? (step as StepKey)
    : '1';
  const stepNum = parseInt(stepKey, 10);
  const stepData = useMemo(() => STEPS[stepKey], [stepKey]);
  const isLast = stepNum === TOTAL_STEPS;

  const handleNext = async () => {
    if (isLast) {
      // Onboarding terminé : il ne sera plus proposé aux prochaines ouvertures.
      await markOnboardingSeen();
      router.replace('/login' as Href);
    } else {
      router.replace(`/onboarding/${stepNum + 1}` as Href);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Illustration */}
        <Image source={stepData.image} style={styles.image} resizeMode="contain" />

        {/* Text */}
        <Text style={styles.title}>{t[stepData.title]}</Text>
        <Text style={styles.desc}>{t[stepData.desc]}</Text>

        {/* Pagination dots */}
        <View style={styles.dots}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i + 1 === stepNum ? styles.dotActive : styles.dotInactive]}
            />
          ))}
        </View>
      </View>

      {/* CTA button – full‑width, navy, pinned to bottom */}
      <View style={styles.footer}>
        <Pressable
          style={styles.button}
          onPress={handleNext}
          accessibilityRole="button"
          accessibilityLabel={isLast ? t.splashButton : t.nextButton}
        >
          <Text style={styles.buttonText}>
            {isLast ? t.splashButton : t.nextButton}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: {
    flex: 1,
    backgroundColor: c.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  image: {
    width: 220,
    height: 220,
    marginBottom: 32,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 22,
    fontWeight: '400',
    color: c.accent,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 30,
  },
  desc: {
    fontSize: 15,
    color: c.textBody,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: c.navy,
  },
  dotInactive: {
    backgroundColor: c.dotInactive,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  button: {
    backgroundColor: c.navy,
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: c.onNavy,
    fontSize: 16,
    fontWeight: '700',
  },
}));
