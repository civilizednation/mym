import { useEffect, useRef } from 'react';

// cnation-3d 캐릭터 보관함의 "콕이"(id: kogi) — 사용법: cnation-3d/docs/USAGE.md (C. React 방식)
// 홈 화면 아래쪽을 좌우로 걸어다니다가, 멈출 때마다 스매시·만세·깡충·손 흔들기 중 하나를 해요.
const SCRIPT_SRC = 'https://civilizednation.github.io/cnation-3d/cnation-3d.js';

const ACTIONS = ['swing', 'cheer', 'hop', 'wave', 'swing', 'hop'];
const WALK_SPEED = 46; // px/초
const WALK_YAW = 1.05; // 걸을 때 3/4 옆모습(얼굴이 보이게)
const TURN_SEC = 0.35;
const ACTION_SEC = 2.6;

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

const rand = (a, b) => a + Math.random() * (b - a);

export default function Kogi3D() {
  const stageRef = useRef(null);
  const boxRef = useRef(null);
  const tapRef = useRef(() => {});

  useEffect(() => {
    let alive = true;
    let inst = null;
    let raf = 0;
    let actionIdx = Math.floor(Math.random() * ACTIONS.length);

    // 상태: walk(목표 지점까지 걷기) → turn(정면으로) → act(동작) → turn(옆으로) → walk ...
    const st = { x: 0, target: 0, yaw: 0, yawFrom: 0, yawTo: 0, mode: 'act', t: 0, next: null };

    const range = () => Math.max(0, (stageRef.current?.clientWidth || 0) - (boxRef.current?.offsetWidth || 0));
    const place = () => { if (boxRef.current) boxRef.current.style.transform = `translateX(${st.x}px)`; };

    function turnTo(yaw, next) {
      st.mode = 'turn'; st.t = 0; st.yawFrom = st.yaw; st.yawTo = yaw; st.next = next;
    }
    function startAct(motion) {
      st.mode = 'act'; st.t = 0;
      inst.play(motion || ACTIONS[actionIdx++ % ACTIONS.length]);
    }
    function startWalk() {
      const max = range();
      // 지금 위치에서 충분히 떨어진 곳을 다음 목표로
      let target = rand(0, max);
      if (Math.abs(target - st.x) < max * 0.35) target = st.x < max / 2 ? rand(max * 0.65, max) : rand(0, max * 0.35);
      st.target = target;
      inst.play('walk');
      turnTo(target > st.x ? WALK_YAW : -WALK_YAW, 'walk');
    }

    tapRef.current = () => {
      if (!inst) return;
      if (st.mode === 'act') { startAct(); return; }
      inst.play('idle');
      turnTo(0, 'act');
    };

    let last = 0;
    function loop(now) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      st.t += dt;
      if (st.mode === 'turn') {
        const k = Math.min(1, st.t / TURN_SEC);
        st.yaw = st.yawFrom + (st.yawTo - st.yawFrom) * (k * k * (3 - 2 * k));
        if (k >= 1) {
          if (st.next === 'walk') { st.mode = 'walk'; st.t = 0; } else startAct();
        }
      } else if (st.mode === 'walk') {
        const dir = Math.sign(st.target - st.x);
        st.x += dir * WALK_SPEED * dt;
        if (dir === 0 || Math.sign(st.target - st.x) !== dir) {
          st.x = st.target;
          inst.play('idle');
          turnTo(0, 'act');
        }
        place();
      } else if (st.mode === 'act' && st.t >= ACTION_SEC) {
        startWalk();
      }
      inst.character.rotation.y = st.yaw;
    }

    loadCnation3D()
      .then((api) => {
        if (!alive || !boxRef.current) return;
        inst = api.mountInline(boxRef.current, { character: 'kogi', motion: 'wave' });
        if (!inst) return;
        // 정면에서 손 흔들며 시작 → 잠시 후 걷기
        st.x = range() / 2;
        place();
        st.mode = 'act'; st.t = 0;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        raf = requestAnimationFrame(loop);
      })
      .catch(() => {});

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      inst?.destroy();
      tapRef.current = () => {};
    };
  }, []);

  return (
    <div ref={stageRef} className="kogi-stage" onClick={() => tapRef.current()} aria-hidden="true">
      <div ref={boxRef} className="kogi-canvas" />
    </div>
  );
}
