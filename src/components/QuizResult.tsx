import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { motion, AnimatePresence, animate } from 'motion/react';
import { QuizResult } from '../types';
import styles from './QuizResult.module.css';
import { useAuth } from './AuthContext';
import { saveQuizSession, toggleStarredQuestion, getStarredQuestions } from '../services/firebase';
import DiveDeeperModal from './DiveDeeperModal';
import { QuizQuestion, DiveDeeperQuestion } from '../types';
import { renderFormattedText } from './common/textUtils';
import Star from './common/Star';

interface OutletContextType {
  currentResult: QuizResult | null;
  onTryAgain: () => void;
}

const QuizResultComponent: React.FC = () => {
  const { currentResult: result = null, onTryAgain = () => {} } = (useOutletContext() || {}) as OutletContextType;
  const [isSourcesExpanded, setIsSourcesExpanded] = useState(false);
  const [isExplanationExpanded, setIsExplanationExpanded] = useState(false);
  const [animatedScore, setAnimatedScore] = useState(0);
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [diveDeeperQuestion, setDiveDeeperQuestion] = useState<DiveDeeperQuestion | null>(null);
  const [starredQuestions, setStarredQuestions] = useState<string[]>([]);

  useEffect(() => {
    if (currentUser && result) {
      console.log("Saving quiz session, inspecting result object:", result);
      saveQuizSession(currentUser.uid, result);
    }
    if (!result) return;

    const controls = animate(0, result.score, {
      duration: 1.5,
      onUpdate: (value) => {
        setAnimatedScore(value);
      },
    });
    return () => controls.stop();
  }, [currentUser, result]); // `result` is a stable dependency from context here

  useEffect(() => {
    const fetchStarred = async () => {
      if (currentUser) {
        try {
          const starred = await getStarredQuestions(currentUser.uid);
          setStarredQuestions(starred.map(q => q.id));
        } catch (error) {
          console.error("Error fetching starred questions:", error);
        }
      }
    };
    fetchStarred();
  }, [currentUser]);

  if (!result) {
    return <div className="text-center p-8 text-[var(--text-light)]">No quiz result to display.</div>;
  }

  const handleStartNewQuiz = (specificTopic: string) => {
    let subject = result.settings.subject;

    // Fallback for older quiz results by extracting subject from the topic string
    if (!subject && result.settings.topic.includes(':')) {
      subject = result.settings.topic.split(':')[0];
    }

    if (subject) {
      navigate('/jamb-setup', { state: { preselectedSubject: subject, preselectedTopics: [specificTopic] } });
    } else {
      console.error("Could not determine subject for this quiz to start a new one.");
      // Optionally, you could show an alert to the user here.
    }
  };

  const handleToggleStar = (question: QuizQuestion) => {
    if (!currentUser) return;

    const isCurrentlyStarred = starredQuestions.includes(question.id);
    const newStarredStatus = !isCurrentlyStarred;

    // Optimistically update the UI
    const originalStarredQuestions = [...starredQuestions];
    setStarredQuestions(prev =>
      newStarredStatus ? [...prev, question.id] : prev.filter(id => id !== question.id)
    );

    // Perform the backend update
    toggleStarredQuestion(currentUser.uid, question, newStarredStatus)
      .catch(error => {
        console.error("Failed to update star status, reverting:", error);
        // Revert the optimistic update on failure
        setStarredQuestions(originalStarredQuestions);
        // Optionally, show an error message to the user
      });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  };

  return (
    <motion.div
      className={styles.quizResult}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div className={styles.header} variants={itemVariants}>
        <h1 className={styles.title}>Quiz Results</h1>
        <p className={styles.scoreText}>You scored <span className={styles.scorePercentage}>{animatedScore.toFixed(0)}%</span> on the {result.settings.topic} quiz.</p>
      </motion.div>

      <motion.div className={styles.sectionCard} variants={itemVariants}>
        <h2 className={styles.sectionTitle}>Your Answers</h2>
        <motion.div className="mt-6 space-y-6" variants={containerVariants}>
          {result.answers.map((userAnswer, index) => {
            const isCorrect = userAnswer.isCorrect;
            const isTimedOut = userAnswer.selectedAnswer === 'Time out';
            const questionForAnswer = result.questions?.find(q => q.id === userAnswer.questionId);
            const questionTopic = questionForAnswer?.topic || result.settings.topic; // Fallback

                  return (
                    <motion.div key={index} className={styles.answerItem} variants={itemVariants} >
                      <div className={`${styles.answerIcon} ${isCorrect ? styles.answerIconCorrect : styles.answerIconIncorrect}`} >
                        <span className="material-symbols-outlined">{isCorrect ? 'check' : isTimedOut ? 'timer' : 'close'}</span>
                      </div>
                      <div className={styles.answerContent}>
                        <div className={styles.questionHeader}>
                          <div className={styles.questionText}>{index + 1}. {renderFormattedText(userAnswer.question, styles.enlargedNumber)}</div>
                          <Star
                            isStarred={starredQuestions.includes(userAnswer.questionId)}
                            onClick={() => handleToggleStar(questionForAnswer as QuizQuestion)}
                          />
                        </div>
                        <p className={styles.yourAnswer}>Your answer: <span className={isCorrect ? styles.yourAnswerCorrect : styles.yourAnswerIncorrect}>{renderFormattedText(userAnswer.selectedAnswer, styles.enlargedNumber)}</span> {isCorrect ? ' (Correct)' : isTimedOut ? " (Time's Up!)" : ''}</p>
                                                {!isCorrect && <p className={styles.correctAnswer}>Correct answer: <span className={styles.correctAnswerText}>{renderFormattedText(userAnswer.correctAnswer, styles.enlargedNumber)}</span></p>}
                        {result.questions && !isCorrect && result.questions[index]?.explanation && (
                          <div className="mt-2 p-3 bg-gray-700 rounded-md text-sm text-gray-300">
                            <p className="font-semibold">Explanation:</p>
                            <div>{renderFormattedText(result.questions[index].explanation, styles.enlargedNumber)}</div>
                          </div>
                        )}
                        <button onClick={() => setDiveDeeperQuestion({ 
                          ...userAnswer, 
                          topic: questionTopic,
                          subject: result.settings.subject,
                          passage: (questionForAnswer && 'passage' in questionForAnswer) ? questionForAnswer.passage : null,
                          instruction: questionForAnswer?.instruction,
                          isStarred: starredQuestions.includes(userAnswer.questionId),
                          explanation: questionForAnswer?.explanation,
                        })} className={styles.diveDeeperButton}>
                          <span className="material-symbols-outlined">lightbulb</span>
                          Dive Deeper
                        </button>
                      </div>
                    </motion.div>
                  );
          })}
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {result.questions && result.questions.some(q => q.explanation) && (
          <motion.div className={styles.sectionCard} variants={itemVariants}>
            <h2 className={`${styles.explanationTitle} ${styles.expandableHeader}`} onClick={() => setIsExplanationExpanded(!isExplanationExpanded)}>
              <span className="material-symbols-outlined">auto_awesome</span>
              Explanation
              <motion.span animate={{ rotate: isExplanationExpanded ? 180 : 0 }} className={`${styles.expandIcon} material-symbols-outlined`}>expand_more</motion.span>
            </h2>
            <AnimatePresence>
              {isExplanationExpanded && (
                <motion.div
                  className={styles.explanationText}
                  initial={{ height: 0, opacity: 0, marginTop: 0 }}
                  animate={{ height: 'auto', opacity: 1, marginTop: '1rem' }}
                  exit={{ height: 0, opacity: 0, marginTop: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {result.questions.map((question, index) => question.explanation && (
                    <div key={index} className="mb-4">
                      <div className="font-semibold">{index + 1}. {renderFormattedText(question.question, styles.enlargedNumber)}</div>
                      <div>{renderFormattedText(question.explanation, styles.enlargedNumber)}</div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {result.questions && result.questions.some(q => q.learningSources && q.learningSources.length > 0) && (
          <motion.div className={styles.sectionCard} variants={itemVariants}>
            <h2 className={`${styles.explanationTitle} ${styles.expandableHeader}`} onClick={() => setIsSourcesExpanded(!isSourcesExpanded)}>
              <span className="material-symbols-outlined">school</span>
              Further Learning
              <motion.span animate={{ rotate: isSourcesExpanded ? 180 : 0 }} className={`${styles.expandIcon} material-symbols-outlined`}>expand_more</motion.span>
            </h2>
            <AnimatePresence>
              {isSourcesExpanded && (
                <motion.div
                  className="mt-6 space-y-4"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {result.questions.map((question, qIndex) => question.learningSources && question.learningSources.length > 0 && (
                    <div key={qIndex}>
                      <p className="font-semibold mb-2">{qIndex + 1}. {renderFormattedText(question.question, styles.enlargedNumber)}</p>
                      {question.learningSources.map((source, sIndex) => (
                        <a key={sIndex} href={source} target="_blank" rel="noopener noreferrer" className={styles.learningSource}>
                          <div className={styles.learningSourceIcon}><span className="material-symbols-outlined">link</span></div>
                          <div>
                            <p className={styles.learningSourceText}>Source {sIndex + 1}</p>
                            <p className={styles.learningSourceSubText}>{source}</p>
                          </div>
                        </a>
                      ))}
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div className="text-center" variants={itemVariants}>
        <motion.button className={styles.backButton} onClick={() => navigate('/')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>Back to Dashboard</motion.button>
        <motion.button className={styles.tryAgainButton} onClick={onTryAgain} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>Try Again</motion.button>
      </motion.div>

      <DiveDeeperModal
        isOpen={!!diveDeeperQuestion}
        onClose={() => setDiveDeeperQuestion(null)}
        question={diveDeeperQuestion}
        onStartNewQuiz={handleStartNewQuiz}
        quizType={result.type || 'standard'}
      />
    </motion.div>
  );
};

export default QuizResultComponent;
