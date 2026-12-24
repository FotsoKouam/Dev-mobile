import { useEffect, useState } from 'react';
import { getSessionUser } from '../services/session';

export interface Profile {
  name: string;
  email: string;
  /** Non renvoyé par le backend à la connexion : non affiché tant qu'il n'est pas fourni. */
  role?: string;
  className?: string;
}

/** Profil de l'utilisateur connecté, lu depuis la session (expo-secure-store). */
export function useProfile(): Profile {
  const [profile, setProfile] = useState<Profile>({ name: '', email: '' });
  useEffect(() => {
    let active = true;
    getSessionUser().then((user) => {
      if (active) setProfile({ name: user.name || user.email, email: user.email });
    });
    return () => {
      active = false;
    };
  }, []);
  return profile;
}
