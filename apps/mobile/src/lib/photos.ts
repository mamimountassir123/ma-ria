import type * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const MAX_SIDE = 1600;

/**
 * Re-encode a picked photo as JPEG. Re-encoding drops every metadata block (EXIF, GPS), which could
 * otherwise reveal where the photo was taken — exact positions are never published automatically.
 */
export async function reencodePhoto(a: ImagePicker.ImagePickerAsset): Promise<{ uri: string; mime: string }> {
  const ctx = ImageManipulator.manipulate(a.uri);
  if (a.width > MAX_SIDE) ctx.resize({ width: MAX_SIDE });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
  return { uri: out.uri, mime: 'image/jpeg' };
}
