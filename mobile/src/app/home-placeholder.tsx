import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { fr } from '../i18n/fr';

export default function HomePlaceholder() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    const loadName = async () => {
      const name = await SecureStore.getItemAsync('userName');
      if (name) setUserName(name);
    };
    loadName();
  }, []);

  const handleLogout = async () => {
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    await SecureStore.deleteItemAsync('userName');
    router.replace('/login' as Href);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.welcome}>{fr.homeWelcome}</Text>
      <Text style={styles.name}>{userName}</Text>
      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>{fr.logoutButton}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 24,
  },
  welcome: {
    fontSize: 20,
    marginBottom: 8,
  },
  name: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 24,
  },
  logoutButton: {
    backgroundColor: '#FF6600',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 4,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
