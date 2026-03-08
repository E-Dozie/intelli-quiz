import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import ThemeSwitcher from './ThemeSwitcher';
import { Logo } from './Logo';
import { useStreak } from '../../hooks/useStreak';
import styles from './Header.module.css';



const Header: React.FC<{ onToggleMobileMenu: () => void }> = ({ onToggleMobileMenu }) => {
  const { currentUser, logout } = useAuth();
  const { streak } = useStreak();

  const getNavLinkClass = ({ isActive }: { isActive: boolean }) => {
    const baseClasses = 'text-[var(--text-light)] text-base font-medium leading-normal hover:text-[var(--primary-500)] py-2 border-b-2';
    return `${baseClasses} ${isActive ? 'border-[var(--primary-500)]' : 'border-transparent'}`;
  };

  return (
    <header className="flex items-center bg-[var(--background-light)]/75 backdrop-blur-xl z-[999] sticky top-0 justify-between border-b border-solid border-b-[var(--border-color)] px-4 md:px-10 py-2 w-full">
      <div className="flex items-center gap-10 md:gap-25">
        <Logo />
        <nav className="hidden md:flex items-center gap-8">
          <NavLink className={getNavLinkClass} to="/">Home</NavLink>
          <NavLink className={getNavLinkClass} to="/quiz/setup">Quizzes</NavLink>
          <NavLink className={getNavLinkClass} to="/jamb-setup">Jamb</NavLink>
          <NavLink className={getNavLinkClass} to="/study-guide">Study Hub</NavLink>
          <NavLink className={getNavLinkClass} to="/performance">Analysis</NavLink>
          <NavLink className={getNavLinkClass} to="/starred-questions">Starred</NavLink>
        </nav>
      </div>
      <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
        <span className="hidden md:block">
          <ThemeSwitcher />
        </span>
        {streak > 0 && (
          <div className={`${styles.streakDisplay} hidden md:flex`} title={`${streak}-day streak!`}>
            <span className={`material-symbols-outlined ${styles.streakIcon}`}>local_fire_department</span>
            <span className={styles.streakCount}>{streak}</span>
          </div>
        )}
        {currentUser?.photoURL ? (
          <img
            src={currentUser.photoURL}
            alt="User Avatar"
            className="h-10 w-10 rounded-full"
            title={currentUser.email || ''}
          />
        ) : (
          <div
            className="h-10 w-10 rounded-full bg-transparent flex items-center justify-center text-[var(--text-light)]"
            title={currentUser.email || ''}
          >
            <span className="material-symbols-outlined">
              account_circle
            </span>
          </div>
        )}
        <button onClick={logout} className="hidden md:flex items-center justify-center rounded-full h-10 w-10 text-[var(--text-light)] hover:text-white hover:bg-gray-800 transition-colors">
          <span className="material-symbols-outlined">logout</span>
        </button>
        <button onClick={onToggleMobileMenu} className="md:hidden flex items-center justify-center rounded-full h-10 w-10 text-[var(--text-light) hover:text-white hover:bg-gray-800 transition-colors">
          <span className="material-symbols-outlined">
            menu
          </span>
        </button>
      </div>
    </header>
  );
};

export default Header