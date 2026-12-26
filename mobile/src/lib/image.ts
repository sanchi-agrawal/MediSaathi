// Shrinks a photo before upload. The server accepts PNG/JPEG up to 10 MiB and
// 8 megapixels; a 2400 px long edge keeps handwriting readable at ~4 MP.
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { ApiError } from '@/api/errors';

const MAX_EDGE = 2400;
const MAX_BYTES = 10 * 1024 * 1024;

export interface PreparedImage {
  uri: string;
  /** The JPEG file's bytes, sent as the raw request body. */
  bytes: Uint8Array;
  mime: 'image/jpeg';
  filename: string;
  width: number;
  height: number;
}

export async function prepareImage(source: { uri: string; width: number; height: number }): Promise<PreparedImage> {
  const context = ImageManipulator.manipulate(source.uri);
  const longEdge = Math.max(source.width, source.height);
  // width/height can be 0 when the system doesn't report them; then resize by width defensively.
  if (longEdge === 0) context.resize({ width: MAX_EDGE, height: null });
  else if (longEdge > MAX_EDGE) {
    context.resize(source.width >= source.height ? { width: MAX_EDGE, height: null } : { width: null, height: MAX_EDGE });
  }
  const rendered = await context.renderAsync();
  // Always re-encode as JPEG: this also converts HEIC/WebP picks to a supported format.
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  context.release();
  rendered.release();

  // Read the bytes directly. (A Blob from fetch(file://) arrived at the server as an
  // invalid image under Expo's native fetch; plain bytes are sent as they are.)
  const bytes = new Uint8Array(await new File(saved.uri).arrayBuffer());
  if (bytes.byteLength === 0) throw new ApiError('image_validation_error', 'The photo could not be read. Please try another one.');
  if (bytes.byteLength > MAX_BYTES) throw new ApiError('image_validation_error', 'The photo is too large even after resizing. Please try another one.');
  return { uri: saved.uri, bytes, mime: 'image/jpeg', filename: 'prescription.jpg', width: saved.width, height: saved.height };
}
