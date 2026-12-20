import { useEffect, useState } from 'react';

interface PreloaderProps {
  ready: boolean;
  onFinished: () => void;
}

export function Preloader({ ready, onFinished }: PreloaderProps) {
  const [progress, setProgress] = useState(18);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (ready) {
      setProgress(100);
      const t1 = window.setTimeout(() => setFading(true), 240);
      const t2 = window.setTimeout(() => onFinished(), 680);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    const interval = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 9 : prev));
    }, 120);
    return () => clearInterval(interval);
  }, [ready, onFinished]);

  return (
    <div
      className={`preloader-overlay ${fading ? 'preloader-fade-out' : ''}`}
      aria-label="Loading Matchday Arena"
    >
      <div className="preloader-stage">
        <div className="preloader-ball-wrap">
          <div className="preloader-ball">
            <svg viewBox="0 0 64 64" className="preloader-ball-svg" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
              <polygon points="32,18 43,26 39,39 25,39 21,26" fill="#0f172a" />
              <polygon points="32,3 40,10 32,18 24,10" fill="#0f172a" />
              <polygon points="60,24 53,34 43,26 48,15" fill="#0f172a" />
              <polygon points="4,24 16,15 21,26 11,34" fill="#0f172a" />
              <polygon points="15,55 18,43 25,39 29,51" fill="#0f172a" />
              <polygon points="49,55 35,51 39,39 46,43" fill="#0f172a" />
            </svg>
          </div>
          <div className="preloader-shadow" />
        </div>

        <div className="preloader-title">Matchday Arena</div>
        <div className="preloader-subtitle">Preparing 3D stadium &amp; live views</div>

        <div className="preloader-track">
          <div
            className="preloader-fill"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}
