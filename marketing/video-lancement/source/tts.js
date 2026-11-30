// Génère la voix off darija (voix Edge ar-MA) phrase par phrase et vérifie qu'elle tient dans son créneau.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const ffmpeg = require('../promo/node_modules/ffmpeg-static');

const VOICE = process.argv[2] || 'ar-MA-JamalNeural';
const OUT = path.join(__dirname, 'lines-' + VOICE);
// [début, fin du créneau (s), texte]
const LINES = [
  [0.3, 3.0, 'واش البحر مزيان اليوم؟'],
  [3.4, 9.4, 'الضو كيقولك واش تخرج للبحر. حساب ديال التطبيق، ماشي تحذير رسمي.'],
  [9.7, 15.4, 'الموج، الريح، حرارة الما والمد، ساعة بساعة.'],
  [15.7, 19.9, 'وعارف إمتى كياكل الحوت، حسب القمر والشمس.'],
  [20.2, 24.4, 'الخريطة ديال البحر ديال المغرب كاملة.'],
  [24.7, 28.9, 'نصايح على حساب الصيد ديالك: من الصخر، من الشط ولا بالفلوكة.'],
  [29.2, 33.4, 'ثمنية وعشرين نوع ديال الحوت، بالتصاور.'],
  [33.7, 40.4, 'المصايد ديال كل مدينة، من السعيدية حتى للداخلة.'],
  [40.7, 45.4, 'كل مصيد بالوصف ديالو، الطريقة والتصاور.'],
  [45.7, 50.9, 'شنو كيتصاد هاد الموسم، والطعم اللي كيبغي.'],
  [51.2, 55.3, 'وزيد المصايد ديالك وشاركهم مع الصيادة.'],
  [55.8, 59.8, 'لمارية، البحر ساهل. حمّلها دابا!'],
];

const dur = (f) => {
  let s = '';
  try { execFileSync(ffmpeg, ['-nostdin', '-i', f], { stdio: 'pipe' }); } catch (e) { s = String(e.stderr); }
  const m = s.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN;
};

async function say(text, rate, file) {
  for (let k = 0; k < 5; k++) {
    try { return await say1(text, rate, file); } catch (e) { console.log('  nouvel essai', k + 1, e.message); await new Promise((r) => setTimeout(r, 3000)); }
  }
  throw new Error('TTS indisponible');
}
async function say1(text, rate, file) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, { rate });
  const chunks = [];
  await new Promise((ok, ko) => { audioStream.on('data', (c) => chunks.push(c)); audioStream.on('end', ok); audioStream.on('error', ko); });
  fs.writeFileSync(file, Buffer.concat(chunks));
  tts.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const plan = [];
  for (let i = 0; i < LINES.length; i++) {
    const [a, b, text] = LINES[i];
    const file = path.join(OUT, `l${String(i).padStart(2, '0')}.mp3`);
    let rate = '+0%', d;
    for (const r of ['+0%', '+6%', '+12%']) {
      rate = r; await say(text, r, file + '.raw.mp3'); execFileSync(ffmpeg, ['-nostdin','-y','-loglevel','error','-i', file + '.raw.mp3','-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', file]); d = dur(file);
      if (d <= b - a) break;
    }
    console.log(`${i} ${a}s slot=${(b - a).toFixed(1)} dur=${d.toFixed(2)} rate=${rate}${d > b - a ? '  TROP LONG' : ''}`);
    plan.push({ file, start: a, d });
  }
  fs.writeFileSync(path.join(OUT, 'plan.json'), JSON.stringify(plan, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
