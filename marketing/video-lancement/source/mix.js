// Place chaque phrase à son temps, ajoute un fond de vagues discret, normalise, et ajoute le son aux 3 vidéos.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ffmpeg = require('../promo/node_modules/ffmpeg-static');

const VOICE = process.argv[2] || 'ar-MA-JamalNeural';
const plan = JSON.parse(fs.readFileSync(path.join(__dirname, 'lines-' + VOICE, 'plan.json'), 'utf8'));
const DIR = 'c:/Users/umamda/Desktop/bhar/marketing/videos';
const audio = path.join(__dirname, 'voix-off.m4a');

const args = ['-nostdin', '-y', '-loglevel', 'error'];
plan.forEach((p) => args.push('-i', p.file));
args.push('-f', 'lavfi', '-i', 'anoisesrc=color=brown:amplitude=0.5:duration=60:sample_rate=48000');
const parts = plan.map((p, i) => `[${i}]aresample=48000,aformat=channel_layouts=mono,adelay=${Math.round(p.start * 1000)}:all=1[v${i}]`);
const n = plan.length;
const voice = `${plan.map((_, i) => `[v${i}]`).join('')}amix=inputs=${n}:normalize=0:duration=longest,apad=whole_dur=60,atrim=0:60[voice]`;
const sea = `[${n}]lowpass=f=500,highpass=f=60,volume='0.55+0.45*sin(2*PI*t/6.5)':eval=frame,volume=-27dB,afade=t=in:d=1.5,afade=t=out:st=58:d=2[sea]`;
const out = `[voice][sea]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aformat=channel_layouts=stereo,aresample=48000[a]`;
args.push('-filter_complex', [...parts, voice, sea, out].join(';'), '-map', '[a]', '-t', '60', '-c:a', 'aac', '-b:a', '160k', audio);
execFileSync(ffmpeg, args, { stdio: 'inherit' });
console.log('audio', audio);

for (const f of ['4x5', '9x16', '16x9']) {
  const src = `${DIR}/lmaria-lancement-60s-${f}.mp4`, dst = `${DIR}/lmaria-lancement-60s-${f}-voix.mp4`;
  execFileSync(ffmpeg, ['-nostdin', '-y', '-loglevel', 'error', '-i', src, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', dst], { stdio: 'inherit' });
  console.log('ok', dst);
}
