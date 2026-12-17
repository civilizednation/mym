import { navigate } from '../router.js';
import { dateLabel } from '../date.js';
import { fmt } from '../settle.js';
import Kogi3D from './Kogi3D.jsx';

const MENU = [
  { to: '/settle', emoji: '💰', title: '코트비 엔빵', sub: '참석 체크하고 바로 정산', tone: 'mint' },
  { to: '/records', emoji: '📒', title: '모임 기록', sub: '날짜별 엔빵 내역', tone: 'sun' },
  { to: '/members', emoji: '👥', title: '멤버', sub: '추가 · 편집 · 삭제', tone: 'peach' },
];

export default function Home({ records, error }) {
  const latest = Object.values(records).sort((a, b) => b.date.localeCompare(a.date))[0];
  return (
    <div className="home">
      <div className="hero">
        <button className="hero-kogi-btn" onClick={() => navigate('/kogi')} aria-label="콕이 소개 보기">
          <img className="hero-kogi" src="/kogi.webp" alt="콕이" width="172" height="180" />
        </button>
        <h1 className="title">무석연합민턴</h1>
      </div>

      <nav className="menu">
        {MENU.map((m) => (
          <button key={m.to} className={`menu-card tone-${m.tone}`} onClick={() => navigate(m.to)}>
            <span className="menu-emoji">{m.emoji}</span>
            <span className="menu-text">
              <span className="menu-title">{m.title}</span>
              <span className="menu-sub">{m.sub}</span>
            </span>
            <span className="chev" aria-hidden="true">›</span>
          </button>
        ))}
      </nav>

      {latest && (
        <button className="latest" onClick={() => navigate(`/settle?date=${latest.date}`)}>
          최근 모임 · {dateLabel(latest.date)} · 참석 <b>{latest.result.headcount}명</b> · 총 <b>{fmt(latest.result.total)}위안</b>
        </button>
      )}

      <Kogi3D />

      <p className={`sync ${error ? 'err' : ''}`}>
        {error ? '⚠️ 서버 연결 오류 — 인터넷을 확인해 주세요' : '함께 치고, 함께 웃고, 함께 건강하게 🏸'}
      </p>
    </div>
  );
}
