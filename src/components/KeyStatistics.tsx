import React from 'react';
import { motion, easeOut } from 'motion/react';
import { QuizResultWithId } from '../types';
import styles from './KeyStatistics.module.css';

interface KeyStatisticsProps {
  quizHistory: QuizResultWithId[];
}

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: easeOut } },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const KeyStatistics: React.FC<KeyStatisticsProps> = ({ quizHistory }) => {
  const totalQuizzesTaken = quizHistory.length;

  const totalScore = quizHistory.reduce((sum, result) => sum + result.score, 0);
  const averageScore = totalQuizzesTaken > 0 ? (totalScore / totalQuizzesTaken).toFixed(0) : '0';

  const totalQuestionsAnswered = quizHistory.reduce((sum, result) => sum + result.answers.length, 0);

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      <h2 className="mb-4 text-2xl font-bold text-[var(--text-light)]">Key Statistics</h2>
      <div className="space-y-4">
        <motion.div className={styles.statCard} variants={itemVariants}>
          <div className={styles.statIcon}>
            <span className="material-symbols-outlined text-3xl">quiz</span>
          </div>
          <div>
            <p className={styles.statValue}>{totalQuizzesTaken}</p>
            <p className={styles.statLabel}>Total Quizzes Taken</p>
          </div>
        </motion.div>
        <motion.div className={styles.statCard} variants={itemVariants}>
          <div className={styles.statIcon}>
            <span className="material-symbols-outlined text-3xl">percent</span>
          </div>
          <div>
            <p className={styles.statValue}>{averageScore}%</p>
            <p className={styles.statLabel}>Average Score</p>
          </div>
        </motion.div>
        <motion.div className={styles.statCard} variants={itemVariants}>
          <div className={styles.statIcon}>
            <span className="material-symbols-outlined text-3xl">checklist</span>
          </div>
          <div>
            <p className={styles.statValue}>{totalQuestionsAnswered}</p>
            <p className={styles.statLabel}>Questions Answered</p>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default KeyStatistics;