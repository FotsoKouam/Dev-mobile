import { Directory, File, Paths } from 'expo-file-system';

const ROOT = 'interventions';

function photosDirectory(userKey: string): Directory {
  return new Directory(Paths.document, ROOT, userKey);
}

export function storeInterventionPhoto(userKey: string, photoId: string, temporaryUri: string): string {
  const dir = photosDirectory(userKey);
  dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, `${photoId.replace(/[^A-Za-z0-9-]/g, '')}.jpg`);
  new File(temporaryUri).move(target);
  return target.uri;
}

export function deleteInterventionPhoto(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
  }
}

export function deleteAllInterventionPhotos(userKey: string): void {
  try {
    const dir = photosDirectory(userKey);
    if (dir.exists) dir.delete();
  } catch {
  }
}
