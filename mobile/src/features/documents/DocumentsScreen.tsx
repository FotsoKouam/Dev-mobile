import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DocumentRow } from '../../components/ui/DocumentRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SearchField } from '../../components/ui/SearchField';
import { fr } from '../../i18n/fr';
import { mockDocuments } from '../../mocks/documents';
import { routes } from '../../navigation/routes';
import { palette } from '../../theme/campus';

/** Documents — phase maquette : liste simulée. */
export function DocumentsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const documents = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('fr');
    return q ? mockDocuments.filter((d) => d.name.toLocaleLowerCase('fr').includes(q)) : mockDocuments;
  }, [query]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={fr.documentsTitle} onBack={() => router.navigate(routes.chat)} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SearchField value={query} onChangeText={setQuery} placeholder={fr.documentsSearch} />
        {documents.map((d) => (
          <DocumentRow key={d.id} document={d} />
        ))}
        {documents.length === 0 ? <Text style={styles.empty}>{fr.documentsEmpty}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  content: { padding: 14, gap: 10 },
  empty: { fontSize: 13, color: palette.textMuted, textAlign: 'center', marginTop: 16 },
});
