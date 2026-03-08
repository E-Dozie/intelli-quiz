import React from 'react';
import { motion } from 'motion/react';
import styles from './Star.module.css';

interface StarProps {
  isStarred: boolean;
  onClick: (e: React.MouseEvent) => void;
  size?: number;
  className?: string;
}

const Star: React.FC<StarProps> = ({ isStarred, onClick, size = 24, className }) => {
  return (
    <motion.button
      className={`${styles.starButton} ${className}`}
      onClick={onClick}
      whileHover={{ scale: 1.2 }}
      whileTap={{ scale: 0.8 }}
      aria-label={isStarred ? 'Unstar' : 'Star'}
    >
      <span
        className={`material-symbols-outlined ${isStarred ? styles.starred : styles.unstarred}`}
        style={{ fontSize: size }}
      >
        star
      </span>
    </motion.button>
  );
};

export default Star;
