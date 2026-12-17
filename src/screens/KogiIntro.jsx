import { useEffect, useRef, useState } from 'react';
import { goBack } from '../router.js';
import { loadCnation3D } from './Kogi3D.jsx';

// 콕이 소개 화면: 소개 영상 → 메인 캐릭터 사진 → 3D 콕이(동작 바꾸기 · 드래그로 돌려보기)
const MOTIONS = [
  { id: 'wave', label: '손 흔들기', emoji: '👋' },
  { id: 'swing', label: '스매시', emoji: '🏸' },
  { id: 'cheer', label: '만세', emoji: '🙌' },
  { id: 'hop', label: '깡충', emoji: '🐰' },
  { id: 'walk', label: '걷기', emoji: '👟' },
  { id: 'idle', label: '대기', emoji: '😌' },
];

function Viewer3D() {
  const boxRef = useRef(null);
  const instRef = useRef(null);
  const [motion, setMotion] = useState('wave');
  const [state, setState] = useState('loading'); // loading | ready | failed

  useEffect(() => {
    let alive = true;
    loadCnation3D()
      .then((api) => {
        if (!alive || !boxRef.current) return;
        // interactive: 손가락으로 돌려보기 · 두 손가락으로 확대/축소 (cnation-3d 갤러리와 같은 방식)
        instRef.current = api.mountInline(boxRef.current, { character: 'kogi', motion: 'wave', preset: 'hero', interactive: true });
        setState(instRef.current ? 'ready' : 'failed');
      })
      .catch(() => alive && setState('failed'));
    return () => {
      alive = false;
      instRef.current?.destroy();
      instRef.current = null;
    };
  }, []);

  const play = (id) => {
    setMotion(id);
    instRef.current?.play(id);
  };

  return (
    <section className="ki-card">
      <h2 className="ki-h2">3D 콕이 <span className="muted">· 돌려보고 움직여 보세요</span></h2>
      <div className="ki-viewer">
        <div ref={boxRef} className="ki-canvas" />
        {state === 'loading' && <p className="ki-msg muted">3D 콕이를 불러오는 중…</p>}
        {state === 'failed' && <p className="ki-msg muted">3D 콕이를 불러오지 못했어요.<br />인터넷 연결을 확인해 주세요.</p>}
        {state === 'ready' && <p className="ki-hint">👆 드래그해서 돌리기 · 두 손가락으로 확대</p>}
      </div>
      <div className="ki-motions">
        {MOTIONS.map((m) => (
          <button key={m.id} className={`ki-motion ${motion === m.id ? 'on' : ''}`} onClick={() => play(m.id)} disabled={state !== 'ready'}>
            <span className="ki-motion-emoji">{m.emoji}</span>
            {m.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function KogiIntro() {
  return (
    <div className="page kogi-intro">
      <header className="topbar">
        <h1>콕이 소개</h1>
        <button className="icon-btn ki-close" onClick={() => goBack('/')} aria-label="닫기">✕</button>
      </header>

      <main className="content">
        <video className="ki-video" src="/kogi-intro.mp4" poster="/kogi-intro-poster.webp" autoPlay muted loop playsInline preload="auto" width="854" height="480" />

        <section className="ki-card ki-profile">
          <img className="ki-main" src="/kogi-main.webp" alt="콕이" width="640" height="640" />
          <h2 className="ki-name">콕이 <span className="ki-en">Kogi</span></h2>
          <p className="ki-desc">무석연합민턴의 마스코트, 셔틀콕 콕이예요. 깃털 왕관에 초록 헤어밴드와 운동화, 손에는 라켓! 스매시도 하고 만세도 하며 일요일 코트를 지켜요.</p>
          <div className="ki-tags"><span>#셔틀콕</span><span>#배드민턴</span><span>#마스코트</span></div>
        </section>

        <Viewer3D />

        <button className="btn primary ki-home" onClick={() => goBack('/')}>🏠 홈으로</button>
      </main>
    </div>
  );
}
