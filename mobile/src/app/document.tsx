import { useLocalSearchParams } from 'expo-router';
import { DocumentReaderScreen } from '../features/documents/DocumentReaderScreen';

export default function DocumentRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <DocumentReaderScreen documentId={id ?? ''} />;
}
