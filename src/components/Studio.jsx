import { useEffect, useRef, useState } from 'react';
import { CHARACTERS, DEMO_SCRIPT, attachPlaces, estimateSeconds } from '../engine/scripts.js';
import { drawBackground, drawCharacter } from '../engine/draw.js';
import { getAudio, startMusic, stopMusic, playSfx } from '../engine/audio.js';

const WORKER_URL = import.meta.env.VITE_WORKER_URL || '';
const W = 1280;
const H = 720;
const LENGTHS = [
  { value: 30, label: '30 seconds' },
  { value: 60, label: '1 minute' },
  { value: 120, label: '2 minutes' },
  { value: 300, label: '5 minutes' },
  { value: 600, label: '10 minutes (max)' },
];
const SPEAKER_KEYS = Object.keys(CHARACTERS);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- script text <-> lines ----
function linesToText(lines) {
  return lines.map((l) => `${l.speaker}: ${l.text}`).join('\n');
}
function textToLines(text) {
  return text
    .split('\n')
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/^([a-zA-Z]+)\s*:\s*(.+)$/);
      if (m && CHARACTERS[m[1].toLowerCase()]) return { speaker: m[1].toLowerCase(), text: m[2] };
      return { speaker: 'narrator', text: raw };
    });
}

function speakLine(line, lang) {
  return new Promise((resolve) => {
    const est = Math.max(1500, line.text.length * 90);
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    setTimeout(finish, est * 2 + 2000);
    if (!('speechSynthesis' in window)) { setTimeout(finish, est); return; }
    const u = new SpeechSynthesisUtterance(line.text);
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
    const c = CHARACTERS[line.speaker] || CHARACTERS.narrator;
    u.pitch = c.voicePitch;
    u.rate = c.voiceRate;
    u.onend = finish;
    u.onerror = finish;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

export default function Studio({ onBack }) {
  const [step, setStep] = useState(1);
  const [idea, setIdea] = useState('A parrot and a rabbit become best friends in the jungle');
  const [lang, setLang] = useState('en');
  const [secs, setSecs] = useState(60);
  const [scriptText, setScriptText] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [title, setTitle] = useState('Learn with Friends!');
  const [isDemo, setIsDemo] = useState(!WORKER_URL);

  const canvasRef = useRef(null);
  const thumbRef = useRef(null);
  const liveRef = useRef({ lines: [], idx: -1, speaker: null, talking: false, runId: 0 });
  const rafRef = useRef(0);
  const recorderRef = useRef(null);
  const destRef = useRef(null);

  // ---- drawing loop (always running while on step 3) ----
  useEffect(() => {
    if (step !== 3) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const start = performance.now();
    const frame = () => {
      const t = (performance.now() - start) / 1000;
      const live = liveRef.current;
      const cur = live.lines[live.idx];
      drawBackground(ctx, W, H, cur ? cur.place : 'jungle', t);
      // characters: all characters in the script, spaced evenly
      const cast = [...new Set(live.lines.map((l) => l.speaker))].filter((k) => k !== 'narrator');
      cast.forEach((key, i) => {
        const x = cast.length === 1 ? W / 2 : W * (0.3 + (0.4 * i) / (cast.length - 1));
        const talking = live.talking && live.speaker === key;
        drawCharacter(ctx, key, x, H * 0.42, talking ? 95 : 80, {
          talking, t, bounce: talking ? Math.abs(Math.sin(t * 6)) * 18 : 0,
        });
      });
      // subtitle at the bottom centre, no speaker name shown
      if (cur) {
        ctx.font = 'bold 36px system-ui, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.fillStyle = '#ffffff';
        ctx.strokeText(cur.text, W / 2, H - 50, W * 0.9);
        ctx.fillText(cur.text, W / 2, H - 50, W * 0.9);
      }
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [step]);

  // ---- script generation ----
  async function generateScript() {
    setBusy(true);
    setStatus('Writing your script…');
    try {
      if (WORKER_URL) {
        const res = await fetch(WORKER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idea, lang, seconds: secs }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Script service error');
        setScriptText(linesToText(data.lines));
        setIsDemo(false);
        setStatus('Script ready. Check it and edit if you like.');
      } else {
        setScriptText(linesToText(DEMO_SCRIPT));
        setIsDemo(true);
        setStatus('Demo script loaded (AI is not connected yet). Connect the Gemini proxy to get a full script.');
      }
      setStep(2);
    } catch (e) {
      setStatus('Could not write the script: ' + e.message);
    } finally {
      setBusy(false);
    }
  }

  // ---- playback ----
  function speechAvailable() { return 'speechSynthesis' in window; }

  async function play() {
    const lines = attachPlaces(textToLines(scriptText));
    if (!lines.length) { setStatus('The script is empty.'); return; }
    getAudio();
    stopAll();
    const live = liveRef.current;
    live.lines = lines; live.idx = -1; live.speaker = null; live.talking = false;
    const myRun = live.runId;
    setPlaying(true);
    startMusic();
    setStatus(speechAvailable() ? 'Playing…' : 'Your browser has no voice support. Subtitles only.');
    for (let i = 0; i < lines.length; i++) {
      if (liveRef.current.runId !== myRun) return;
      const line = lines[i];
      live.idx = i; live.speaker = line.speaker === 'narrator' ? null : line.speaker; live.talking = true;
      if (i === 0) playSfx('pop');
      await speakLine(line, lang);
      live.talking = false; live.speaker = null;
      await sleep(350);
    }
    if (liveRef.current.runId === myRun) {
      await sleep(1000);
      live.idx = -1;
      stopMusic();
      setPlaying(false);
      setStatus('Preview finished.');
    }
  }

  function stopAll() {
    liveRef.current.runId++;
    if (speechAvailable()) speechSynthesis.cancel();
    stopMusic();
    liveRef.current.talking = false;
    setPlaying(false);
  }

  // ---- recording (canvas video + music; browser voice is not captured) ----
  async function record() {
    if (!window.MediaRecorder) { setStatus('Recording needs Google Chrome.'); return; }
    const { ctx: ac, master } = getAudio();
    const dest = ac.createMediaStreamDestination();
    master.connect(dest);
    destRef.current = dest;
    const stream = new MediaStream([
      ...canvasRef.current.captureStream(30).getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);
    const mime = ['video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const chunks = [];
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      master.disconnect(dest);
      setVideoUrl(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })));
      setStatus('Video ready. Download it below.');
    };
    recorderRef.current = rec;
    setVideoUrl('');
    setStatus('Recording… (the browser voice is not part of the recording; use a voice engine later for narration in the file).');
    rec.start();
    await play();
    rec.stop();
  }

  // ---- thumbnail ----
  useEffect(() => {
    if (step !== 4) return;
    const ctx = thumbRef.current.getContext('2d');
    const g = ctx.createRadialGradient(W * 0.6, H * 0.4, 50, W * 0.5, H * 0.5, W * 0.8);
    g.addColorStop(0, '#ffe066');
    g.addColorStop(1, '#5cbeeb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.roundRect(40, 36, 420, 70, 16);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px system-ui, Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Watch to the end!', 250, 84);
    ctx.textAlign = 'left';
    ctx.font = 'bold 110px system-ui, Arial';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#000';
    ctx.strokeText(title.slice(0, 22), 50, 330, W * 0.6);
    ctx.fillStyle = '#fff3bf';
    ctx.fillText(title.slice(0, 22), 50, 330, W * 0.6);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, H - 64, W, 64);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, Arial';
    ctx.textAlign = 'center';
    ctx.fillText('YayaTV · Little Adventures, Big Imagination!', W / 2, H - 18);
  }, [step, title]);

  function downloadThumb() {
    thumbRef.current.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'yayatv-thumbnail.png';
      a.click();
    }, 'image/png');
  }

  const steps = ['Idea', 'Script', 'Preview & Record', 'Thumbnail'];

  return (
    <div className="studio">
      <div className="studio-top">
        <button className="link" onClick={onBack}>← Back to home</button>
        <div className="steps">
          {steps.map((s, i) => (
            <button key={s} className={`step ${step === i + 1 ? 'active' : ''}`} onClick={() => setStep(i + 1)}>
              <span>{i + 1}</span> {s}
            </button>
          ))}
        </div>
      </div>

      {isDemo && <div className="notice">Demo mode: the AI script service is not connected. You can still preview and record.</div>}
      {status && <div className="status">{status}</div>}

      {step === 1 && (
        <section className="card">
          <h2>1. Tell us your idea</h2>
          <label>Story idea</label>
          <textarea rows={3} value={idea} onChange={(e) => setIdea(e.target.value)} maxLength={300} />
          <div className="grid">
            <div>
              <label>Script language</label>
              <select value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>
            <div>
              <label>Length</label>
              <select value={secs} onChange={(e) => setSecs(Number(e.target.value))}>
                {LENGTHS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          </div>
          <button className="primary" disabled={busy || !idea.trim()} onClick={generateScript}>
            {busy ? 'Writing…' : 'Create script →'}
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>2. Check and edit the script</h2>
          <p className="muted">Each line is <b>speaker: text</b>. Speakers: {SPEAKER_KEYS.join(', ')}. About {Math.round(estimateSeconds(textToLines(scriptText)))} seconds.</p>
          <textarea className="script" rows={14} value={scriptText} onChange={(e) => setScriptText(e.target.value)} />
          <div className="row">
            <button onClick={() => setStep(1)}>← Back</button>
            <button className="primary" onClick={() => setStep(3)}>Looks good → Preview</button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="card">
          <h2>3. Preview and record</h2>
          <canvas ref={canvasRef} width={W} height={H} className="stage" />
          <div className="row">
            <button className="green" disabled={playing} onClick={play}>▶ Play preview</button>
            <button className="red" disabled={playing} onClick={record}>⏺ Record video</button>
            <button className="gray" onClick={stopAll}>■ Stop</button>
          </div>
          {videoUrl && (
            <div className="result">
              <video src={videoUrl} controls />
              <a className="download" href={videoUrl} download="yayatv-video.webm">Download video (.webm)</a>
            </div>
          )}
          <div className="row">
            <button onClick={() => setStep(2)}>← Edit script</button>
            <button className="primary" onClick={() => setStep(4)}>Next: thumbnail →</button>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="card">
          <h2>4. Thumbnail</h2>
          <label>Thumbnail title (short, 2–4 words)</label>
          <input type="text" value={title} maxLength={22} onChange={(e) => setTitle(e.target.value)} />
          <canvas ref={thumbRef} width={W} height={H} className="stage" />
          <div className="row">
            <button className="primary" onClick={downloadThumb}>Download thumbnail (.png)</button>
            <button onClick={() => setStep(3)}>← Back</button>
          </div>
        </section>
      )}
    </div>
  );
}
