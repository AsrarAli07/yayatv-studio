import { useState } from 'react';
import Studio from './components/Studio.jsx';

export default function App() {
  const [page, setPage] = useState('home');

  if (page === 'studio') return <Studio onBack={() => setPage('home')} />;

  return (
    <div className="home">
      <header className="nav">
        <img src="/logo.png" alt="YayaTV" className="brand-logo" />
        <button className="primary small" onClick={() => setPage('studio')}>Open Studio</button>
      </header>

      <section className="hero">
        <div>
          <h1>Make kids learning videos in minutes</h1>
          <p>Type an idea, get a script, preview the animation with narration and music, then download your video and thumbnail. Free to use.</p>
          <div className="row">
            <button className="primary" onClick={() => setPage('studio')}>Start creating →</button>
          </div>
        </div>
        <img src="/logo.png" alt="" className="hero-logo" />
      </section>

      <section className="features">
        <div className="feature"><h3>1. Your idea</h3><p>Write one sentence. Choose English or Hindi and a length from 30 seconds to 10 minutes.</p></div>
        <div className="feature"><h3>2. AI script</h3><p>A script is written for you. Edit any line before you preview.</p></div>
        <div className="feature"><h3>3. Preview & record</h3><p>Watch the animated story with music and subtitles, then download the video.</p></div>
        <div className="feature"><h3>4. Thumbnail</h3><p>Make a bright thumbnail with a short hook, and download it as a PNG.</p></div>
      </section>

      <footer className="foot">YayaTV · Little Adventures, Big Imagination!</footer>
    </div>
  );
}
