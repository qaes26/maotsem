import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaFutbol,
  FaHome,
  FaRandom,
  FaEye,
  FaCheck,
  FaTimes,
  FaUnlockAlt,
  FaRedo,
  FaQuestionCircle,
  FaLightbulb,
  FaTrophy,
} from 'react-icons/fa';
import gameApi from '../services/gameApi';
import sound from '../utils/soundEffects';
import { FALLBACK_CATEGORY_IMAGE } from './GameSetupPage';

const POINTS_4_HINTS = [800, 600, 400, 200];
const POINTS_3_HINTS = [600, 400, 200];

const DEFAULT_HINT_LABELS_4 = [
  'أين لعب؟ (المحطات والأندية)',
  'تصريح شهير أو قصة لافتة',
  'ألقاب وإنجازات وأرقام',
  'التلميح الحاسم (من أنا؟)',
];

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getPointScale(player) {
  const len = player?.chapters?.length || 4;
  return len >= 4 ? POINTS_4_HINTS : POINTS_3_HINTS;
}

export default function StoriesPage() {
  const navigate = useNavigate();

  const [allPlayers, setAllPlayers] = useState([]);
  const [deck, setDeck] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);

  const [unlockedChapters, setUnlockedChapters] = useState(1); // 1 -> 800, 2 -> 600, 3 -> 400, 4 -> 200
  const [revealedAtLevel, setRevealedAtLevel] = useState(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [isSessionFinished, setIsSessionFinished] = useState(false);

  const [teamNames, setTeamNames] = useState({
    teamA: 'الفريق الأول',
    teamB: 'الفريق الثاني',
  });
  const [scores, setScores] = useState({ teamA: 0, teamB: 0 });
  const [currentTurn, setCurrentTurn] = useState('teamA');

  useEffect(() => {
    gameApi
      .getStories()
      .then((list) => {
        let extra = [];
        try {
          extra = JSON.parse(localStorage.getItem('admin_custom_stories') || '[]');
        } catch {}
        const byId = new Map();
        for (const item of [...(Array.isArray(extra) ? extra : []), ...(list || [])]) {
          if (item?.id) byId.set(item.id, item);
        }
        const merged = Array.from(byId.values());
        const playersOnly = merged.filter(
          (s) => s.category === 'player-story' || s.categoryName === 'قصص لاعبين'
        );
        const pool = playersOnly.length > 0 ? playersOnly : merged;
        if (pool.length > 0) {
          setAllPlayers(pool);
          setDeck(shuffleArray(pool));
          setCurrentIndex(0);
          setRoundNumber(1);
        }
      })
      .catch(() => {});
  }, []);

  const activePlayer = deck[currentIndex] || null;
  const pointScale = getPointScale(activePlayer);
  const totalHints = activePlayer?.chapters?.length || 4;
  const activeLevel = revealedAtLevel ?? unlockedChapters;
  const currentPoints = pointScale[Math.min(activeLevel - 1, pointScale.length - 1)] || 200;

  const resetRoundState = () => {
    setUnlockedChapters(1);
    setRevealedAtLevel(null);
    setIsAnswerRevealed(false);
  };

  // Swap current unplayed card with another random remaining player in the shuffled deck
  const handleSwapRandomPlayer = () => {
    if (deck.length <= 1 || currentIndex >= deck.length - 1) return;
    sound.playWhistle();
    const remainingStart = currentIndex + 1;
    const swapIdx = remainingStart + Math.floor(Math.random() * (deck.length - remainingStart));
    setDeck((prev) => {
      const copy = [...prev];
      [copy[currentIndex], copy[swapIdx]] = [copy[swapIdx], copy[currentIndex]];
      return copy;
    });
    resetRoundState();
  };

  const handleUnlockNextHint = () => {
    if (!activePlayer || isAnswerRevealed) return;
    if (unlockedChapters < totalHints) {
      sound.playWhistle();
      setUnlockedChapters((c) => c + 1);
    }
  };

  const handleAwardTeam = (winner) => {
    if (!activePlayer) return;
    if (winner === 'teamA' || winner === 'teamB') {
      sound.playCorrect();
      setScores((prev) => ({
        ...prev,
        [winner]: prev[winner] + currentPoints,
      }));
    } else {
      sound.playWrong();
    }

    setCurrentTurn((t) => (t === 'teamA' ? 'teamB' : 'teamA'));

    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setRoundNumber((r) => r + 1);
      resetRoundState();
    } else {
      setIsSessionFinished(true);
    }
  };

  const handleStartNewSession = () => {
    sound.playWhistle();
    setDeck(shuffleArray(allPlayers));
    setCurrentIndex(0);
    setRoundNumber(1);
    setScores({ teamA: 0, teamB: 0 });
    setCurrentTurn('teamA');
    setIsSessionFinished(false);
    resetRoundState();
  };

  if (allPlayers.length === 0 || (!activePlayer && !isSessionFinished)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-2xl shadow-lg border border-amber-500/30">
            <FaFutbol />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black text-white">قصة لاعب — من أنا؟</h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                🎲 جولات عشوائية ({deck.length} لاعب • 4 تلميحات)
              </span>
            </div>
            <p className="text-xs text-white/55">
              في كل جولة يظهر لاعب عشوائي جديد بـ 4 تلميحات (أين لعب، تصريح شهير، أرقام، التلميح الحاسم) — كلما كشفته أسرع ربحت نقاطاً أعلى!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isSessionFinished && deck.length - currentIndex > 1 && (
            <button
              onClick={handleSwapRandomPlayer}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black text-xs font-black flex items-center gap-1.5 transition-all border border-amber-500/40"
            >
              <FaRandom />
              <span>تبديل للاعب عشوائي آخر</span>
            </button>
          )}
          <button
            onClick={handleStartNewSession}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-bold flex items-center gap-1.5 border border-white/10"
          >
            <FaRedo />
            <span>جولة عشوائية جديدة</span>
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-bold flex items-center gap-2 border border-white/10"
          >
            <FaHome />
            <span>الرئيسية</span>
          </button>
        </div>
      </div>

      {/* Scoreboard */}
      <div className="grid grid-cols-2 gap-4">
        <div
          className={`p-4 rounded-3xl glass-card border-2 transition-all ${
            currentTurn === 'teamA' ? 'border-amber-400 bg-amber-500/10' : 'border-white/10 bg-white/5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <input
                type="text"
                value={teamNames.teamA}
                onChange={(e) => setTeamNames((p) => ({ ...p, teamA: e.target.value }))}
                className="bg-transparent text-sm font-black text-amber-400 focus:outline-none focus:border-b border-amber-400/50 w-full"
              />
              <div className="text-[10px] text-white/55">
                {currentTurn === 'teamA' ? '🎯 دوركم الآن' : 'الفريق الأول'}
              </div>
            </div>
            <div className="text-3xl font-black font-mono text-amber-400">{scores.teamA}</div>
          </div>
        </div>

        <div
          className={`p-4 rounded-3xl glass-card border-2 transition-all ${
            currentTurn === 'teamB' ? 'border-cyan-400 bg-cyan-500/10' : 'border-white/10 bg-white/5'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <input
                type="text"
                value={teamNames.teamB}
                onChange={(e) => setTeamNames((p) => ({ ...p, teamB: e.target.value }))}
                className="bg-transparent text-sm font-black text-cyan-400 focus:outline-none focus:border-b border-cyan-400/50 w-full"
              />
              <div className="text-[10px] text-white/55">
                {currentTurn === 'teamB' ? '🎯 دوركم الآن' : 'الفريق الثاني'}
              </div>
            </div>
            <div className="text-3xl font-black font-mono text-cyan-400">{scores.teamB}</div>
          </div>
        </div>
      </div>

      {/* Session Completed View OR Active Random Player Round */}
      {isSessionFinished ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card rounded-3xl p-8 sm:p-10 border-2 border-amber-400/50 text-center space-y-5 shadow-2xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-3xl mx-auto border border-amber-400/40">
            <FaTrophy />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            اكتملت جميع الجولات ({deck.length} لاعباً)!
          </h2>
          <p className="text-sm text-white/75">
            {scores.teamA === scores.teamB
              ? 'انتهت المواجهة بالتعادل المثير بين الفريقين!'
              : `الفائز في التحدي: ${scores.teamA > scores.teamB ? teamNames.teamA : teamNames.teamB}`}
          </p>
          <button
            onClick={handleStartNewSession}
            className="px-8 py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-xl hover:brightness-110 transition-all inline-flex items-center gap-2"
          >
            <FaRandom />
            <span>بدء تحدي جديد (ترتيب عشوائي جديد)</span>
          </button>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activePlayer.id}-${roundNumber}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="glass-card rounded-3xl overflow-hidden border-2 border-amber-500/35 shadow-2xl"
          >
            {/* Hero Image Header */}
            <div className="relative h-48 sm:h-56 w-full">
              <img
                src={(isAnswerRevealed && activePlayer.revealImage) || activePlayer.image || FALLBACK_CATEGORY_IMAGE}
                alt={`الجولة ${roundNumber}`}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_CATEGORY_IMAGE;
                }}
                className={`w-full h-full object-cover transition-all duration-500 ${
                  !isAnswerRevealed ? 'brightness-75' : ''
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/20" />

              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-black/75 text-xs font-mono font-bold text-amber-300 border border-white/15">
                  الجولة {roundNumber} من {deck.length}
                </span>
              </div>

              <div className="absolute top-3 right-3 flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-black shadow">
                  ⚽ قصة لاعب عشوائية
                </span>
                <span className="px-3 py-1 rounded-full bg-black/75 text-emerald-300 text-xs font-black border border-emerald-400/40">
                  الجائزة الحالية: {currentPoints} نقطة
                </span>
              </div>

              <div className="absolute bottom-4 right-4 left-4">
                {!isAnswerRevealed ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold mb-1.5">
                      <FaQuestionCircle />
                      <span>من هو لاعب الجولة {roundNumber}؟</span>
                    </div>
                    <h2 className="text-xl sm:text-3xl font-black text-white drop-shadow">
                      اكشف التلميحات الأربعة واعرف اللاعب
                    </h2>
                  </>
                ) : (
                  <>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold mb-1.5">
                      <span>✓ تمت الإجابة — الجولة {roundNumber}</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white drop-shadow">
                      {activePlayer.answer}
                    </h2>
                  </>
                )}
              </div>
            </div>

            {/* Hints Progress Strip */}
            <div className="px-6 pt-5 pb-1">
              <div className="grid grid-cols-4 gap-2">
                {pointScale.map((pts, idx) => {
                  const unlocked = idx < unlockedChapters;
                  const isCurrentTier = idx + 1 === activeLevel;
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl px-2 py-2 text-center border transition-all ${
                        isCurrentTier
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow'
                          : unlocked
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            : 'bg-white/[0.03] border-white/10 text-white/40'
                      }`}
                    >
                      <div className="text-[10px] font-bold">تلميح {idx + 1}</div>
                      <div className="text-xs sm:text-sm font-black font-mono">{pts} نقطة</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4 Progressive Hints Body */}
            <div className="p-6 sm:p-8 pt-4 space-y-5">
              <div className="space-y-3">
                {(activePlayer.chapters || []).map((hintText, idx) => {
                  const isUnlocked = idx < unlockedChapters;
                  const pts = pointScale[idx] || 200;
                  const hintLabel = activePlayer.hintLabels?.[idx] || DEFAULT_HINT_LABELS_4[idx];

                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border-2 transition-all ${
                        isUnlocked
                          ? 'bg-white/5 border-amber-400/40 shadow-md'
                          : 'bg-white/[0.02] border-dashed border-white/10 opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <FaLightbulb className={isUnlocked ? 'text-amber-400' : 'text-white/30'} />
                          <span>
                            التلميح {idx + 1} — {hintLabel} ({pts} نقطة)
                          </span>
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isUnlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/50'
                          }`}
                        >
                          {isUnlocked ? 'مكشوف ✓' : 'مقفل 🔒'}
                        </span>
                      </div>
                      {isUnlocked ? (
                        <p className="text-sm sm:text-base font-bold text-white leading-relaxed">{hintText}</p>
                      ) : (
                        <p className="text-xs text-white/40">
                          اضغط «كشف التلميح التالي» إذا احتجتم معلومة إضافية ({pts} نقطة)
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3 flex-wrap pt-2">
                {!isAnswerRevealed && unlockedChapters < totalHints && (
                  <button
                    onClick={handleUnlockNextHint}
                    className="px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-amber-300 border border-amber-400/40 font-black text-sm flex items-center gap-2 transition-all"
                  >
                    <FaUnlockAlt />
                    <span>
                      كشف التلميح التالي ({unlockedChapters + 1}/{totalHints} — تصبح الجائزة{' '}
                      {pointScale[unlockedChapters] || 200})
                    </span>
                  </button>
                )}

                {!isAnswerRevealed && (
                  <button
                    onClick={() => {
                      setRevealedAtLevel(unlockedChapters);
                      setIsAnswerRevealed(true);
                      setUnlockedChapters(totalHints);
                      sound.playWhistle();
                    }}
                    className="px-8 py-3.5 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-xl flex items-center gap-2 hover:brightness-110 transition-all"
                  >
                    <FaEye />
                    <span>كشف هوية اللاعب والإجابة المعتمدة 👁️</span>
                  </button>
                )}
              </div>

              {/* Revealed Answer & Next Round Referee Controls */}
              <AnimatePresence>
                {isAnswerRevealed && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4 pt-4 border-t border-white/10"
                  >
                    <div className="p-6 rounded-3xl bg-emerald-500/20 border-2 border-emerald-400/60 text-center space-y-2">
                      {activePlayer.revealImage && (
                        <img
                          src={activePlayer.revealImage}
                          alt={activePlayer.answer}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="w-24 h-24 rounded-2xl object-cover mx-auto border-2 border-emerald-400/70 shadow-lg mb-2"
                        />
                      )}
                      <span className="text-xs font-bold text-emerald-300 block">اللاعب الصحيح ✓</span>
                      <div className="text-2xl sm:text-3xl font-black text-white">{activePlayer.answer}</div>
                      {activePlayer.explanation && (
                        <p className="text-xs sm:text-sm text-white/80 pt-1">{activePlayer.explanation}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        onClick={() => handleAwardTeam('teamA')}
                        className="p-3.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-400/50 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <FaCheck />
                        <span>نقطة لـ {teamNames.teamA} (+{currentPoints}) → التالي</span>
                      </button>
                      <button
                        onClick={() => handleAwardTeam('teamB')}
                        className="p-3.5 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-400/50 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <FaCheck />
                        <span>نقطة لـ {teamNames.teamB} (+{currentPoints}) → التالي</span>
                      </button>
                      <button
                        onClick={() => handleAwardTeam(null)}
                        className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/15 text-white/70 hover:text-white border border-white/15 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <FaTimes />
                        <span>لم يعرفه أحد → لاعب جديد عشوائي</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
