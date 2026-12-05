import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaBookOpen,
  FaHome,
  FaRandom,
  FaSearch,
  FaEye,
  FaCheck,
  FaTimes,
  FaChevronRight,
  FaChevronLeft,
  FaUnlockAlt,
  FaRedo,
  FaLayerGroup,
  FaQuestionCircle,
  FaLightbulb,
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

function getPointScale(story) {
  const len = story?.chapters?.length || 4;
  return len >= 4 ? POINTS_4_HINTS : POINTS_3_HINTS;
}

export default function StoriesPage() {
  const navigate = useNavigate();

  const [stories, setStories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('قصص لاعبين');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCatalog, setShowCatalog] = useState(true);

  const [activeStory, setActiveStory] = useState(null);
  const [unlockedChapters, setUnlockedChapters] = useState(1); // 1 -> 800, 2 -> 600, 3 -> 400, 4 -> 200
  const [revealedAtLevel, setRevealedAtLevel] = useState(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [playedIds, setPlayedIds] = useState(new Set());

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
        if (merged.length > 0) {
          setStories(merged);
          const firstPlayer = merged.find((s) => s.categoryName === 'قصص لاعبين');
          if (firstPlayer) {
            setSelectedCategory('قصص لاعبين');
            setActiveStory(firstPlayer);
          } else {
            setSelectedCategory('الكل');
            setActiveStory(merged[0]);
          }
        }
      })
      .catch(() => {});
  }, []);

  const categories = useMemo(() => {
    const names = Array.from(new Set(stories.map((s) => s.categoryName).filter(Boolean)));
    const ordered = names.includes('قصص لاعبين')
      ? ['قصص لاعبين', ...names.filter((n) => n !== 'قصص لاعبين')]
      : names;
    return [...ordered, 'الكل'];
  }, [stories]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
      const catOk = selectedCategory === 'الكل' || s.categoryName === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return `${s.title || ''} ${s.answer || ''} ${s.playerNumber || ''} ${s.categoryName || ''} ${(s.chapters || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [stories, selectedCategory, searchQuery]);

  const playerCount = useMemo(
    () => stories.filter((s) => s.category === 'player-story' || s.categoryName === 'قصص لاعبين').length,
    [stories]
  );

  const selectStory = (story) => {
    if (!story) return;
    setActiveStory(story);
    setUnlockedChapters(1);
    setRevealedAtLevel(null);
    setIsAnswerRevealed(false);
  };

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    setShowCatalog(true);
    const matching = stories.filter((s) => cat === 'الكل' || s.categoryName === cat);
    if (matching.length > 0 && activeStory && cat !== 'الكل' && activeStory.categoryName !== cat) {
      const nextUnplayed = matching.find((s) => !playedIds.has(s.id));
      selectStory(nextUnplayed || matching[0]);
    }
  };

  const activePool = filteredStories.length > 0 ? filteredStories : stories;

  const handlePickRandom = () => {
    if (activePool.length === 0) return;
    const unplayed = activePool.filter((s) => !playedIds.has(s.id) && s.id !== activeStory?.id);
    const list = unplayed.length > 0 ? unplayed : activePool.filter((s) => s.id !== activeStory?.id);
    const poolToUse = list.length > 0 ? list : activePool;
    const chosen = poolToUse[Math.floor(Math.random() * poolToUse.length)];
    selectStory(chosen);
  };

  const handleStep = (delta) => {
    if (!activeStory || activePool.length === 0) return;
    const idx = activePool.findIndex((s) => s.id === activeStory.id);
    const safeIdx = idx === -1 ? 0 : idx;
    const nextIdx = (safeIdx + delta + activePool.length) % activePool.length;
    selectStory(activePool[nextIdx]);
  };

  const handleUnlockNextHint = () => {
    if (!activeStory || isAnswerRevealed) return;
    const maxLen = activeStory.chapters?.length || 4;
    if (unlockedChapters < maxLen) {
      sound.playWhistle();
      setUnlockedChapters((c) => c + 1);
    }
  };

  const pointScale = getPointScale(activeStory);
  const activeLevel = revealedAtLevel ?? unlockedChapters;
  const currentPoints = pointScale[Math.min(activeLevel - 1, pointScale.length - 1)] || 200;

  const handleAwardTeam = (winner) => {
    if (!activeStory) return;
    if (winner === 'teamA' || winner === 'teamB') {
      sound.playCorrect();
      setScores((prev) => ({
        ...prev,
        [winner]: prev[winner] + currentPoints,
      }));
    } else {
      sound.playWrong();
    }

    const nextPlayed = new Set(playedIds);
    nextPlayed.add(activeStory.id);
    setPlayedIds(nextPlayed);
    setCurrentTurn((t) => (t === 'teamA' ? 'teamB' : 'teamA'));

    const idx = activePool.findIndex((s) => s.id === activeStory.id);
    const nextStory = activePool[(idx + 1) % (activePool.length || 1)];
    if (nextStory) selectStory(nextStory);
  };

  const handleResetGame = () => {
    setScores({ teamA: 0, teamB: 0 });
    setPlayedIds(new Set());
    setCurrentTurn('teamA');
    if (activePool.length > 0) selectStory(activePool[0]);
  };

  if (!activeStory) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentIdx = Math.max(0, activePool.findIndex((s) => s.id === activeStory.id));
  const totalHints = activeStory.chapters?.length || 4;
  const isPlayerCategory =
    activeStory.category === 'player-story' || activeStory.categoryName === 'قصص لاعبين';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-2xl shadow-lg border border-amber-500/30">
            <FaBookOpen />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black text-white">قصة لاعب والقصص (4 تلميحات)</h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                ⚽ {playerCount} لاعب + {stories.length - playerCount} قصة • 800 / 600 / 400 / 200
              </span>
            </div>
            <p className="text-xs text-white/55">
              لكل لاعب 4 تلميحات (أين لعب، تصريح شهير أو قصة، ألقاب وأرقام، التلميح الحاسم) — كلما كشفت الإجابة أبكر كسبت نقاطاً أعلى!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handlePickRandom}
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black text-xs font-black flex items-center gap-1.5 transition-all border border-amber-500/40"
          >
            <FaRandom />
            <span>{selectedCategory === 'قصص لاعبين' ? 'لاعب عشوائي' : 'قصة عشوائية'}</span>
          </button>
          <button
            onClick={handleResetGame}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-bold flex items-center gap-1.5 border border-white/10"
          >
            <FaRedo />
            <span>تصفير النقاط</span>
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

      {/* Category Filter + Catalog Browser */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 border border-white/10 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <FaSearch className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 text-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم اللاعب (#25) أو النادي أو التلميح أو نوع القصة..."
              className="w-full pr-10 pl-4 py-2.5 rounded-2xl bg-black/30 border border-white/15 text-xs sm:text-sm text-white placeholder-white/40 focus:outline-none focus:border-amber-400"
            />
          </div>

          <button
            onClick={() => setShowCatalog((v) => !v)}
            className="px-4 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white/80 flex items-center justify-center gap-2 transition-all"
          >
            <FaLayerGroup />
            <span>
              {showCatalog
                ? `إخفاء القائمة (${filteredStories.length})`
                : `استعراض القائمة (${filteredStories.length})`}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const count = cat === 'الكل' ? stories.length : stories.filter((s) => s.categoryName === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  active
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md'
                    : 'bg-white/5 hover:bg-white/10 text-white/75 border-white/10'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active ? 'bg-black/20 text-black' : 'bg-white/10 text-white/60'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {showCatalog && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[290px] overflow-y-auto pl-1 pt-1">
            {filteredStories.map((st, mapIdx) => {
              const isSelected = activeStory.id === st.id;
              const isDone = playedIds.has(st.id);
              const badgeLabel = st.playerNumber ? `#${st.playerNumber}` : `#${mapIdx + 1}`;
              return (
                <button
                  key={st.id}
                  onClick={() => selectStory(st)}
                  className={`group text-right rounded-2xl overflow-hidden border-2 transition-all flex flex-col bg-slate-900/70 ${
                    isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/40 shadow-lg'
                      : isDone
                        ? 'border-emerald-500/35 opacity-70'
                        : 'border-white/10 hover:border-amber-400/50'
                  }`}
                >
                  <div className="relative h-20 w-full overflow-hidden">
                    <img
                      src={st.image || FALLBACK_CATEGORY_IMAGE}
                      alt={st.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_CATEGORY_IMAGE;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />
                    <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-amber-500/90 text-black text-[10px] font-black font-mono">
                      {badgeLabel}
                    </span>
                    <span className="absolute bottom-1.5 right-2 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-bold text-amber-300">
                      {st.categoryName}
                    </span>
                    {isDone && (
                      <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-black">
                        لُعبت ✓
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 space-y-0.5">
                    <div className="font-black text-xs text-white line-clamp-1">{st.title}</div>
                    {isDone && (
                      <div className="text-[10px] font-bold text-emerald-300 line-clamp-1">
                        ✓ {st.answer}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Story Card (4 Progressive Hints) */}
      <div className="glass-card rounded-3xl overflow-hidden border-2 border-amber-500/35 shadow-2xl">
        {/* Hero Image Header */}
        <div className="relative h-48 sm:h-56 w-full">
          <img
            src={(isAnswerRevealed && activeStory.revealImage) || activeStory.image || FALLBACK_CATEGORY_IMAGE}
            alt={activeStory.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_CATEGORY_IMAGE;
            }}
            className={`w-full h-full object-cover transition-all duration-500 ${
              isPlayerCategory && !isAnswerRevealed ? 'brightness-75' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/20" />

          <div className="absolute top-3 left-3 flex items-center gap-2">
            <button
              onClick={() => handleStep(-1)}
              className="p-2 rounded-xl bg-black/65 hover:bg-amber-500 text-white hover:text-black border border-white/15 transition-all"
              title="السابق"
            >
              <FaChevronRight />
            </button>
            <span className="px-3 py-1 rounded-xl bg-black/70 text-xs font-mono font-bold text-amber-300 border border-white/15">
              {currentIdx + 1} / {activePool.length}
            </span>
            <button
              onClick={() => handleStep(1)}
              className="p-2 rounded-xl bg-black/65 hover:bg-amber-500 text-white hover:text-black border border-white/15 transition-all"
              title="التالي"
            >
              <FaChevronLeft />
            </button>
          </div>

          <div className="absolute top-3 right-3 flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-black shadow">
              {activeStory.categoryName}
            </span>
            <span className="px-3 py-1 rounded-full bg-black/75 text-emerald-300 text-xs font-black border border-emerald-400/40">
              الجائزة الحالية: {currentPoints} نقطة
            </span>
          </div>

          <div className="absolute bottom-4 right-4 left-4 flex items-end justify-between gap-3">
            <div>
              {isPlayerCategory && !isAnswerRevealed && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold mb-1.5">
                  <FaQuestionCircle />
                  <span>من هو هذا اللاعب؟ افتح التلميحات الأربعة بالتدريج</span>
                </div>
              )}
              <h2 className="text-xl sm:text-3xl font-black text-white drop-shadow">{activeStory.title}</h2>
            </div>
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
            {(activeStory.chapters || []).map((hintText, idx) => {
              const isUnlocked = idx < unlockedChapters;
              const pts = pointScale[idx] || 200;
              const hintLabel =
                activeStory.hintLabels?.[idx] ||
                (isPlayerCategory ? DEFAULT_HINT_LABELS_4[idx] : `التلميح ${idx + 1}`);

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
                <span>
                  {isPlayerCategory ? 'كشف هوية اللاعب والإجابة المعتمدة 👁️' : 'كشف الإجابة الصحيحة المعتمدة 👁️'}
                </span>
              </button>
            )}
          </div>

          {/* Revealed Answer & Referee Controls */}
          <AnimatePresence>
            {isAnswerRevealed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 pt-4 border-t border-white/10"
              >
                <div className="p-6 rounded-3xl bg-emerald-500/20 border-2 border-emerald-400/60 text-center space-y-2">
                  {activeStory.revealImage && (
                    <img
                      src={activeStory.revealImage}
                      alt={activeStory.answer}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-24 h-24 rounded-2xl object-cover mx-auto border-2 border-emerald-400/70 shadow-lg mb-2"
                    />
                  )}
                  <span className="text-xs font-bold text-emerald-300 block">الإجابة الصحيحة المعتمدة ✓</span>
                  <div className="text-2xl sm:text-3xl font-black text-white">{activeStory.answer}</div>
                  {activeStory.explanation && (
                    <p className="text-xs sm:text-sm text-white/80 pt-1">{activeStory.explanation}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={() => handleAwardTeam('teamA')}
                    className="p-3.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-400/50 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                  >
                    <FaCheck />
                    <span>نقطة لـ {teamNames.teamA} (+{currentPoints})</span>
                  </button>
                  <button
                    onClick={() => handleAwardTeam('teamB')}
                    className="p-3.5 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-400/50 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                  >
                    <FaCheck />
                    <span>نقطة لـ {teamNames.teamB} (+{currentPoints})</span>
                  </button>
                  <button
                    onClick={() => handleAwardTeam(null)}
                    className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/15 text-white/70 hover:text-white border border-white/15 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                  >
                    <FaTimes />
                    <span>لم يعرفها أحد ({isPlayerCategory ? 'اللاعب التالي' : 'القصة التالية'})</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
