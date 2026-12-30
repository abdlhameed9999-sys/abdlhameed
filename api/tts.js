import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const VOICE_MAP = {
  'en':    { male: 'en-US-AndrewNeural',  female: 'en-US-AriaNeural' },
  'en-us': { male: 'en-US-AndrewNeural',  female: 'en-US-AriaNeural' },
  'en-gb': { male: 'en-GB-RyanNeural',    female: 'en-GB-SoniaNeural' },
  'ar':    { male: 'ar-EG-ShakirNeural',  female: 'ar-EG-SalmaNeural' },
  'fa':    { male: 'fa-IR-FaridNeural',   female: 'fa-IR-DilaraNeural' },
  'fr':    { male: 'fr-FR-HenriNeural',   female: 'fr-FR-DeniseNeural' },
  'de':    { male: 'de-DE-ConradNeural',  female: 'de-DE-KatjaNeural' },
  'es':    { male: 'es-ES-AlvaroNeural',  female: 'es-ES-ElviraNeural' },
  'it':    { male: 'it-IT-DiegoNeural',   female: 'it-IT-ElsaNeural' },
  'tr':    { male: 'tr-TR-AhmetNeural',   female: 'tr-TR-EmelNeural' },
  'ru':    { male: 'ru-RU-DmitryNeural',  female: 'ru-RU-SvetlanaNeural' },
  'zh':    { male: 'zh-CN-YunxiNeural',   female: 'zh-CN-XiaoxiaoNeural' },
  'ja':    { male: 'ja-JP-KeitaNeural',   female: 'ja-JP-NanamiNeural' },
  'ko':    { male: 'ko-KR-InJoonNeural',  female: 'ko-KR-SunHiNeural' },
  'pt':    { male: 'pt-BR-AntonioNeural', female: 'pt-BR-FranciscaNeural' },
  'ur':    { male: 'ur-PK-AsadNeural',    female: 'ur-PK-UzmaNeural' },
  'hi':    { male: 'hi-IN-MadhurNeural',  female: 'hi-IN-SwaraNeural' },
  'id':    { male: 'id-ID-ArdiNeural',    female: 'id-ID-GadisNeural' },
  'nl':    { male: 'nl-NL-MaartenNeural', female: 'nl-NL-ColetteNeural' },
  'pl':    { male: 'pl-PL-MarekNeural',   female: 'pl-PL-ZofiaNeural' },
  'sv':    { male: 'sv-SE-MattiasNeural', female: 'sv-SE-SofieNeural' },
  'he':    { male: 'he-IL-AvriNeural',    female: 'he-IL-HilaNeural' },
  'uk':    { male: 'uk-UA-OstapNeural',   female: 'uk-UA-PolinaNeural' },
  'el':    { male: 'el-GR-NestorasNeural',female: 'el-GR-AthinaNeural' },
  'th':    { male: 'th-TH-NiwatNeural',   female: 'th-TH-PremwadeeNeural' },
  'vi':    { male: 'vi-VN-NamMinhNeural', female: 'vi-VN-HoaiMyNeural' }
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function pickVoiceName(lang, gender) {
  const key = String(lang || 'en').toLowerCase().trim().replace('_', '-');
  const base = key.split('-')[0];
  const pair = VOICE_MAP[key] || VOICE_MAP[base] || VOICE_MAP['en'];
  return gender === 'female' ? pair.female : pair.male;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const text = String(req.query.text || '').trim().slice(0, 600);
  const lang = String(req.query.lang || 'en').trim();
  const gender = String(req.query.gender || 'male').toLowerCase() === 'female' ? 'female' : 'male';

  if (!text) return res.status(400).json({ error: 'Missing text parameter' });

  const voiceName = pickVoiceName(lang, gender);

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text));

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const audioBuffer = Buffer.concat(chunks);
    if (!audioBuffer.length) {
      return res.status(502).json({ error: 'Empty audio stream' });
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    return res.status(200).send(audioBuffer);
  } catch (err) {
    return res.status(502).json({ error: 'TTS failed', detail: String(err && err.message || err) });
  }
}
