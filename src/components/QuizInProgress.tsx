import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { motion, AnimatePresence, easeOut, easeInOut } from 'motion/react';
import { QuizSettings, UserAnswer, QuizResult, InProgressQuiz } from '../types';
import styles from './QuizInProgress.module.css';
import Calculator from './Calculator';
import NoteManager from './NoteManager';
import { toggleStarredQuestion } from '../services/firebase';
import { useAuth } from './AuthContext';
import { renderFormattedText } from './common/textUtils';
import Star from './common/Star';

interface OutletContextType {
  settings: QuizSettings;
  onFinishQuiz: (result: Omit<QuizResult, 'date' | 'type'> & { inProgressQuizId?: string }) => void;
  onSaveAndExit: (currentQuestionIndex: number, userAnswers: UserAnswer[], quizId?: string) => Promise<void>;
  initialQuestionIndex?: number;
  initialUserAnswers?: UserAnswer[];
  quizType: 'standard' | 'jamb';
  resumedQuizData: InProgressQuiz | null;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut } },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const QuizInProgress: React.FC = () => {
  const {
    onFinishQuiz, onSaveAndExit, initialQuestionIndex = 0, initialUserAnswers = [], resumedQuizData,
  } = useOutletContext<OutletContextType>();
  const { quizId } = useParams<{ quizId: string }>();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(initialQuestionIndex);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>(initialUserAnswers);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isExplanationVisible, setIsExplanationVisible] = useState(false);
  const [glow, setGlow] = useState<'red' | 'green' | 'none'>('none');
  const [timeLeft, setTimeLeft] = useState(60);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isNoteManagerOpen, setIsNoteManagerOpen] = useState(false);
  const [isCurrentQuestionStarred, setIsCurrentQuestionStarred] = useState(false);
  
  // --- Hint State ---
  // 0 = No hint, 1 = Show Level 1, 2 = Show Level 1 & 2
  const [hintLevel, setHintLevel] = useState(0); 

  const { currentUser } = useAuth();

  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const explanationRef = useRef<HTMLDivElement>(null);
  const passageRef = useRef<HTMLDivElement>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const navigate = useNavigate();
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);

  const questions = useMemo(() => resumedQuizData?.questions || [], [resumedQuizData]);
  const settings = useMemo(() => resumedQuizData?.quizSettings, [resumedQuizData]);

  const currentQuestion = questions[currentQuestionIndex];

  useEffect(() => {
    setCurrentQuestionIndex(initialQuestionIndex);
    setUserAnswers(initialUserAnswers);
    setSelectedAnswer(null);
  }, [initialQuestionIndex, initialUserAnswers]);

  useEffect(() => {
    if (isAnswered) {
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [isAnswered]);

  useEffect(() => {
    if (isExplanationVisible) {
      setTimeout(() => {
        explanationRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [isExplanationVisible]);

  // --- Logic to Reset Hints on Question Change ---
  useEffect(() => {
    const currentQuestionData = questions[currentQuestionIndex];
    if (currentQuestionData) {
      const existingAnswer = userAnswers.find(a => a.questionId === currentQuestionData.id);
      if (existingAnswer) {
        setIsAnswered(true);
        setSelectedAnswer(existingAnswer.selectedAnswer);
        if (!existingAnswer.isCorrect) {
          setGlow('red');
        }
      } else {
        setSelectedAnswer(null);
        setIsAnswered(false);
        setGlow('none');
      }
      setIsCurrentQuestionStarred(currentQuestionData.isStarred || existingAnswer?.isStarred || false);
      
      // Reset hints when question changes
      setHintLevel(0);
    }
    setTimeLeft(60);
    setIsExplanationVisible(false);
  }, [currentQuestionIndex, questions, userAnswers]);

  const handleSaveAndExit = useCallback(async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    await onSaveAndExit(currentQuestionIndex, userAnswers, quizId);
    setIsProcessing(false);
    navigate('/');
  }, [isProcessing, onSaveAndExit, currentQuestionIndex, userAnswers, navigate, quizId]);

  const handleTopNavPrevious = () => {
    if (currentQuestionIndex > 0) {
      const newIndex = currentQuestionIndex - 1;
      onSaveAndExit(newIndex, userAnswers, quizId);
      setCurrentQuestionIndex(newIndex);
    }
  };

  const handleTopNavNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      const newIndex = currentQuestionIndex + 1;
      onSaveAndExit(newIndex, userAnswers, quizId);
      setCurrentQuestionIndex(newIndex);
    }
  };

  const handleToggleStar = () => {
    if (!currentUser || !currentQuestion) return;
    const newStarredStatus = !isCurrentQuestionStarred;
    setIsCurrentQuestionStarred(newStarredStatus);
    const originalUserAnswers = [...userAnswers];
    setUserAnswers(prevAnswers => {
      const existingAnswerIndex = prevAnswers.findIndex(a => a.questionId === currentQuestion.id);
      if (existingAnswerIndex !== -1) {
        const updatedAnswers = [...prevAnswers];
        updatedAnswers[existingAnswerIndex] = { ...updatedAnswers[existingAnswerIndex], isStarred: newStarredStatus };
        return updatedAnswers;
      }
      return prevAnswers;
    });

    toggleStarredQuestion(currentUser.uid, currentQuestion, newStarredStatus)
      .catch(error => {
        console.error("Failed to update star status, reverting:", error);
        setIsCurrentQuestionStarred(!newStarredStatus);
        setUserAnswers(originalUserAnswers);
      });
  };

  useEffect(() => {
    if (currentQuestion) {
      const shuffled = [...currentQuestion.options].sort(() => Math.random() - 0.5);
      setShuffledOptions(shuffled);
    }
  }, [currentQuestion]);

  const handleAnswerSelect = useCallback((answer: string) => {
    if (isAnswered) return;
    const trimmedAnswer = answer.trim();
    setSelectedAnswer(trimmedAnswer);
    setIsAnswered(true);

    const isCorrect = trimmedAnswer === currentQuestion.correctAnswer;
    if (!isCorrect) {
      setGlow('red');
    }
    const newUserAnswers = [
      ...userAnswers,
      {
        questionId: currentQuestion.id,
        question: currentQuestion.question,
        selectedAnswer: trimmedAnswer,
        correctAnswer: currentQuestion.correctAnswer,
        isCorrect: isCorrect,
        isStarred: isCurrentQuestionStarred,
      },
    ];
    setUserAnswers(newUserAnswers);
    onSaveAndExit(currentQuestionIndex, newUserAnswers, quizId);
  }, [isAnswered, currentQuestion, userAnswers, onSaveAndExit, currentQuestionIndex, isCurrentQuestionStarred, quizId]);

  useEffect(() => {
    if (settings?.useTimer && !isAnswered) {
      const timer = setInterval(() => {
        setTimeLeft(prevTime => {
          if (prevTime === 1) {
            clearInterval(timer);
            handleAnswerSelect('Time out');
          }
          return prevTime - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [currentQuestionIndex, settings?.useTimer, isAnswered, handleAnswerSelect]);

  const handleNextQuestion = () => {
    const answeredQuestionIds = new Set(userAnswers.map(a => a.questionId));
    let nextUnansweredIndex = questions.findIndex((q, index) => 
      index > currentQuestionIndex && !answeredQuestionIds.has(q.id)
    );
    if (nextUnansweredIndex === -1) {
      nextUnansweredIndex = questions.findIndex(q => !answeredQuestionIds.has(q.id));
    }
    if (nextUnansweredIndex !== -1) {
      onSaveAndExit(nextUnansweredIndex, userAnswers, quizId);
      setCurrentQuestionIndex(nextUnansweredIndex);
      topRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (questions[nextUnansweredIndex]?.questionType === 'passage' && passageRef.current) {
        passageRef.current.scrollTop = 0;
      }
    } else {
      const score = (userAnswers.filter(a => a.isCorrect).length / questions.length) * 100;
      onFinishQuiz({
        settings: settings!,
        answers: userAnswers,
        score,
        questions: questions,
        inProgressQuizId: quizId,
      });
    }
  };

  const getOptionClasses = (option: string) => {
    if (!isAnswered) return '';
    if (option === currentQuestion.correctAnswer) return styles.optionCorrect;
    if (option === selectedAnswer) return styles.optionIncorrect;
    return '';
  };

  if (!resumedQuizData || !currentQuestion || !settings) {
    return <div>Loading quiz session...</div>;
  }

  const progressPercentage = questions.length > 0 ? (userAnswers.length / questions.length) * 100 : 0;
  
  // --- Hint Renderer ---
  const renderHints = () => {
    if (hintLevel === 0 || !currentQuestion.hints) return null;

    return (
      <motion.div 
        className={styles.hintContainer}
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
      >
        {/* Level 1 Hint */}
        {hintLevel >= 1 && currentQuestion.hints.level_1 && (
          <motion.div 
            className={styles.hintBox}
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
          >
            <span className={styles.hintLabel}>Hint 1</span>
            <p className={styles.hintText}>{currentQuestion.hints.level_1}</p>
            
            {/* Button to show next hint */}
            {hintLevel === 1 && currentQuestion.hints.level_2 && (
              <button 
                className={styles.revealNextHintBtn} 
                onClick={() => setHintLevel(2)}
              >
                Need more help?
              </button>
            )}
          </motion.div>
        )}

        {/* Level 2 Hint */}
        {hintLevel >= 2 && currentQuestion.hints.level_2 && (
          <motion.div 
            className={styles.hintBox}
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            style={{ marginTop: '0.5rem' }}
          >
            <span className={styles.hintLabel}>Hint 2</span>
            <p className={styles.hintText}>{currentQuestion.hints.level_2}</p>
          </motion.div>
        )}
      </motion.div>
    );
  };
  // -------------------------

  const renderQuestionContent = () => {
    if (!currentQuestion) return null;

    const hasHints = currentQuestion.hints && (currentQuestion.hints.level_1 || currentQuestion.hints.level_2);

    // Reusable Hint Button
    const HintButton = () => (
      hasHints ? (
        <button 
          onClick={() => setHintLevel(prev => (prev === 0 ? 1 : prev === 1 ? 0 : 0))} // Toggle Hint
          className={`${styles.hintButton} ${hintLevel > 0 ? styles.hintButtonActive : ''}`} 
          title="Show Hint"
          disabled={isAnswered}
        >
          <span className="material-symbols-outlined">lightbulb</span>
        </button>
      ) : null
    );

    // Common Action Bar Component
    const ActionsBar = () => (
      <div className={styles.questionActions}>
        <HintButton />
        {/* Insight Button Removed */}
        <Star
          isStarred={isCurrentQuestionStarred}
          onClick={handleToggleStar}
        />
      </div>
    );

    // Render Logic based on type
    let content;
    switch (currentQuestion.questionType) {
      case 'image':
        content = (
          <>
            <div className={styles.topicContainer}>
               <div /> {/* Spacer */}
               <ActionsBar />
            </div>
            {/* Using ! to assert imageUrl exists for image type */}
            <img src={currentQuestion.imageUrl!} alt="Question diagram" className={styles.questionImage} />
            <h2 className={styles.question}>{currentQuestion.question}</h2>
          </>
        );
        break;
      case 'passage':
        content = (
          <>
            <div className={styles.topicContainer}>
               <div /> {/* Spacer */}
               <ActionsBar />
            </div>
            {currentQuestion.instruction && (
              <p className={styles.instruction}>{currentQuestion.instruction}</p>
            )}
            <div ref={passageRef} className={styles.passageContent}>
              <p>{currentQuestion.passage}</p>
            </div>
            <h2 className={styles.question}>{currentQuestion.question}</h2>
          </>
        );
        break;
      case 'standard':
      default:
        content = (
          <>
            <div className={styles.topicContainer}>
              <div>
                {currentQuestion.topic && (
                  <p className={styles.questionTopic}>{currentQuestion.topic}</p>
                )}
              </div>
              <ActionsBar />
            </div>
            {currentQuestion.instruction && (
              <p className={styles.instruction}>{currentQuestion.instruction}</p>
            )}
            <h2 className={styles.question}>{renderFormattedText(currentQuestion.question, styles.nonItalicLatex)}</h2>
          </>
        );
        break;
    }

    // Inject Hints below the question text but before options
    return (
      <>
        {content}
        <AnimatePresence>
          {renderHints()}
        </AnimatePresence>
      </>
    );
  };

  return (
    <div className={styles.quizInProgress}>
      <div ref={headerRef} className={styles.header}>
         <div className={styles.headerLeft}>
          <motion.button onClick={handleSaveAndExit} className={styles.iconButton} title="Back" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <span className="material-symbols-outlined">arrow_back</span>
          </motion.button>
          <div className={styles.titleContainer}>
            <h1 className={styles.title}>{settings?.topic}</h1>
            <div className={styles.progress}>
              <p className={styles.progressText}>Question {currentQuestionIndex + 1} of {questions.length}</p>
            </div>
          </div>
        </div>
        <div className={styles.timerContainer}>
          {settings?.useTimer && (
            <div className={styles.timer}>
              <span className="material-symbols-outlined">timer</span>
              <span>{timeLeft}s</span>
            </div>
          )}
          <button onClick={() => setIsCalculatorOpen(true)} className={styles.iconButton} title="Calculator">
            <span className="material-symbols-outlined">calculate</span>
          </button>
          <button onClick={() => setIsNoteManagerOpen(true)} className={styles.iconButton} title="Notes">
            <span className="material-symbols-outlined">description</span>
          </button>

          <button onClick={handleSaveAndExit} className={styles.terminateButton} title="Save & Exit">
            <span className="material-symbols-outlined">exit_to_app</span>
          </button>
        </div>
      </div>

      <div ref={topRef} className={styles.topNavAndProgressContainer}>
         <motion.button
            onClick={handleTopNavPrevious}
            className={styles.iconButton}
            title="Previous Question"
            disabled={currentQuestionIndex === 0}
        >
            <span className="material-symbols-outlined">arrow_back</span>
        </motion.button>
        <div className={styles.progressBar}>
          <div className={styles.progressBarInner} style={{ width: `${progressPercentage}%` }}></div>
        </div>
        <motion.button
            onClick={handleTopNavNext}
            className={styles.iconButton}
            title="Next Question"
            disabled={currentQuestionIndex === questions.length - 1}
        >
            <span className="material-symbols-outlined">arrow_forward</span>
        </motion.button>
      </div>

      <div className={styles.questionContainer}>
        {renderQuestionContent()}
        <motion.div className={styles.options} variants={containerVariants} initial="hidden" animate="visible">
          {shuffledOptions.map((option, index) => (
            <motion.label
              key={index}
              className={`${styles.option} ${selectedAnswer === option ? styles.optionSelected : ''} ${getOptionClasses(option)}`}
              variants={itemVariants}
            >
              <input
                type="radio"
                name="question"
                value={option}
                checked={selectedAnswer === option}
                onChange={() => handleAnswerSelect(option)}
                disabled={isAnswered}
                className={styles.customRadio}
              />
              <span className={styles.optionLabel}>{renderFormattedText(option, styles.nonItalicLatex)}</span>
            </motion.label>
          ))}
        </motion.div>
      </div>

      {isAnswered && selectedAnswer === 'Time out' && (
        <div className="mt-6 p-4 bg-red-100 text-red-700 rounded-lg shadow-neumorphic-sm animate-fade-in">
          <h3 className="font-bold text-lg mb-2">Time&apos;s Up!</h3>
          <p>The correct answer was: {currentQuestion.correctAnswer}</p>
        </div>
      )}

      {/* Explanation Section */}
      {isAnswered && currentQuestion.explanation && (() => {
        const getGlowClass = () => {
          if (glow === 'red') return styles.glowRed;
          if (glow === 'green') return styles.glowGreen;
          return '';
        };

        return (
          <div
            ref={explanationRef}
            className={`mt-6 p-4 bg-base rounded-lg shadow-neumorphic-sm animate-fade-in transition-shadow duration-500 ease-out ${getGlowClass()}`}
            onAnimationEnd={() => {
              if (glow === 'green') {
                setTimeout(() => {
                  setGlow('none');
                }, 50); 
              }
            }}
          >
            <div
              className="flex justify-between items-center cursor-pointer"
              onClick={() => {
                if (glow === 'red') {
                  setGlow('green');
                }
                setIsExplanationVisible(!isExplanationVisible);
              }}
            >
              <div className="flex items-center">
                <h3 className="font-bold text-lg">Explanation</h3>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsNoteManagerOpen(true);
                  }}
                  className={styles.iconButton}
                  title="Take a note"
                  style={{ marginLeft: '1rem' }}
                >
                  <span className="material-symbols-outlined">description</span>
                </button>                            
              </div>
              <span className="material-symbols-outlined">
                {isExplanationVisible ? 'expand_less' : 'expand_more'}
              </span>
            </div>            
            <AnimatePresence>
              {isExplanationVisible && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: easeInOut }}
                  className="text-[var(--text-explanation)] whitespace-pre-wrap mt-2 text-[1.1rem]"
                >
                  {renderFormattedText(currentQuestion.explanation, styles.enlargedNumber)}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        );
      })()}

      <div ref={bottomRef} className={styles.navigation}>
        {isAnswered && (
          <motion.button
            onClick={handleNextQuestion}
            className={`${styles.navButton} ${styles.nextButton}`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {userAnswers.length === questions.length ? 'Finish Quiz' : 'Next Question'}
          </motion.button>
        )}
      </div>

      <Calculator isOpen={isCalculatorOpen} onClose={() => setIsCalculatorOpen(false)} />
      <AnimatePresence>
        {isNoteManagerOpen && <NoteManager onClose={() => setIsNoteManagerOpen(false)} />}
      </AnimatePresence>
    </div>
  );
};

export default QuizInProgress;