import { useEffect, useRef, useState } from 'react';

// cnation-3d 캐릭터 보관함의 "콕이"(id: kogi) — 사용법: cnation-3d/docs/USAGE.md (C. React 방식)
const SCRIPT_SRC = 'https://civilizednation.github.io/cnation-3d/cnation-3d.js';

// 혼자서 계속 돌아가며 보여줄 동작과 말풍선 (멈춰 있는 idle은 빼서 늘 움직이게)
const MOTIONS = [
  { motion: 'wave', say: '안녕! 👋' },
  { motion: 'walk', say: '총총총' },
  { motion: 'swing', say: '스매시! 🏸' },
  { motion: 'hop', say: '깡충깡충' },
  { motion: 'cheer', say: '만세!' },
  { motion: 'swing', say: '한 번 더!' },
  { motion: 'walk', say: '코트로 출발' },
  { motion: 'cheer', say: '이겼다! 🎉' },
];
const STEP_MS = 3200;

let loading = null;
function loadCnation3D() {
  if (window.Cnation3D) return Promise.resolve(window.Cnation3D);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => (window.Cnation3D ? resolve(window.Cnation3D) : reject(new Error('Cnation3D 없음')));
      s.onerror = () => { loading = null; reject(new Error('cnation-3d 스크립트를 불러오지 못함')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

export default function Kogi3D() {
  const boxRef = useRef(null);
  const instRef = useRef(null);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);

  // 캐릭터 띄우기 (화면을 떠나면 정리)
  useEffect(() => {
    let alive = true;
    loadCnation3D()
      .then((api) => {
        if (!alive || !boxRef.current) return;
        instRef.current = api.mountInline(boxRef.current, { character: 'kogi', motion: MOTIONS[0].motion });
        if (!instRef.current) setFailed(true);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      instRef.current?.destroy();
      instRef.current = null;
    };
  }, []);

  // 동작 바꾸기 + 몇 초마다 다음 동작으로
  useEffect(() => {
    instRef.current?.play(MOTIONS[step].motion);
    const t = setTimeout(() => setStep((s) => (s + 1) % MOTIONS.length), STEP_MS);
    return () => clearTimeout(t);
  }, [step]);

  if (failed) return null; // 스크립트를 못 받으면(오프라인 등) 조용히 숨김

  return (
    <button className="kogi-stage" onClick={() => setStep((s) => (s + 1) % MOTIONS.length)} aria-label="콕이 동작 바꾸기">
      <span key={step} className="kogi-bubble">{MOTIONS[step].say}</span>
      <div ref={boxRef} className="kogi-canvas" />
    </button>
  );
}
