import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

export type Picked = { uri: string; width: number; height: number };

/** Camera or gallery, with the camera permission handled. Used by Scan and Expiry. */
export function usePhotoPicker() {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [cameraDenied, setCameraDenied] = useState(false);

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

  return { picked, setPicked, cameraDenied, takePhoto, chooseFromGallery };
}
