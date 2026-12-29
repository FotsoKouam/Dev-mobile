import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { API_URL, ANDROID_CLIENT_ID } from '../config/env';
import { useT } from '../i18n';
import { makeStyles, useTheme } from '../theme/theme';
import { markOnboardingSeen } from '../services/onboarding';
import { DEMO_SESSION } from '../services/demo-backend';
import { saveSession } from '../services/session';

// Required for OAuth redirect flow to close the browser session automatically
WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const [loading, setLoading] = useState(false);
  // Retour après un 401 : on l'indique à l'utilisateur
  const [errorMsg, setErrorMsg] = useState<string | null>(
    reason === 'expired' ? t.sessionExpired : null,
  );

  // useAuthRequest hook from expo-auth-session – the recommended approach
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    androidClientId: ANDROID_CLIENT_ID,
  });

  // Handle the auth response whenever it changes
  useEffect(() => {
    // Échec côté navigateur d'authentification : message générique, aucun détail technique
    if (response?.type === 'error') {
      setErrorMsg(t.errorGoogleSignIn);
      return;
    }
    if (response?.type !== 'success') return;

    const idToken = (response.params as Record<string, string>)?.id_token;
    if (!idToken) {
      setErrorMsg(t.errorNetwork);
      return;
    }

    const authenticate = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`${API_URL}/api/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        });

        if (!res.ok) {
          if (res.status === 401) setErrorMsg(t.error401);
          else if (res.status === 403) setErrorMsg(t.error403);
          else if (res.status >= 500) setErrorMsg(t.errorServer);
          else setErrorMsg(t.errorNetwork);
          return;
        }

        const data = await res.json();
        // Jetons stockés dans expo-secure-store – jamais journalisés
        await saveSession(data);
        // Utilisateur déjà connecté une fois : pas d'onboarding après une future déconnexion.
        await markOnboardingSeen();

        router.replace('/loading' as Href);
      } catch {
        // No sensitive data in logs
        setErrorMsg(t.errorNetwork);
      } finally {
        setLoading(false);
      }
    };

    authenticate();
  }, [response]);

  const handleGooglePress = () => {
    setErrorMsg(null);
    promptAsync();
  };

  // Développement uniquement (jamais dans une version publiée) : entrer sans serveur ni Google.
  const handleDemoPress = async () => {
    await saveSession(DEMO_SESSION);
    await markOnboardingSeen();
    router.replace('/loading' as Href);
  };

  return (
    <View style={styles.container}>
      {/* Logo */}
      <Image
        // TODO: replace with actual logo when available
        source={require('../../assets/logo.png')}
        style={styles.logo}
        accessibilityIgnoresInvertColors
      />

      <Text style={styles.appName}>
        Campus<Text style={styles.appNameAccent}>IA</Text>
      </Text>
      <Text style={styles.appTagline}>{t.loginAppTagline}</Text>

      <Text style={styles.title}>{t.loginTitle}</Text>
      <Text style={styles.desc}>{t.loginDesc}</Text>

      {errorMsg && <Text style={styles.error}>{errorMsg}</Text>}

      {/* Google Sign‑In button */}
      <Pressable
        style={[styles.googleButton, (!request || loading) && styles.googleButtonDisabled]}
        onPress={handleGooglePress}
        disabled={!request || loading}
        accessibilityRole="button"
        accessibilityLabel={t.googleButton}
      >
        {loading ? (
          <ActivityIndicator color={colors.textMuted} />
        ) : (
          <>
            {/* Google "G" logo placeholder text – replace with actual SVG/PNG */}
            <Text style={styles.googleLogo}>G</Text>
            <Text style={styles.googleButtonText}>{t.googleButton}</Text>
          </>
        )}
      </Pressable>

      {__DEV__ ? (
        <Pressable
          style={styles.googleButton}
          onPress={() => void handleDemoPress()}
          accessibilityRole="button"
          accessibilityLabel={t.loginDemo}
          testID="login-demo"
        >
          <Text style={styles.googleButtonText}>{t.loginDemo}</Text>
        </Pressable>
      ) : null}

      {/* Legal links */}
      <View style={styles.linksContainer}>
        <Pressable accessibilityRole="link">
          <Text style={styles.link}>{t.termsLink}</Text>
        </Pressable>
        <Pressable accessibilityRole="link">
          <Text style={styles.link}>{t.legalLink}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: c.background,
  },
  logo: {
    width: 64,
    height: 64,
    resizeMode: 'contain',
    marginBottom: 12,
  },
  appName: {
    fontSize: 22,
    fontWeight: '700',
    color: c.brand,
    letterSpacing: 0.5,
  },
  appNameAccent: {
    color: c.accent,
  },
  appTagline: {
    fontSize: 13,
    color: c.textMuted,
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: c.brand,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 32,
  },
  desc: {
    fontSize: 14,
    color: c.textMuted,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    borderColor: c.accent,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    width: '100%',
    gap: 10,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  googleLogo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4', // couleur du logo Google, identique dans les deux thèmes
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textBody,
  },
  linksContainer: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 24,
  },
  link: {
    fontSize: 12,
    color: c.textMuted,
    textDecorationLine: 'underline',
  },
  error: {
    color: c.dangerText,
    fontSize: 13,
    marginBottom: 12,
    textAlign: 'center',
  },
}));
