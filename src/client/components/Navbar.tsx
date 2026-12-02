import React from 'react';
import { Compass, BookMarked, BrainCircuit, Sparkles, Sun, Moon } from 'lucide-react';

interface Props {
  currentView: 'dashboard' | 'guide' | 'srs' | 'bookmarks';
  onNavigate: (view: 'dashboard' | 'srs' | 'bookmarks') => void;
  dueSrsCount: number;
  bookmarkCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<Props> = ({
  currentView,
  onNavigate,
  dueSrsCount,
  bookmarkCount,
  theme,
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        {/* Brand */}
        <div
          onClick={() => onNavigate('dashboard')}
          className="flex items-center space-x-2 cursor-pointer group select-none flex-shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white shadow-sm group-hover:bg-slate-800 transition">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-900 tracking-tight text-sm sm:text-base font-mono">
              exprt
            </span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex items-center space-x-0.5 sm:space-x-2">
          <button
            onClick={() => onNavigate('dashboard')}
            className={`flex items-center space-x-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              currentView === 'dashboard'
                ? 'bg-slate-100 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
            title="Curriculum"
          >
            <Compass className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="hidden sm:inline">Curriculum</span>
          </button>

          <button
            onClick={() => onNavigate('srs')}
            className={`relative flex items-center space-x-1 sm:space-x-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              currentView === 'srs'
                ? 'bg-slate-100 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
            title="Daily Review"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
            <span className="sm:hidden">Review</span>
            <span className="hidden sm:inline">Daily Review</span>
            {dueSrsCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white animate-pulse">
                {dueSrsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onNavigate('bookmarks')}
            className={`flex items-center space-x-1 sm:space-x-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              currentView === 'bookmarks'
                ? 'bg-slate-100 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
            title="Pinboard"
          >
            <BookMarked className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
            <span>Pinboard</span>
            {bookmarkCount > 0 && (
              <span className="ml-0.5 text-[11px] text-slate-400 font-mono font-medium">
                ({bookmarkCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="ml-1 p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
};
