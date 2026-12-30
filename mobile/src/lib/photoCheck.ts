// Runs the photo quality checks on a picked photo: a small JPEG copy is decoded in
// JavaScript and measured. Any failure means "no advice", never a blocked upload.
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';

import { assessQuality, toGray, type QualityReport } from './photoQuality';

/** The checks were calibrated at this long edge. */
const CHECK_EDGE = 800;

export async function checkPhotoQuality(source: { uri: string; width: number; height: number }): Promise<QualityReport | null> {
  try {
    const context = ImageManipulator.manipulate(source.uri);
    context.resize(source.width >= source.height ? { width: CHECK_EDGE, height: null } : { width: null, height: CHECK_EDGE });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    context.release();
    rendered.release();
    const file = new File(saved.uri);
    const bytes = new Uint8Array(await file.arrayBuffer());
    file.delete();
    const image = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 64 });
    return assessQuality(toGray(image.data, image.width, image.height), image.width, image.height);
  } catch {
    return null;
  }
}
