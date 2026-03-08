import React, { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { getStarredQuestions, toggleStarredQuestion } from '../services/firebase';
import { QuizQuestion } from '../types';
import type { User } from 'firebase/auth';
import styles from './StarredQuestionsPage.module.css';
import Loader from './common/Loader';
import { motion, AnimatePresence } from 'motion/react';
import { renderFormattedText } from './common/textUtils';


const StarredQuestionsPage: React.FC = () => {
  const { currentUser } = useAuth() as { currentUser: User | null };
  const [starredQuestions, setStarredQuestions] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const fetchStarred = async () => {
      if (currentUser) {
        try {
          setIsLoading(true);
          const questions = await getStarredQuestions(currentUser.uid);
          setStarredQuestions(questions);
        } catch (err) {
          console.error("Error fetching starred questions:", err);
          setError("Failed to load starred questions.");
        } finally {
          setIsLoading(false);
        }
      }
    };
    fetchStarred();
  }, [currentUser]);
  const handleToggleStar = async (question: QuizQuestion) => {
    if (!currentUser) return;
    try {
      await toggleStarredQuestion(currentUser.uid, question, false); // Always unstar from this page
      setStarredQuestions(prev => prev.filter(q => q.id !== question.id));
    } catch (err) {
      console.error("Error unstarring question:", err);
      setError("Failed to unstar question.");
    }
  };

  if (isLoading) {
    return <div className={styles.centered}><Loader /></div>;
  }

  if (error) {
    return <div className={styles.centered}><p className={styles.errorText}>{error}</p></div>;
  }

  if (starredQuestions.length === 0) {
    return <div className={styles.centered}><p>No starred questions yet. Star some questions to see them here!</p></div>;
  }

  return (
    <motion.div 
      className={styles.starredQuestionsContainer}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className={styles.title}>Your Starred Questions</h1>
      <div className={styles.questionsList}>
        <AnimatePresence>
          {starredQuestions.map((question, index) => (
            <motion.div 
              key={question.id}
              className={styles.questionCard}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              <div className={styles.questionHeader}>
                <div className={styles.questionText}>{index + 1}. {renderFormattedText(question.question, styles.nonItalicLatex)}</div>
                <button onClick={() => handleToggleStar(question)} className={styles.starButton} title="Unstar Question">
                  <span className={`material-symbols-outlined ${starredQuestions.some(q => q.id === question.id) ? 'fill' : ''}`}>
                    {starredQuestions.some(q => q.id === question.id) ? 'star' : 'star_outline'}
                  </span>
                </button>
              </div>
              <div className={styles.optionsList}>
                {question.options.map((option, optIndex) => (
                  <div key={optIndex} className={styles.optionText}>
                    {String.fromCharCode(65 + optIndex)}. {renderFormattedText(option, styles.nonItalicLatex)}
                  </div>
                ))}
              </div>
              <div className={styles.correctAnswer}>Correct Answer: <span className={styles.correctAnswerText}>{renderFormattedText(question.correctAnswer, styles.nonItalicLatex)}</span></div>
              {question.explanation && (
                <div className={styles.explanation}>
                  <div className={styles.explanationTitle}>Explanation:</div>
                  <div className={styles.explanationText}>{renderFormattedText(question.explanation, styles.enlargedNumber)}</div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default StarredQuestionsPage;