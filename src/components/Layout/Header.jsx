import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaUser,
  FaGamepad,
  FaBars,
  FaTimes,
  FaSignOutAlt,
  FaDoorOpen,
  FaBrain,
  FaGavel,
  FaFutbol,
  FaPaintBrush,
  FaTheaterMasks,
  FaUserSecret,
  FaBookOpen,
  FaChevronDown,
} from 'react-icons/fa';
import useAuthStore from '../../stores/authStore';
import useAdminStore from '../../stores/adminStore';
import useSocketStore from '../../stores/socketStore';
import useThemeStore from '../../stores/themeStore';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuthStore();
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const canAccessGames = isAuthenticated || isAdmin;
  const currentRoom = useSocketStore((s) => s.currentRoom);
  const theme = useThemeStore((s) => s.theme);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const hiddenModes = theme?.hiddenModes || [];
  const customTitles = theme?.customModeTitles || {};

  const navModes = [
    { id: 'six-categories', name: customTitles['six-categories'] || 'لوحة الفئات', path: '/game', icon: FaBrain, color: 'text-emerald-400', desc: '36 سؤالاً وخطوط نجاة' },
    { id: 'stories-game', name: customTitles['stories-game'] || 'القصص', path: '/stories', icon: FaBookOpen, color: 'text-amber-300', desc: 'قصة لاعب وقصص قرآن وتاريخ' },
    { id: 'auction', name: customTitles['auction'] || 'المزاد', path: '/auction', icon: FaGavel, color: 'text-orange-400', desc: 'مزايدة وتحدي 45 ثانية' },
    { id: 'lineup', name: customTitles['lineup'] || 'تشكيلة', path: '/lineup', icon: FaFutbol, color: 'text-green-400', desc: '70+ تشكيلة والنادي السابق' },
    { id: 'sketch', name: customTitles['sketch'] || 'سكتش ومعلق', path: '/sketch', icon: FaPaintBrush, color: 'text-cyan-400', desc: 'أهداف مرسومة وتعليق صوتي' },
    { id: 'charades', name: customTitles['charades'] || 'تمثيل وتحدي', path: '/charades', icon: FaTheaterMasks, color: 'text-pink-400', desc: 'شخصيات بدون كلام' },
    { id: 'mafia', name: customTitles['mafia'] || 'لعبة مافيا', path: '/mafia', icon: FaUserSecret, color: 'text-purple-400', desc: 'أدوار سرية وتصويت' },
  ].filter((m) => !hiddenModes.includes(m.id));

  return (
    <header className="sticky top-0 z-50 bg-[var(--color-secondary)]/90 backdrop-blur-md border-b border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0" onClick={() => setMenuOpen(false)}>
          <motion.div
            whileHover={{ rotate: 12, scale: 1.1 }}
            className="w-10 h-10 rounded-xl flex items-center justify-center gradient-accent shadow-md overflow-hidden"
          >
            {theme?.logoUrl ? (
              <img src={theme.logoUrl} alt={theme.siteName} className="w-full h-full object-cover" />
            ) : theme?.logoEmoji ? (
              <span className="text-xl">{theme.logoEmoji}</span>
            ) : (
              <FaGamepad className="text-xl text-[var(--color-primary)]" />
            )}
          </motion.div>
          <div className="flex flex-col">
            <span className="text-lg font-black text-white group-hover:text-[var(--color-accent)] transition-colors leading-tight">
              {theme?.siteName || 'هخلص عليك'}
            </span>
            <span className="text-[10px] text-[var(--color-accent)]/80 font-medium">
              {theme?.siteSubtitle || 'المنصة التنافسية الكبرى'}
            </span>
          </div>
        </Link>

        {/* Desktop Quick Nav Links for ALL 6 Games + Rooms */}
        <nav className="hidden lg:flex items-center gap-1 flex-1 justify-center flex-wrap">
          {canAccessGames &&
            navModes.map((m) => {
              const Icon = m.icon;
              const isActive = location.pathname === m.path;
              return (
                <Link
                  key={m.path}
                  to={m.path}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[var(--color-accent)] text-[var(--color-primary)] shadow'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className={`text-xs ${isActive ? 'text-[var(--color-primary)]' : m.color}`} />
                  <span>{m.name}</span>
                </Link>
              );
            })}
          {canAccessGames && (
            <Link
              to="/room"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                location.pathname.startsWith('/room')
                  ? 'bg-rose-500 text-white shadow'
                  : 'text-rose-300/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <FaDoorOpen className="text-xs" />
              <span>الغرف</span>
            </Link>
          )}
        </nav>

        {/* Room Indicator & User Profile */}
        <div className="hidden sm:flex items-center gap-3">
          {currentRoom && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30"
            >
              <FaDoorOpen className="text-emerald-400 text-xs" />
              <span className="text-xs text-emerald-400 font-bold">
                الغرفة: {currentRoom}
              </span>
            </motion.div>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/90 transition-all text-xs border border-white/5"
              >
                <div className="w-6 h-6 rounded-full bg-[var(--color-accent)] text-[var(--color-primary)] font-black flex items-center justify-center text-[10px] overflow-hidden">
                  {user?.avatar && user.avatar.startsWith('http') ? (
                    <img src={user.avatar} alt={user.nickname} className="w-full h-full object-cover" />
                  ) : (
                    user?.avatar || (user?.nickname ? user.nickname.charAt(0) : '👤')
                  )}
                </div>
                <span className="font-semibold">{user?.nickname || 'الملف الشخصي'}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-white/5 transition-all text-xs"
                title="تسجيل الخروج"
              >
                <FaSignOutAlt />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-1.5 rounded-lg gradient-accent text-[var(--color-primary)] font-bold text-xs shadow-md hover:brightness-110 transition-all"
            >
              تسجيل الدخول
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:bg-white/5 transition-all"
        >
          {menuOpen ? <FaTimes size={18} /> : <FaBars size={18} />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden bg-slate-900/95 border-t border-white/10 backdrop-blur-xl"
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              {currentRoom && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <FaDoorOpen className="text-emerald-400" />
                  <span className="text-xs text-emerald-400 font-bold">الغرفة الحالية: {currentRoom}</span>
                </div>
              )}

              {/* Grid of game modes (only after sign in or admin preview) */}
              {canAccessGames && (
                <div className="grid grid-cols-2 gap-2 my-1">
                  {navModes.map((m) => {
                    const Icon = m.icon;
                    return (
                      <Link
                        key={m.path}
                        to={m.path}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-white/90 text-xs"
                      >
                        <Icon className={m.color} />
                        <span className="font-semibold">{m.name}</span>
                      </Link>
                    );
                  })}
                  <Link
                    to="/room"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs col-span-2 justify-center"
                  >
                    <FaDoorOpen />
                    <span className="font-bold">الغرف الجماعية (أونلاين)</span>
                  </Link>
                </div>
              )}

              {/* Auth */}
              <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/5 text-white/90 text-xs"
                    >
                      <FaUser className="text-amber-400" />
                      <span>{user?.nickname || 'الملف الشخصي'} ({user?.phone})</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-red-400 hover:bg-white/5 text-xs text-right"
                    >
                      <FaSignOutAlt />
                      <span>تسجيل الخروج</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="p-3 text-center rounded-xl gradient-accent text-[var(--color-primary)] font-bold text-xs"
                  >
                    تسجيل الدخول
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
