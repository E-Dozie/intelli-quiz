import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, easeOut } from 'motion/react';
import styles from './JambSetupPage.module.css';
import { fetchQuestionCountForTopic, toggleStarredSubject, toggleStarredTopic } from '../services/firebase';
import { allSubjectsAndTopics } from '../data/subjects';
import { SearchableDropdown } from './common/SearchableDropdown';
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
import { Subjects, Topic } from '../types';
import { useAuth } from './AuthContext';
import Star from './common/Star';



const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut } },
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

import { useLocation, useOutletContext, useNavigate } from 'react-router-dom';

interface JambSetupContextType {
  onStartJambQuiz: (subject: string, numQuestions: number, topics: string[], useTimer: boolean) => void;
  error: string | null;
  starredItems: { subjects: string[], topics: { [key: string]: string[] } };
  setStarredItems: React.Dispatch<React.SetStateAction<{ subjects: string[], topics: { [key: string]: string[] } }>>;
}

import { usePageTheme } from './PageThemeContext';

const JambSetupPage: React.FC = () => {
  const { setPageTheme } = usePageTheme();

  useEffect(() => {
    setPageTheme('jamb');
    return () => setPageTheme('default'); // Reset on unmount
  }, [setPageTheme]);
  const { onStartJambQuiz = () => {}, error = null, starredItems, setStarredItems } = useOutletContext<JambSetupContextType>() || {};
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [numQuestions, setNumQuestions] = useState(10);
  const [subjects, setSubjects] = useState<Subjects>({});

  useEffect(() => {
    const allSubjects = Object.keys(allSubjectsAndTopics).reduce<Subjects>((acc, subjectName) => {
      const subjectData = allSubjectsAndTopics[subjectName];
      const topics: Record<string, Topic[]> = {};
      for (const section in subjectData) {
        topics[section] = subjectData[section].map(topicName => ({
          name: topicName,
          starred: starredItems.topics[subjectName]?.includes(topicName) || false
        }));
      }
      acc[subjectName] = {
        name: subjectName,
        starred: starredItems.subjects.includes(subjectName),
        topics
      };
      return acc;
    }, {});
    setSubjects(allSubjects);
  }, [starredItems]); // Depend on starredItems from context


  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [maxQuestions, setMaxQuestions] = useState(40);
  const [isTopicSelectionEnabled, setIsTopicSelectionEnabled] = useState(false);
  const [useTimer, setUseTimer] = useState(false);
  const [subjectSearchTerm, setSubjectSearchTerm] = useState('');
  const [starredError, setStarredError] = useState<string | null>(null); // New state for error
  const topicSectionRef = useRef<HTMLDivElement>(null);

  // Effect for initial setup from location state (e.g., from dashboard)
  useEffect(() => {
    const { preselectedSubject, preselectedTopics } = location.state || {};
    if (preselectedSubject && subjects[preselectedSubject]) {
      setSelectedSubject(preselectedSubject);
      if (preselectedTopics && preselectedTopics.length > 0) {
        const subjectTopics = Object.values(subjects[preselectedSubject].topics).flat().map((t: Topic) => t.name);
        const validTopics = preselectedTopics.filter((t: string) => subjectTopics.includes(t));
        if (validTopics.length > 0) {
          setSelectedTopics(validTopics);
          setIsTopicSelectionEnabled(true);
        }
      }
    }
  }, [location.state, subjects]);

  // Effect to select a default subject if none is selected
  useEffect(() => {
    // Do not set a default if a subject is being preselected
    if (location.state?.preselectedSubject) return;

    if (!selectedSubject && Object.keys(subjects).length > 0) {
      const subjectNames = Object.keys(subjects).sort();
      setSelectedSubject(subjectNames[0]);
    }
  }, [selectedSubject, subjects, location.state]);

  // Effect for auto-starting a quiz
  useEffect(() => {
    const { preselectedSubject, preselectedTopics, autoStart } = location.state || {};
    if (autoStart && preselectedSubject) {
      const topicsToUse = preselectedTopics || [];
      const timer = setTimeout(async () => {
        const count = await fetchQuestionCountForTopic(preselectedSubject, topicsToUse);
        const quizNumQuestions = Math.min(count, 10);
        onStartJambQuiz(preselectedSubject, quizNumQuestions, topicsToUse, false);
        // Clear the autoStart flag from history state
        navigate(location.pathname, { replace: true, state: { ...location.state, autoStart: undefined } });
      }, 50);

      return () => clearTimeout(timer);
    }
  }, [location.state, navigate, onStartJambQuiz]);

  const availableSubjects = useMemo(() => Object.values(subjects), [subjects]);
  const filteredSubjects = useMemo(() => 
    availableSubjects
      .filter(subject => 
        subject.name.toLowerCase().includes(subjectSearchTerm.toLowerCase())
      )
      .sort((a, b) => {
        if (a.starred && !b.starred) return -1;
        if (!a.starred && b.starred) return 1;
        return a.name.localeCompare(b.name);
      }), 
    [availableSubjects, subjectSearchTerm]
  );
  const availableTopics = selectedSubject ? subjects[selectedSubject]?.topics || [] : [];

  const handleSubjectSelect = (subject: string) => {
    setSelectedSubject(subject);
    setSelectedTopics([]);
  };

  const handleStarSubject = async (subjectName: string) => {
    if (!currentUser) return;
    const isStarred = !subjects[subjectName].starred;

    // Optimistically update the UI
    setSubjects(prev => ({
      ...prev,
      [subjectName]: { ...prev[subjectName], starred: isStarred }
    }));

    try {
      await toggleStarredSubject(currentUser.uid, subjectName, isStarred);
      setStarredError(null); // Clear any previous error
      // Update the global starredItems state
      setStarredItems(prev => {
        const newSubjects = isStarred
          ? [...prev.subjects, subjectName]
          : prev.subjects.filter(s => s !== subjectName);
        return { ...prev, subjects: newSubjects };
      });
    } catch (error: unknown) {
      // Revert optimistic update on error
      setSubjects(prev => ({
        ...prev,
        [subjectName]: { ...prev[subjectName], starred: !isStarred } // Revert starred status
      }));
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
      setStarredError(errorMessage); // Set the error message
    }
  };

  const handleStarTopic = (topicName: string) => {
    if (!currentUser || !selectedSubject) return;

    const newSubjects = { ...subjects };
    const subject = newSubjects[selectedSubject];
    let isStarred = false;

    for (const section in subject.topics) {
      const topicIndex = subject.topics[section].findIndex(t => t.name === topicName);
      if (topicIndex !== -1) {
        isStarred = !subject.topics[section][topicIndex].starred;
        subject.topics[section][topicIndex].starred = isStarred;
        break;
      }
    }

    setSubjects(newSubjects);
    toggleStarredTopic(currentUser.uid, selectedSubject, topicName, isStarred);
  };

  useEffect(() => {
    if (isTopicSelectionEnabled && location.state?.preselectedSubject) {
      // Use a timeout to ensure the element is rendered and animations have started
      const timer = setTimeout(() => {
        topicSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100); // A small delay can help

      return () => clearTimeout(timer); // Cleanup the timer
    }
  }, [isTopicSelectionEnabled, location.state]);

  useEffect(() => {
    if (selectedSubject) {
      const getQuestionCount = async () => {
        const topicsToCount = isTopicSelectionEnabled ? selectedTopics : [];
        const count = await fetchQuestionCountForTopic(selectedSubject, topicsToCount);
        
        const newMax = Math.min(count, 40);
        setMaxQuestions(newMax);

        if (numQuestions > newMax) {
          setNumQuestions(newMax);
        }
      };
      getQuestionCount();
    }
  }, [selectedSubject, selectedTopics, isTopicSelectionEnabled, numQuestions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) {
      alert('Please select a subject.');
      return;
    }
    if (isTopicSelectionEnabled && selectedTopics.length === 0) {
      alert('Please select at least one topic.');
      return;
    }
    onStartJambQuiz(selectedSubject, numQuestions, isTopicSelectionEnabled ? selectedTopics : [], useTimer);
  };

  const getSubjectIcon = (subject: string) => {
    const Icon = subjectIcons[subject.toLowerCase()] || DefaultIcon;
    return <Icon className={styles.cardIcon} />;
  };

  return (
    <motion.div 
      className={styles.pageContainer}
      variants={containerVariants} 
      initial="hidden" 
      animate="visible"
    >
      <div className={styles.contentWrapper}>
        <motion.div className={styles.header} variants={itemVariants}>
          <h1 className={styles.title}>Choose Your Challenge</h1>
          <p className={styles.subtitle}>Select a JAMB subject, and optionally, specific topics to begin.</p>
        </motion.div>

        <motion.form onSubmit={handleSubmit} className={styles.formContainer}>
          {error && <p className={styles.error}>{error}</p>}
          {starredError && <p style={{ color: 'red', marginBottom: '1rem' }}>{starredError}</p>} {/* Display error */}

          <motion.div className={styles.formSection} variants={containerVariants}>
            <h3 className={styles.sectionTitle}>Available Subjects</h3>
            <input 
              type="text"
              placeholder="Search for a subject..."
              className={styles.searchInput}
              value={subjectSearchTerm}
              onChange={(e) => setSubjectSearchTerm(e.target.value)}
            />
            <div className={styles.subjectsGrid}>
              {filteredSubjects.map(subject => (
                  <motion.div 
                    key={subject.name}
                    className={`${styles.subjectCard} ${selectedSubject === subject.name ? styles.selectedCard : ''}`}
                    onClick={() => handleSubjectSelect(subject.name)}
                    variants={itemVariants}
                  >
                    <Star
                      className={styles.starIcon}
                      isStarred={subject.starred}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStarSubject(subject.name);
                      }}
                    />
                    <div className={styles.cardImageWrapper}>
                      {getSubjectIcon(subject.name)}
                    </div>
                    <div className={styles.cardContent}>
                      <p className={styles.cardTitle}>{subject.name}</p>
                    </div>
                  </motion.div>
                ))}
              <motion.div 
                  className={styles.comingSoonCard}
                  variants={itemVariants}
                >
                  <svg className={styles.rocketIcon} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div className={styles.cardContent}>
                    <p className={styles.cardTitle}>More Subjects</p>
                    <p className={styles.subtitle} style={{fontSize: '0.9rem'}}>Coming Soon!</p>
                  </div>
                </motion.div>
            </div>
          </motion.div>

          {selectedSubject && (
            <motion.div ref={topicSectionRef} className={styles.formSection} variants={containerVariants}>
              <div className={styles.toggleContainer}>
                <h3 className={styles.sectionTitle}>Select Specific Topics</h3>
                <label className={styles.toggleSwitch}>
                  <input
                    type="checkbox"
                    checked={isTopicSelectionEnabled}
                    onChange={(e) => setIsTopicSelectionEnabled(e.target.checked)}
                  />
                  <span className={styles.slider}></span>
                </label>
              </div>
              <AnimatePresence>
                {isTopicSelectionEnabled && (
                  <motion.div
                    key="topic-dropdown-wrapper"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: easeOut }}
                  >
                    <SearchableDropdown
                      options={availableTopics}
                      selectedOptions={selectedTopics}
                      onSelectOption={setSelectedTopics}
                      placeholder="Select topic(s)"
                      onStarTopic={handleStarTopic}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          <motion.div className={styles.formSection} variants={itemVariants}>
            <div className={styles.toggleContainer}>
                <label className={styles.label}>Timer (1 min/question)</label>
                <label className={styles.toggleSwitch}>
                  <input
                    type="checkbox"
                    checked={useTimer}
                    onChange={(e) => setUseTimer(e.target.checked)}
                  />
                  <span className={styles.slider}></span>
                </label>
            </div>
          </motion.div>

          <motion.div className={styles.formSection} variants={itemVariants}>
            <label htmlFor="numQuestions" className={styles.label}>
              Number of Questions: <span className={styles.numQuestionsValue}>{numQuestions}</span>
            </label>
            <input
              type="range"
              id="numQuestions"
              min="0"
              max={maxQuestions}
              value={numQuestions}
              onChange={(e) => setNumQuestions(parseInt(e.target.value, 10))}
              className={styles.questionsSlider}
              style={{
                  background: `linear-gradient(to right, var(--primary-500) ${maxQuestions > 0 ? (numQuestions / maxQuestions) * 100 : 0}%, var(--border-color) ${maxQuestions > 0 ? (numQuestions / maxQuestions) * 100 : 0}%)`
              }}
            />
          </motion.div>

          <motion.div className={styles.formSection} variants={itemVariants}>
              <motion.button type="submit" className={styles.startButton} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} disabled={!selectedSubject || maxQuestions === 0 || numQuestions === 0}>
                  Start Quiz
              </motion.button>
          </motion.div>
        </motion.form>
      </div>
    </motion.div>
  );
};

export default JambSetupPage;
