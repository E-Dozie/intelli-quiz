import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Logo.module.css';

export const Logo: React.FC = () => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/');
  };

  return (
    <div className={styles.logoContainer} onClick={handleClick}>
      <svg className={styles.logoSvg} fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L2 7V17L12 22L22 17V7L12 2ZM4 8.236L12 12.5L20 8.236V15.764L12 20L4 15.764V8.236Z"></path>
      </svg>
      <h1 className={styles.logoTitle}>QuizMaster</h1>
    </div>
  );
};
