import React, { useState } from 'react';
import { motion, easeOut } from 'motion/react';
import { QuizSettings, Difficulty } from '../types';
import styles from './QuizSetup.module.css';
import { useOutletContext } from 'react-router-dom';

interface OutletContextType {
  onStartQuiz: (settings: QuizSettings) => void;
  error: string | null;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut } },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const QuizSetup: React.FC = () => {
  const { onStartQuiz, error } = useOutletContext<OutletContextType>();
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.Easy);
  const [numQuestions, setNumQuestions] = useState(10);
  const [useTimer, setUseTimer] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert('Please enter a topic.');
      return;
    }
    const settings: QuizSettings = { subject: topic, topic, difficulty, numQuestions, useTimer };
    onStartQuiz(settings);
  };

  return (
    <motion.div className={styles.quizSetup} variants={containerVariants} initial="hidden" animate="visible">
      <motion.div className={styles.formGroup} variants={itemVariants}>
        <h1 className={styles.title}>Choose Your Challenge</h1>
        <p className={styles.subtitle}>Select a topic and difficulty to start your personalized quiz journey. Let&apos;s see what you&apos;ve got!</p>
      </motion.div>

      <motion.form onSubmit={handleSubmit} className="space-y-8" variants={containerVariants}>
        {error && <p className="text-red-500 bg-red-100 p-3 rounded-lg">{error}</p>}

        <motion.div className={styles.formGroup} variants={itemVariants}>
          <label htmlFor="topic" className={styles.label}>
            Topic
          </label>
          <input
            type="text"
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className={styles.topicInput}
            placeholder="e.g., World History, React Hooks"
            autoFocus
          />
        </motion.div>

        <motion.div className={styles.formGroup} variants={itemVariants}>
          <label className={styles.label}>
            Difficulty Level
          </label>
          <div className={styles.difficultyButtons}>
            {(Object.values(Difficulty) as Difficulty[]).map((level) => (
              <div key={level}>
                <label
                  className={`${styles.difficultyButton} ${difficulty === level ? styles.difficultyButtonActive : ''}`}
                  onClick={() => setDifficulty(level)}
                >
                  <span className="material-symbols-outlined mr-2">
                    {level === 'Easy' ? 'local_fire_department' : level === 'Medium' ? 'bolt' : 'whatshot'}
                  </span>
                  {level}
                  <input
                    type="radio"
                    name="difficulty"
                    value={level}
                    checked={difficulty === level}
                    onChange={() => setDifficulty(level)}
                    className="invisible absolute"
                  />
                </label>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div className={styles.formGroup} variants={itemVariants}>
          <label htmlFor="numQuestions" className={styles.label}>
            Number of Questions: <span className="font-bold text-[var(--primary-500)]">{numQuestions}</span>
          </label>
          <input
            type="range"
            id="numQuestions"
            min="5"
            max="20"
            value={numQuestions}
            onChange={(e) => setNumQuestions(parseInt(e.target.value, 10))}
            className={styles.questionsSlider}
            style={{
                background: `linear-gradient(to right, var(--primary-500) ${((numQuestions - 5) / 15) * 100}%, #366348 ${((numQuestions - 5) / 15) * 100}%)`
            }}
          />
        </motion.div>

        <motion.div className={styles.formGroup} variants={itemVariants}>
          <label className={styles.timerLabel}>
            <span className='text-sm'>Timer (1 min/question)</span>
            <label className={styles.toggleSwitch}>
              <input
                type="checkbox"
                checked={useTimer}
                onChange={(e) => setUseTimer(e.target.checked)}
              />
              <span className={styles.slider}></span>
            </label>
          </label>
        </motion.div>

        <motion.button type="submit" className={styles.startButton} variants={itemVariants} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          Start Quiz
          <span className="material-symbols-outlined">arrow_forward</span>
        </motion.button>
      </motion.form>
    </motion.div>
  );
};

export default QuizSetup;