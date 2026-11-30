// Voix off darija : Microsoft Edge Read Aloud, voix ar-MA. Usage : node edge.mjs scenes.json outDir [voice]
import fs from 'fs';
import path from 'path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const [, , scenesFile, outDir, voice = 'ar-MA-JamalNeural'] = process.argv;
const scenes = JSON.parse(fs.readFileSync(scenesFile, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
for (const s of scenes) {
  fs.mkdirSync(path.join(outDir, s.id), { recursive: true });
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioFilePath } = await tts.toFile(path.join(outDir, s.id), esc(s.say), { rate: '-5%' });
  tts.close();
  console.log(s.id, audioFilePath);
}
