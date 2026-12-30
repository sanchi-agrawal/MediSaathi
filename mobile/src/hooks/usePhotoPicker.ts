import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';

import { checkPhotoQuality } from '@/lib/photoCheck';
import type { QualityReport } from '@/lib/photoQuality';

export type Picked = { uri: string; width: number; height: number };

/** Camera or gallery, with the camera permission handled and a photo quality check. Used by Scan and Expiry. */
export function usePhotoPicker() {
  const [picked, setPickedState] = useState<Picked | null>(null);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [quality, setQuality] = useState<QualityReport | null>(null);
  const latest = useRef<string | null>(null);

  function setPicked(next: Picked | null) {
    setPickedState(next);
    setQuality(null);
    latest.current = next?.uri ?? null;
    if (!next) return;
    // Advice only; the photo can be uploaded while this runs.
    void checkPhotoQuality(next).then((report) => {
      if (latest.current === next.uri) setQuality(report);
    });
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setCameraDenied(true);
      return;
    }
    setCameraDenied(false);
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled && result.assets[0]) setPicked(result.assets[0]);
  }

  async function chooseFromGallery() {
    // The system photo picker needs no storage permission.
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled && result.assets[0]) setPicked(result.assets[0]);
  }

  return { picked, setPicked, cameraDenied, takePhoto, chooseFromGallery, quality, dismissQuality: () => setQuality(null) };
}
