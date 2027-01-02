import { useEffect, useState } from 'react';
import { NativeModules } from 'react-native';
import type * as Layout from './ArLayout';

const RETRY_MS = 600;
const MAX_TRIES = 5;

const installed = () => !!NativeModules.VRTARSceneNavigatorModule;

export function loadArLayout(): typeof Layout.ArLayout | null {
  return installed() ? (require('./ArLayout') as typeof Layout).ArLayout : null;
}

async function checkSupport(): Promise<boolean> {
  if (!installed()) return false;
  const { isARSupportedOnDevice } = require('@reactvision/react-viro') as typeof import('@reactvision/react-viro');
  for (let i = 0; i < MAX_TRIES; i += 1) {
    try {
      return (await isARSupportedOnDevice()).isARSupported;
    } catch (error) {
      if (!String(error).includes('TRANSIENT')) return false;
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
  return false;
}

export function useArSupport(): boolean | null {
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void checkSupport().then((value) => {
      if (active) setSupported(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return supported;
}
