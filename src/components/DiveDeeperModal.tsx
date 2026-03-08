import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import styles from './DiveDeeperModal.module.css';
import { DiveDeeperQuestion, DiveDeeperContent, SimilarQuestion, QuizQuestion } from '../types';
import { analyzeAnswer, generateFiveSimilarQuestions, simplifyQuestion, getAnalogy } from '../services/aiService';
import { useAuth } from './AuthContext';
import { toggleStarredQuestion } from '../services/firebase';
import Loader from './common/Loader';
import { renderFormattedText } from './common/textUtils';

interface DiveDeeperModalProps {
  question: DiveDeeperQuestion | null;
  isOpen: boolean;
  onClose: () => void;
  onStartNewQuiz: (topic: string) => void;
  quizType: string;
}

const DiveDeeperModal: React.FC<DiveDeeperModalProps> = ({ question, isOpen, onClose, onStartNewQuiz, quizType }) => {
  const [content, setContent] = useState<DiveDeeperContent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [view, setView] = useState<'options' | 'content'>('options');
  const [isAnswerVisible, setIsAnswerVisible] = useState<boolean>(false);
  const [isQuestionStarred, setIsQuestionStarred] = useState(question?.isStarred || false);
  const [similarQuestions, setSimilarQuestions] = useState<SimilarQuestion[]>([]);
  const [currentSimilarQuestionIndex, setCurrentSimilarQuestionIndex] = useState(0);

  const handleAction = async (action: string) => {
    if (!question) return;
    setIsLoading(true);
    setContent(null);
    setView('content');
    setIsAnswerVisible(false); // Reset answer visibility
    setSimilarQuestions([]); // Clear previous similar questions
    setCurrentSimilarQuestionIndex(0); // Reset index
    try {
      if (action === 'similar') {
        const responseContent = await generateFiveSimilarQuestions(question);
        setSimilarQuestions(responseContent);
        setContent({ type: action, content: 'loaded' }); // Set dummy content to trigger render
        setIsLoading(false);
      } else if (action === 'explanation') {
        setContent({ type: action, content: question.explanation || 'No explanation available.' });
        setIsLoading(false);
      } else if (action === 'simplify') {
        const responseContent = await simplifyQuestion(question);
        setContent({ type: action, content: responseContent });
        setIsLoading(false);
      } else if (action === 'analogy') {
        const responseContent = await getAnalogy(question);
        setContent({ type: action, content: responseContent });
        setIsLoading(false);
      } else if (action === 'analyze') {
        const responseContent = await analyzeAnswer(question);
        setContent({ type: action, content: responseContent });
        setIsLoading(false);
      }
    } catch (error) {
      console.error(`Error with Dive Deeper action ${action}:`, error);
      const errorMessage = error instanceof Error ? error.message : 'Sorry, something went wrong. Please try again.';
      setContent({ type: 'error', content: errorMessage });
      setIsLoading(false);
    }
  };

  const { currentUser } = useAuth();

  const handleToggleStar = async () => {
    if (!currentUser || !question) return;
    const newStarredStatus = !isQuestionStarred;

    // Determine the question type based on available properties
    let questionType: 'standard' | 'image' | 'passage' = 'standard';
    if (question.imageUrl) {
      questionType = 'image';
    } else if (question.passage) {
      questionType = 'passage';
    }

    try {
      // The DiveDeeperQuestion type is a UserAnswer, which has questionId, question, correctAnswer, etc.
      // We need to construct a QuizQuestion object to pass to toggleStarredQuestion
      const baseQuestion = {
        id: question.questionId,
        question: question.question,
        options: question.options || [],
        correctAnswer: question.correctAnswer,
        explanation: question.explanation || '',
        learningSources: [], // Not available
        topic: question.topic, // This is available on DiveDeeperQuestion
        instruction: question.instruction || undefined,
      };

      const quizQuestion: QuizQuestion = {
        ...baseQuestion,
        questionType: questionType, // Dynamically set the question type
        ...(questionType === 'passage' && { passage: question.passage || '' }),
        ...(questionType === 'image' && { imageUrl: question.imageUrl || '' }),
      };
      await toggleStarredQuestion(currentUser.uid, quizQuestion, newStarredStatus);
      setIsQuestionStarred(newStarredStatus);
    } catch (error) {
      console.error("Error toggling star status:", error);
      // Optionally, show an error message to the user
    }
  };

  useEffect(() => {
    setIsQuestionStarred(question?.isStarred || false);
  }, [question]);

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setView('options');
      setContent(null);
    }, 300); // Delay to allow for closing animation
  };

  const handleBack = () => {
    setView('options');
    setContent(null);
    setIsAnswerVisible(false); // Reset answer visibility
  };

  const renderContent = () => {
    if (isLoading) {
      return <div className={styles.loaderContainer} style={{ height: '100%' }}><Loader /></div>;
    }
    if (!content) return null;

    if (content.type === 'error') {
      return <p className={styles.errorText}>{content.content}</p>;
    }
    
    if (content.type === 'similar') {
      if (similarQuestions.length === 0) return <p>No similar questions found.</p>;
      
      const similarQuestion = similarQuestions[currentSimilarQuestionIndex];
      
      return (
        <div className={styles.similarQuestionContainer}>
          <div className={styles.questionAndNavContainer}>
            <button onClick={() => { setCurrentSimilarQuestionIndex(prev => Math.max(0, prev - 1)); setIsAnswerVisible(false); }} disabled={currentSimilarQuestionIndex === 0} className={styles.similarNavButton}>
              <span className="material-symbols-outlined">arrow_back_ios</span>
            </button>
            <div className={styles.similarQuestionContent}>
              <p className={styles.questionText}>{similarQuestion.question}</p>
              <span className={styles.questionCounter}>{currentSimilarQuestionIndex + 1} of {similarQuestions.length}</span>
            </div>
            <button onClick={() => { setCurrentSimilarQuestionIndex(prev => Math.min(similarQuestions.length - 1, prev + 1)); setIsAnswerVisible(false); }} disabled={currentSimilarQuestionIndex === similarQuestions.length - 1} className={styles.similarNavButton}>
              <span className="material-symbols-outlined">arrow_forward_ios</span>
            </button>
          </div>
          <h4 className={styles.subHeader}>Options</h4>
          <ul className={styles.optionsList}>
            {similarQuestion.options.map((opt, i) => <li key={i}>{opt}</li>)}
          </ul>
          {!isAnswerVisible ? (
            <button onClick={() => setIsAnswerVisible(true)} className={styles.showAnswerButton}>
              <span className="material-symbols-outlined">visibility</span>
              Show Answer
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <p><strong className={styles.correctAnswerText}>Correct Answer:</strong> {similarQuestion.correctAnswer}</p>
            </motion.div>
          )}
        </div>
      );
    }

    return <div className={styles.contentText}>{renderFormattedText(content.content as string, styles.enlargedNumber)}</div>;
  };

  return (
    <motion.div>
      {isOpen && (
        <div className={styles.modalOverlay} onClick={handleClose}>
          <motion.div 
            className={styles.modalContent}
            initial={{ y: '100vh' }}
            animate={{ y: 0 }}
            exit={{ y: '100vh' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              {view === 'content' && <button onClick={handleBack} className={styles.backButton}><span className="material-symbols-outlined">arrow_back</span></button>}
              <h2 className={styles.modalTitle}>Dive Deeper</h2>
              <div className="flex items-center gap-2">
                {question && (
                  <button onClick={handleToggleStar} className={styles.starButton} title={isQuestionStarred ? "Unstar Question" : "Star Question"}>
                    <span className={`material-symbols-outlined ${isQuestionStarred ? styles.starred : ''}`}>{isQuestionStarred ? 'star' : 'star_border'}</span>
                  </button>
                )}
                <button onClick={handleClose} className={styles.closeButton}><span className="material-symbols-outlined">close</span></button>
              </div>
            </div>
            <div className={styles.modalBody}>
              {question && (
                <>
                  <div className={styles.questionText}>{renderFormattedText(question.question, styles.enlargedNumber)}</div>
                  {view === 'options' ? (
                    <div className={styles.optionsGrid}>
                      <button onClick={() => handleAction('similar')} className={styles.optionButton}>
                        <span className="material-symbols-outlined">quiz</span>
                        Generate Similar Questions
                      </button>
                      <button onClick={() => handleAction('explanation')} className={styles.optionButton}>
                        <span className="material-symbols-outlined">lightbulb</span>
                        View Explanation
                      </button>
                      {quizType === 'jamb' && (
                        <button onClick={() => onStartNewQuiz(question.topic)} className={styles.optionButton}>
                          <span className="material-symbols-outlined">play_arrow</span>
                          Start New Quiz on This Topic
                        </button>
                      )}
                    </div>
                  ) : (
                    renderContent()
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default DiveDeeperModal;
