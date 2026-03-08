import React, { useState, useCallback, useEffect, Suspense } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { QuizSettings, QuizResult, QuizQuestion, QuizResultWithId, InProgressQuiz, Difficulty, UserAnswer } from '../types';
import { generateQuiz } from '../services/aiService';
import { fetchJambQuestions, getStarredItems } from '../services/firebase';
import Loader from './common/Loader';
import { useAuth } from './AuthContext';
import { db } from '../services/firebase';
import { collection, getDocs, addDoc, query, orderBy, Timestamp, deleteDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { AnimatePresence, motion, spring } from 'motion/react';
import AuthForm from './AuthForm';
import Header from './common/Header';
import { updateStreak } from '../hooks/useStreak';

import { PageThemeProvider } from './PageThemeContext';

import { NavLink } from 'react-router-dom';
import ThemeSwitcher from './common/ThemeSwitcher';

const backdropVariants = {
  visible: { opacity: 1 },
  hidden: { opacity: 0 },
};

const panelVariants = {
  visible: { x: 0, transition: { type: spring, stiffness: 300, damping: 30 } },
  hidden: { x: "100%", transition: { type: spring, stiffness: 300, damping: 30 } },
};


const Root: React.FC = () => {
  const { currentUser, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };


  const getMobileNavLinkClass = ({ isActive }: { isActive: boolean }) => {
    const baseClasses = 'text-[var(--text-light)] text-lg font-medium leading-normal block p-3 rounded-lg';
    return `${baseClasses} ${isActive ? 'bg-[var(--primary-920)] text-[var(--primary-300)]' : 'hover:bg-[var(--background-dark)]'}`;
  };


  const [quizSettings, setQuizSettings] = useState<QuizSettings | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizResultWithId[]>([]);
  const [inProgressQuizzes, setInProgressQuizzes] = useState<InProgressQuiz[]>([]);
  const [currentResult, setCurrentResult] = useState<QuizResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loaderMessage, setLoaderMessage] = useState<string>('Loading...');
  const [isDashboardLoading, setIsDashboardLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [resumedQuizData, setResumedQuizData] = useState<InProgressQuiz | null>(null);
  const [quizType, setQuizType] = useState<'standard' | 'jamb'>('standard');
  const [starredItems, setStarredItems] = useState<{ subjects: string[], topics: { [key: string]: string[] } }>({ subjects: [], topics: {} }); // Add this state

  useEffect(() => {
    if (currentUser) {
      getStarredItems(currentUser.uid).then(setStarredItems);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!location.pathname.startsWith('/quiz/in-progress')) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const fetchQuizHistory = useCallback(async () => {
    if (!currentUser) return;
    setIsDashboardLoading(true);
    try {
      const q = query(
        collection(db, `users/${currentUser.uid}/quizHistory`),
        orderBy("date", "desc")
      );
      const querySnapshot = await getDocs(q);
      const history = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { ...data, id: doc.id, date: (data.date as Timestamp).toDate() } as QuizResultWithId;
      });
      setQuizHistory(history);
    } catch (err) {
      console.error("Error fetching quiz history:", err);
      setError("Failed to load quiz history.");
    } finally {
      setIsDashboardLoading(false);
    }
  }, [currentUser]);

  const fetchInProgressQuizzes = useCallback(async () => {
    if (!currentUser) return;
    try {
      const q = query(
        collection(db, `users/${currentUser.uid}/inProgressQuizzes`),
        orderBy("savedAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      setInProgressQuizzes(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as InProgressQuiz));
    } catch (err) {
      console.error("Error fetching in-progress quizzes:", err);
      setError("Failed to load in-progress quizzes.");
    }
  }, [currentUser]);


  const handleStartQuiz = useCallback(async (settings: QuizSettings) => {
    if (!currentUser) return;
    setLoaderMessage('Setting up your quiz...');
    setIsLoading(true);
    setError(null);
    try {
      const questions = await generateQuiz(settings.topic, settings.difficulty, settings.numQuestions);
      const newQuizData: Omit<InProgressQuiz, 'id'> = {
        userId: currentUser.uid,
        quizSettings: settings,
        userAnswers: [],
        currentQuestionIndex: 0,
        savedAt: new Date(),
        type: 'standard',
        questions: questions,
      };
      const docRef = await addDoc(collection(db, `users/${currentUser.uid}/inProgressQuizzes`), newQuizData);
      
      setQuizSettings(settings);
      setQuizQuestions(questions);
      setQuizType('standard');
      navigate(`/quiz/in-progress/${docRef.id}`);
    } catch (err) {
      setError('Failed to generate quiz. Please check your API key and try again.');
      console.error(err);
      navigate('/quiz/setup');
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, navigate]);

  const handleStartJambQuiz = useCallback(async (subject: string, numQuestions: number, topics: string[], useTimer: boolean) => {
    if (!currentUser) return;
    setLoaderMessage('Fetching JAMB questions...');
    setIsLoading(true);
    setError(null);
    try {
      const questions = await fetchJambQuestions(subject, numQuestions, topics);
      if (!questions || questions.length < numQuestions) {
        setError(`Only found ${questions.length} questions for ${subject} on the selected topics. Please select fewer questions or more topics.`);
        navigate('/jamb-setup');
        return;
      }
      const getTopicString = () => {
        if (!topics || topics.length === 0) return '';
        if (topics.length > 1) return `: ${topics.length} topics`;
        return `: ${topics[0]}`;
      };
      const settings: QuizSettings = {
        subject: subject,
        topic: `${subject}${getTopicString()} (JAMB)`,
        difficulty: Difficulty.Medium,
        numQuestions: numQuestions,
        useTimer: useTimer,
        topics: topics,
      };
      const newQuizData: Omit<InProgressQuiz, 'id'> = {
        userId: currentUser.uid,
        quizSettings: settings,
        userAnswers: [],
        currentQuestionIndex: 0,
        savedAt: new Date(),
        type: 'jamb',
        questions: questions,
      };
      const docRef = await addDoc(collection(db, `users/${currentUser.uid}/inProgressQuizzes`), newQuizData);
      
      setQuizSettings(settings);
      setQuizQuestions(questions);
      setQuizType('jamb');
      navigate(`/quiz/in-progress/${docRef.id}`);
    } catch (err) {
      setError('Failed to fetch JAMB quiz. Please try again.');
      console.error(err);
      navigate('/jamb-setup');
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, navigate]);

  const saveQuizProgress = useCallback(async (currentQuestionIndex: number, userAnswers: UserAnswer[], quizId?: string) => {
    if (!currentUser || !quizId) return;

    const progressData = {
      userAnswers: userAnswers,
      currentQuestionIndex: currentQuestionIndex,
      savedAt: new Date(),
    };
    try {
      const quizDocRef = doc(db, `users/${currentUser.uid}/inProgressQuizzes`, quizId);
      await updateDoc(quizDocRef, progressData);
    } catch (err) {
      console.error("Error saving quiz progress:", err);
    }
  }, [currentUser]);

  const handleFinishQuiz = useCallback(async (result: Omit<QuizResult, 'date' | 'type'> & { inProgressQuizId?: string }) => {
    const { inProgressQuizId, ...restOfResult } = result;
    const resultWithDateAndType: QuizResult = {
      ...restOfResult,
      date: new Date(),
      type: restOfResult.settings.topic.includes('(JAMB)') ? 'jamb' : 'standard',
    };
    if (!currentUser) {
      setCurrentResult(resultWithDateAndType);
      navigate('/quiz/result');
      return;
    }
    try {
      const resultForFirebase: Omit<QuizResult, 'date'> & { date: Timestamp; inProgressQuizId?: string } = {
        ...resultWithDateAndType,
        date: Timestamp.fromDate(resultWithDateAndType.date as Date),
      };
      if (inProgressQuizId) {
        resultForFirebase.inProgressQuizId = inProgressQuizId;
      }
      await addDoc(collection(db, `users/${currentUser.uid}/quizHistory`), resultForFirebase);
      await updateStreak(currentUser.uid); // Update streak
      if (inProgressQuizId) {
        await deleteDoc(doc(db, `users/${currentUser.uid}/inProgressQuizzes`, inProgressQuizId));
      }
      await fetchQuizHistory();
      await fetchInProgressQuizzes();
      setCurrentResult(resultWithDateAndType);
      navigate('/quiz/result');
    } catch (err) {
      console.error("Error saving quiz result:", err);
      setError("Failed to save quiz result.");
      setCurrentResult(resultWithDateAndType);
      navigate('/quiz/result');
    }
  }, [currentUser, fetchQuizHistory, fetchInProgressQuizzes, navigate]);

  const handleViewResult = useCallback((result: QuizResultWithId) => {
    setCurrentResult(result);
    navigate('/quiz/result');
  }, [navigate]);

  const handleResumeQuiz = useCallback(async (quiz: InProgressQuiz) => {
    navigate(`/quiz/in-progress/${quiz.id}`);
  }, [navigate]);

  const handleTryAgain = useCallback(() => {
    if (quizSettings) {
      if (quizType === 'jamb') {
        navigate('/jamb-setup');
      } else {
        handleStartQuiz(quizSettings);
      }
    } else {
      setQuizSettings(null);
      setQuizQuestions([]);
      setCurrentResult(null);
      navigate('/quiz/setup');
    }
  }, [quizSettings, handleStartQuiz, navigate, quizType]);

  useEffect(() => {
    fetchQuizHistory();
    fetchInProgressQuizzes();
  }, [fetchQuizHistory, fetchInProgressQuizzes]);


  useEffect(() => {
    const match = location.pathname.match(/\/quiz\/in-progress\/(.+)/);
    const quizId = match ? match[1] : null;

    const fetchQuizData = async () => {
      if (!quizId || !currentUser) return;

      // Only fetch if resumedQuizData is null OR the quizId in the URL
      // does not match the currently loaded resumedQuizData.id
      if (resumedQuizData?.id === quizId) {
        return;
      }

      setIsLoading(true);
      setLoaderMessage('Loading your quiz...');
      try {
        const quizDocRef = doc(db, `users/${currentUser.uid}/inProgressQuizzes`, quizId);
        const quizDoc = await getDoc(quizDocRef);
        if (quizDoc.exists()) {
          const quizData = { id: quizDoc.id, ...quizDoc.data() } as InProgressQuiz;
          setQuizSettings(quizData.quizSettings);
          setQuizQuestions(quizData.questions || []);
          setResumedQuizData(quizData);
          setQuizType(quizData.type || 'standard');
        } else {
          setError('Quiz not found.');
          navigate('/');
        }
      } catch (err) {
        console.error("Error fetching quiz:", err);
        setError("Failed to load quiz.");
        navigate('/');
      } finally {
        setIsLoading(false);
      }
    };

    if (quizId) {
      fetchQuizData();
    } else {
      // Clear quiz-related states when navigating away from a quiz route
      setQuizQuestions([]);
      setQuizSettings(null);
      setResumedQuizData(null);
    }
  }, [currentUser, location.pathname, navigate, resumedQuizData?.id]);  if (loading) {
    return <Loader message="Loading user session..." isLoading={loading} />;
  }

  if (!currentUser) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: 'var(--background-dark)' }}>
        <AuthForm />
      </div>
    );
  }

  if (isLoading) {
    return <Loader message={loaderMessage} isLoading={isLoading} />;
  }

  return (
    <div style={{ minHeight: '100vh', fontFamily: '"Spline Sans", "Noto Sans", sans-serif', backgroundColor: 'var(--background-dark)', color: 'var(--text-light)' }}>
      <Header onToggleMobileMenu={toggleMobileMenu} />
      <main className="w-full max-w-7xl mx-auto lg:px-4">
        <Suspense fallback={<Loader message="Loading page..." />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <PageThemeProvider>
              <Outlet context={{
                quizHistory,
                isDashboardLoading,
                inProgressQuizzes,
                onStartQuiz: handleStartQuiz,
                onViewResults: handleViewResult,
                onResumeQuiz: handleResumeQuiz,
                error,
                quizSettings,
                quizQuestions,
                onFinishQuiz: handleFinishQuiz,
                onSaveAndExit: saveQuizProgress,
                initialQuestionIndex: resumedQuizData?.currentQuestionIndex,
                initialUserAnswers: resumedQuizData?.userAnswers,
                currentResult,
                onTryAgain: handleTryAgain,
                onStartJambQuiz: handleStartJambQuiz,
                quizType,
                resumedQuizData,
                starredItems,
                setStarredItems,
              }} />
            </PageThemeProvider>
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-black bg-opacity-75 z-[1001] md:hidden"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              onClick={closeMobileMenu}
            />
            <motion.div
              className="fixed top-0 right-0 w-64 h-full bg-[var(--background-light)] shadow-lg p-6 z-[1002]"
              variants={panelVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-8">
                <ThemeSwitcher />
                <button onClick={closeMobileMenu} className="text-[var(--text-light)]">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <nav className="flex flex-col gap-4">
                <NavLink className={getMobileNavLinkClass} to="/" onClick={closeMobileMenu}>Home</NavLink>
                <NavLink className={getMobileNavLinkClass} to="/quiz/setup" onClick={closeMobileMenu}>Quizzes</NavLink>
                <NavLink className={getMobileNavLinkClass} to="/jamb-setup" onClick={closeMobileMenu}>Jamb</NavLink>
                <NavLink className={getMobileNavLinkClass} to="/study-guide" onClick={closeMobileMenu}>Study Hub</NavLink>
                <NavLink className={getMobileNavLinkClass} to="/performance" onClick={closeMobileMenu}>Analysis</NavLink>
                <NavLink className={getMobileNavLinkClass} to="/starred-questions" onClick={closeMobileMenu}>Starred</NavLink>
                <button onClick={() => { logout(); closeMobileMenu(); }} className="flex items-center gap-2 text-red-400 hover:text-white mt-4">
                  <span className="material-symbols-outlined">logout</span>
                  Logout
                </button>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}; 

export default Root;