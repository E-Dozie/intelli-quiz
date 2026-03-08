import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { motion, easeOut } from 'motion/react';
import type { QuizResultWithId, FirebaseTimestamp, InProgressQuiz, StarredItems } from '../types';
import styles from './Dashboard.module.css';
import KeyStatistics from './KeyStatistics';
import Spinner from './Spinner';
import { toggleStarredSubject } from '../services/firebase';
import { useAuth } from './AuthContext';
import Star from './common/Star';
import {
  MathematicsIcon,
  EnglishIcon,
  PhysicsIcon,
  ChemistryIcon,
  BiologyIcon,
  EconomicsIcon,
  LitInEnglishIcon,
  GovernmentIcon,
  CRKIcon,
  AccountingIcon,
  CommerceIcon,
  DefaultIcon
} from './SubjectIcons';
interface OutletContextType {
  quizHistory: QuizResultWithId[];
  inProgressQuizzes: InProgressQuiz[];
  onViewResults: (result: QuizResultWithId) => void;
  onResumeQuiz: (quiz: InProgressQuiz) => void;
  isDashboardLoading: boolean;
  starredItems: StarredItems;
  setStarredItems: React.Dispatch<React.SetStateAction<StarredItems>>;
}

// Helper to convert Firestore Timestamp to Date
const toDate = (date: Date | FirebaseTimestamp): Date => {
  if (date && typeof (date as FirebaseTimestamp).toDate === 'function') {
    return (date as FirebaseTimestamp).toDate();
  }
  return new Date(date as Date);
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: easeOut } },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const subjectIcons: { [key: string]: React.FC } = {
  'mathematics': MathematicsIcon,
  'english': EnglishIcon,
  'physics': PhysicsIcon,
  'chemistry': ChemistryIcon,
  'biology': BiologyIcon,
  'economics': EconomicsIcon,
  'literature': LitInEnglishIcon,
  'government': GovernmentIcon,
  'crs': CRKIcon,
  'accounting': AccountingIcon,
  'commerce': CommerceIcon,
};

const getSubjectIcon = (subject: string) => {
  const Icon = subjectIcons[subject.toLowerCase()] || DefaultIcon;
  return <Icon width="24px" height="24px" />;
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { 
    quizHistory = [], 
    inProgressQuizzes = [], 
    onViewResults = () => {}, 
    onResumeQuiz = () => {}, 
    isDashboardLoading = true,
    starredItems = { subjects: [], topics: {} },
    setStarredItems = () => {}
  } = useOutletContext<Partial<OutletContextType>>() || {};
  const { currentUser } = useAuth();
  const [starredError, setStarredError] = useState<string | null>(null); // New state for error
  const [undoSubject, setUndoSubject] = useState<string | null>(null);
  const undoTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const [displayedInProgressCount, setDisplayedInProgressCount] = useState(5);
  const [displayedHistoryCount, setDisplayedHistoryCount] = useState(5);

  useEffect(() => {
    // Clear timer on unmount
    return () => {
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const handleStartNewQuiz = () => {
    navigate('/quiz/setup');
  };

  const handleStartJambQuiz = () => {
    navigate('/jamb-setup');
  };

  const handleNavigateToPerformance = () => {
    navigate('/performance');
  };

  const handleViewResults = (result: QuizResultWithId) => {
    if (onViewResults) {
      onViewResults(result);
    }
  };

  const handleResumeClick = (quiz: InProgressQuiz) => {
    onResumeQuiz(quiz);
  };

  const handleShowMoreInProgress = () => {
    setDisplayedInProgressCount(prevCount => prevCount + 5);
  };

    const handleShowMoreHistory = () => { 
      setDisplayedHistoryCount(prevCount => prevCount + 5); 
    };
  
    const handleStarSubject = async (e: React.MouseEvent, subjectName: string) => {
      e.stopPropagation();
      if (!currentUser) return;
  
      if (undoTimerRef.current && undoSubject) {
        // If there's a pending undo, commit it before proceeding
        toggleStarredSubject(currentUser.uid, undoSubject, false);
        clearTimeout(undoTimerRef.current);
        setUndoSubject(null);
      }
  
      const isCurrentlyStarred = starredItems.subjects.includes(subjectName);
  
      if (isCurrentlyStarred) {
        // Unstarring
        setStarredItems(prev => ({ ...prev, subjects: prev.subjects.filter(s => s !== subjectName) }));
        setUndoSubject(subjectName);
        undoTimerRef.current = setTimeout(() => {
          toggleStarredSubject(currentUser.uid, subjectName, false);
          setUndoSubject(null);
        }, 5000);
      } else {
        // Starring
        setStarredItems(prev => ({ ...prev, subjects: [...prev.subjects, subjectName] }));
        try {
          await toggleStarredSubject(currentUser.uid, subjectName, true);
          setStarredError(null);
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
          setStarredItems(prev => ({ ...prev, subjects: prev.subjects.filter(s => s !== subjectName) }));
          setStarredError(errorMessage);
        }
      }
    };

    const handleUndo = () => {
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
      }
      if (undoSubject) {
        setStarredItems(prev => ({
          ...prev,
          subjects: [...prev.subjects, undoSubject].sort() // Keep it sorted
        }));
        setUndoSubject(null);
      }
    };
      return (
        <div className={styles.dashboard}>
          <motion.div
            className={styles.welcomeCard}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: easeOut }}
          >
            <div>
              <h1 className={styles.welcomeTitle}>Welcome back!</h1>
              <p className={styles.welcomeSubtitle}>Ready for a new challenge?</p>
            </div>
            <div className={styles.actionButtons}>
              <motion.button className={styles.newQuizButton} onClick={handleStartNewQuiz} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <span className="material-symbols-outlined">add</span>
                New Quiz
              </motion.button>
              <motion.button className={`${styles.newQuizButton} ${styles.jambButton}`} onClick={handleStartJambQuiz} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <span className="material-symbols-outlined">school</span>
                JAMB Practice
              </motion.button>
              <motion.button className={`${styles.newQuizButton} ${styles.analysisButton}`} onClick={handleNavigateToPerformance} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <span className="material-symbols-outlined">analytics</span>
                Analysis
              </motion.button>
              <motion.button className={`${styles.newQuizButton} ${styles.studyButton}`} onClick={() => navigate('/study-guide')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <span className="material-symbols-outlined">menu_book</span>
                Study Hub
              </motion.button>
            </div>
          </motion.div>
    
          {isDashboardLoading ? (
            <div className="flex justify-center items-center h-64">
              <Spinner />
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div className="lg:col-span-2" variants={itemVariants}>
                {starredItems.subjects.length > 0 && (
                  <motion.div className="mb-8" variants={containerVariants}>
                    <motion.h2 className={styles.historyTitle} variants={itemVariants}>Starred Subjects</motion.h2>
                    {starredError && <p style={{ color: 'red', marginBottom: '1rem' }}>{starredError}</p>}
                    <div className={styles.starredItemsGrid}>
                      {starredItems.subjects.map(subject => (
                        <motion.div 
                          key={subject} 
                          className={styles.starredItemCard} 
                          variants={itemVariants}
                          onClick={() => {
                            navigate('/jamb-setup', { state: { preselectedSubject: subject } });
                          }}
                        >
                          <Star 
                            isStarred={true} 
                            onClick={(e) => handleStarSubject(e, subject)} 
                          />
                          <p>{subject}</p>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
                {undoSubject && (
                  <div className={styles.undoPopup}>
                    <p>Unstarred {undoSubject}</p>
                    <button onClick={handleUndo}>Undo</button>
                  </div>
                )}
    
                {inProgressQuizzes.length > 0 && (
                  <motion.div className="mb-8" variants={containerVariants}>
                    <motion.h2 className={styles.historyTitle} variants={itemVariants}>Ongoing Quizzes</motion.h2> 
                    <div className="space-y-4">
                      {inProgressQuizzes.slice(0, displayedInProgressCount).map(quiz => (
                        <motion.div key={quiz.id} className={styles.ongoingQuizCard} variants={itemVariants}>
                          <div className={styles.ongoingQuizIcon}>
                            {quiz.type === 'jamb' && quiz.quizSettings.subject ? (
                              getSubjectIcon(quiz.quizSettings.subject)
                            ) : (
                              <span className="material-symbols-outlined text-3xl">{quiz.type === 'jamb' ? 'school' : 'quiz'}</span>
                            )}
                          </div>
                          <div className={`${styles.ongoingQuizContent} min-w-0`}>
                            <div className="flex items-center justify-between">
                              <p className={`${styles.ongoingQuizText} truncate`}>{quiz.quizSettings.topic}</p>
                              <span className={styles.ongoingQuizSubText}>{quiz.userAnswers.length}/{quiz.quizSettings.numQuestions}</span>
                            </div>
                            <div className={styles.progressBarContainer}>
                              <div
                                className={styles.progressBar}
                                style={{ width: `${(quiz.userAnswers.length / quiz.quizSettings.numQuestions) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                          <motion.button
                            onClick={() => handleResumeClick(quiz)}
                            className="flex-shrink-0 p-2 bg-[var(--secondary-500)] rounded-full hover:bg-[var(--secondary-600)] focus:outline-none focus:ring-2 focus:ring-[var(--secondary-300)] flex items-center justify-center"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <span className="material-symbols-outlined text-[var(--text-color-reverse)] hover:translate-x-1 focus:translate-x-1 transition-transform duration-300 ease-in-out">arrow_forward</span>
                          </motion.button>
                        </motion.div>
                      ))}
                    </div>
                    {inProgressQuizzes.length > displayedInProgressCount && (
                      <div className="text-center mt-4">
                        <motion.button
                          onClick={handleShowMoreInProgress}
                          className="text-[var(--secondary-500)] hover:text-[var(--secondary-600)] font-semibold"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          Show More ({inProgressQuizzes.length - displayedInProgressCount} more)
                        </motion.button>
                      </div>
                    )}
                  </motion.div>
                )}
    
                <motion.div variants={containerVariants}>
                  {quizHistory.length > 0 ? (<>
                    <motion.h2 className={styles.historyTitle} variants={itemVariants}>Recent Activity</motion.h2>
                    <div className="space-y-3">
                      {quizHistory.slice(0, displayedHistoryCount).map((result, index) => (
                        <motion.div key={`${result.id}-${index}`} className={styles.historyItem} variants={itemVariants}>
                          <div className={styles.historyItemIcon}>
                            {result.type === 'jamb' && result.settings.subject ? (
                              getSubjectIcon(result.settings.subject)
                            ) : (
                              <span className="material-symbols-outlined">{result.type === 'jamb' ? 'school' : 'done'}</span>
                            )}
                          </div>
                          <div className={styles.historyItemContent}>
                            <p className={styles.historyItemText}>Completed: <strong>{result.settings.topic}</strong></p>
                            <p className={styles.historyItemSubText}>{toDate(result.date).toLocaleString()}</p>
                          </div>
                          <div className={styles.historyItemScore}>
                            <span>{result.score.toFixed(0)}%</span>
                            <motion.button onClick={() => handleViewResults(result)} className="text-sm font-bold text-[var(--primary-500)] hover:underline" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>Review</motion.button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    {quizHistory.length > displayedHistoryCount && (
                      <div className="text-center mt-4">
                        <motion.button
                          onClick={handleShowMoreHistory}
                          className="text-[var(--primary-500)] hover:underline font-semibold"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          Show More ({quizHistory.length - displayedHistoryCount} more)
                        </motion.button>
                      </div>
                    )}
                  </>) : (
                    <p className="text-gray-400 text-center p-8">No recent activity to show.</p>
                  )}
                </motion.div>
              </motion.div>
    
              <KeyStatistics quizHistory={quizHistory} />
            </motion.div>
          )}
        </div>  );
};

export default Dashboard;
