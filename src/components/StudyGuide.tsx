import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { generateStudyGuide } from '../services/aiService';
import { saveStudyGuide, getStudyGuides, fetchJambQuestions } from '../services/firebase';
import { useAuth } from './AuthContext';
import { StudyGuide as StudyGuideType, QuizQuestion, StarredItems } from '../types';

interface StudyGuideOutletContextType {
  starredItems: StarredItems;
}

import { allSubjectsAndTopics } from '../data/subjects';
import FormattedText from './common/FormattedText';
import StudyHistory from './StudyHistory';
import Spinner from './Spinner';
import Dropdown from './common/Dropdown';
import SearchableDropdown2 from './common/SearchableDropdown2';

import { usePageTheme } from './PageThemeContext';

const StudyGuide: React.FC = () => {
  const { setPageTheme } = usePageTheme();
  const { starredItems } = useOutletContext<StudyGuideOutletContextType>();
  const studyGuideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPageTheme('study');
    return () => setPageTheme('default'); // Reset on unmount
  }, [setPageTheme]);

  const [isViewingHistory, setIsViewingHistory] = useState(false);

  const [studyMode, setStudyMode] = useState<'jamb' | 'normal'>('jamb');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [normalTopic, setNormalTopic] = useState('');
  const [displayedTopic, setDisplayedTopic] = useState('');
  const [studyGuide, setStudyGuide] = useState('');
  const [nextStudyGuide, setNextStudyGuide] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const processGuideContent = (content: string) => {
    let processedContent = content.trim();
    if (processedContent.startsWith('```markdown') && processedContent.endsWith('```')) {
      processedContent = processedContent.substring(processedContent.indexOf('\n') + 1, processedContent.lastIndexOf('```')).trim();
    }
    return processedContent;
  };

  const [error, setError] = useState<string | null>(null);
  const [studyHistory, setStudyHistory] = useState<StudyGuideType[]>([]);
  const [displayedHistoryCount, setDisplayedHistoryCount] = useState(10);

  const handleShowMoreHistory = () => {
    setDisplayedHistoryCount(prevCount => prevCount + 10);
  };

  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const subjects = Object.keys(allSubjectsAndTopics);

  const sortedSubjects = useMemo(() => {
    if (!subjects || !starredItems) return [];
    return [...subjects].sort((a, b) => {
      const aIsStarred = starredItems.subjects.includes(a);
      const bIsStarred = starredItems.subjects.includes(b);
      if (aIsStarred && !bIsStarred) return -1;
      if (!aIsStarred && bIsStarred) return 1;
      return a.localeCompare(b);
    });
  }, [subjects, starredItems]);

  const topics = useMemo(() => {
    return selectedSubject ? allSubjectsAndTopics[selectedSubject] : {};
  }, [selectedSubject]);

  const sortedTopics = useMemo(() => {
    if (!selectedSubject || !topics || !starredItems) return {};
    const sorted: Record<string, string[]> = {};
    for (const section in topics) {
      sorted[section] = [...topics[section]].sort((a, b) => {
        const aIsStarred = starredItems.topics[selectedSubject]?.includes(a);
        const bIsStarred = starredItems.topics[selectedSubject]?.includes(b);
        if (aIsStarred && !bIsStarred) return -1;
        if (!aIsStarred && bIsStarred) return 1;
        return a.localeCompare(b);
      });
    }
    return sorted;
  }, [selectedSubject, topics, starredItems]);

  const getNextTopic = useCallback(() => {
    if (studyMode !== 'jamb' || !selectedSubject || !selectedTopic) return null;

    const sections = Object.keys(sortedTopics);
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      const topicsInSection = sortedTopics[section];
      const topicIndex = topicsInSection.indexOf(selectedTopic);
      if (topicIndex !== -1 && topicIndex < topicsInSection.length - 1) {
        return topicsInSection[topicIndex + 1];
      }
    }
    return null;
  }, [studyMode, selectedSubject, selectedTopic, sortedTopics]);

  const handlePreGenerateNextGuide = useCallback(async () => {
    const nextTopic = getNextTopic();
    if (nextTopic) {
      try {
        const topicToGenerate = `${selectedSubject}: ${nextTopic}`;
        const sampleQuestions = await fetchJambQuestions(selectedSubject, 15, [nextTopic]);
        const guide = await generateStudyGuide(topicToGenerate, sampleQuestions);
        const processedGuide = processGuideContent(guide);
        setNextStudyGuide(processedGuide);
      } catch (error) {
        console.error("Failed to pre-generate next study guide:", error);
        setNextStudyGuide(null);
      }
    }
  }, [getNextTopic, selectedSubject]);

  useEffect(() => {
    if (currentUser) {
      getStudyGuides(currentUser.uid)
        .then(history => setStudyHistory(history.map(item => ({ ...item, guide: processGuideContent(item.guide) }))))
        .catch(err => {
          console.error(String(err));
          setError('Failed to fetch study history.');
        });
    }
  }, [currentUser]);

  useEffect(() => {
    setError(null); // Clear error when subject changes
    setNextStudyGuide(null); // Clear pre-generated guide
  }, [selectedSubject]);

  useEffect(() => {
    setError(null); // Clear error when topic changes
    setNextStudyGuide(null); // Clear pre-generated guide
  }, [selectedTopic, normalTopic]);

  const handleGenerateStudyGuide = async (e: React.FormEvent, topic?: string) => {
    e.preventDefault();
    setIsViewingHistory(false);
    
    let topicToGenerate = '';
    const subjectToGenerate = selectedSubject;
    const currentTopic = topic || (studyMode === 'jamb' ? selectedTopic : normalTopic);
    let sampleQuestions: QuizQuestion[] | undefined;

    if (studyMode === 'jamb') {
      if (!subjectToGenerate || !currentTopic) {
        setError('Please select a subject and a topic.');
        return;
      }
      topicToGenerate = `${subjectToGenerate}: ${currentTopic}`;
      sampleQuestions = await fetchJambQuestions(subjectToGenerate, 15, [currentTopic]);
    } else {
      if (!currentTopic) {
        setError('Please enter a topic.');
        return;
      }
      topicToGenerate = currentTopic;
    }

    setIsLoading(true);
    setError(null);
    setStudyGuide('');

    try {
              const guide = await generateStudyGuide(topicToGenerate, sampleQuestions);
              const processedGuide = processGuideContent(guide);
              setStudyGuide(processedGuide);      setDisplayedTopic(topicToGenerate);
      console.log(guide)
      if (currentUser) {
        const id = await saveStudyGuide(currentUser.uid, topicToGenerate, guide);
        setStudyHistory([{ id, userId: currentUser.uid, topic: topicToGenerate, guide, createdAt: new Date() }, ...studyHistory]);
      }
      // Pre-generate the next guide
      handlePreGenerateNextGuide();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Failed to generate study guide.";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLearnNext = () => {
    const nextTopic = getNextTopic();
    if (nextTopic) {
      const topicToDisplay = `${selectedSubject}: ${nextTopic}`;
      if (nextStudyGuide) {
        const processedGuide = processGuideContent(nextStudyGuide);
        setStudyGuide(processedGuide);
        setSelectedTopic(nextTopic);
        setDisplayedTopic(topicToDisplay);
        setNextStudyGuide(null);
        if (currentUser) {
          saveStudyGuide(currentUser.uid, topicToDisplay, processedGuide).then((id) => {
            setStudyHistory([{ id, userId: currentUser.uid, topic: topicToDisplay, guide: processedGuide, createdAt: new Date() }, ...studyHistory]);
          });
        }
        handlePreGenerateNextGuide(); // Pre-generate the *next* next one
      } else {
        setSelectedTopic(nextTopic);
        handleGenerateStudyGuide(new Event('submit') as unknown as React.FormEvent, nextTopic);
      }
      studyGuideRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleTestKnowledge = () => {
    const parts = displayedTopic.split(': ');
    if (parts.length === 2) {
      const [subject, topic] = parts;
      navigate('/jamb-setup', { state: { preselectedSubject: subject, preselectedTopics: [topic] } });
    } else {
      navigate('/quiz/setup', { state: { topic: displayedTopic } });
    }
  };

  const handleSelectGuide = (guide: StudyGuideType) => {
    if (!guide.topic) return;
    
    setStudyGuide(processGuideContent(guide.guide));
    setDisplayedTopic(guide.topic);
    setIsViewingHistory(true);

    const parts = guide.topic.split(': ');
    if (parts.length === 2) {
      const [subject, topic] = parts;
      if (allSubjectsAndTopics[subject] && Object.values(allSubjectsAndTopics[subject]).flat().includes(topic)) {
        setStudyMode('jamb');
        setSelectedSubject(subject);
        setSelectedTopic(topic);
        setNormalTopic('');
        return;
      }
    }
    
    setStudyMode('normal');
    setNormalTopic(guide.topic);
    setSelectedSubject('');
    setSelectedTopic('');
  };

  const guideTitle = useMemo(() => {
    if (!displayedTopic) return '';
    const parts = displayedTopic.split(': ');
    return parts.length === 2 ? parts[1] : parts[0];
  }, [displayedTopic]);

  return (
    <main className="flex-1 bg-background text-foreground p-4 sm:p-6 md:p-8">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="space-y-6">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl" style={{color: 'var(--text-color)'}}>Personalized Study Guide</h1>
            <div className="flex items-center gap-2 rounded-lg bg-secondary p-2">
              <button 
                className={`flex-1 rounded-md px-4 py-2 text-sm font-semibold transition-colors ${studyMode === 'jamb' ? 'shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
                style={studyMode === 'jamb' ? {backgroundColor: 'var(--primary-500)', color: 'white'} : {}}
                onClick={() => setStudyMode('jamb')}
              >
                JAMB Study
              </button>
              <button 
                className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${studyMode === 'normal' ? 'shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
                style={studyMode === 'normal' ? {backgroundColor: 'var(--primary-500)', color: 'white'} : {}}
                onClick={() => setStudyMode('normal')}
              >
                Normal Study
              </button>
            </div>

            {studyMode === 'jamb' ? (
              <form onSubmit={(e) => handleGenerateStudyGuide(e)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="subject" style={{color: 'var(--text-color-secondary)'}}>Subject</label>
                    <Dropdown
                      options={sortedSubjects}
                      selectedValue={selectedSubject}
                      onSelect={(subject) => {
                        setSelectedSubject(subject);
                        setSelectedTopic('');
                        setIsViewingHistory(false);
                      }}
                      placeholder="Select Subject"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="topic" style={{color: 'var(--text-color-secondary)'}}>Topic</label>
                    <SearchableDropdown2
                      options={sortedTopics}
                      selectedValue={selectedTopic}
                      onSelect={setSelectedTopic}
                      placeholder="Select Topic"
                      disabled={!selectedSubject || isViewingHistory}
                    />
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => handleGenerateStudyGuide(e)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="subtopic" style={{color: 'var(--text-color-secondary)'}}>What specific topic do you want to focus on?</label>
                  <input 
                    id="subtopic"
                    value={normalTopic}
                    onChange={(e) => setNormalTopic(e.target.value)}
                    placeholder="e.g., Quadratic Equations, Photosynthesis"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </form>
            )}

            <button onClick={(e) => handleGenerateStudyGuide(e)} style={{backgroundColor: 'var(--primary-500)'}} className="group inline-flex w-full items-center justify-center rounded-lg px-8 py-3 text-lg font-semibold text-white ring-offset-background transition-all duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-95">
              Generate Guide
              <span className="material-symbols-outlined ml-2 transition-transform duration-300 group-hover:rotate-45">arrow_forward</span>
            </button>

            {error && <p className="text-red-500 text-center mt-4">Error: {error}</p>}

            {isLoading && (
              <div className="flex items-center justify-center py-10">
                <Spinner />
              </div>
            )}

            {studyGuide && (
              <div ref={studyGuideRef} className="space-y-6 pt-6">
                <div className="rounded-xl bg-[var(--card-bg)] text-card-foreground shadow-lg transition-all duration-300">
                  <div className="flex flex-col space-y-1.5 p-4 sm:p-6">
                    <h3 className="text-xl font-semibold leading-none tracking-tight sm:text-2xl" style={{color: 'var(--text-color)'}}>{guideTitle}</h3>
                    <p className="text-sm text-muted-foreground">Generated on: {new Date().toLocaleDateString()}</p>
                  </div>
                  <div className="p-4 pt-0 space-y-4 sm:p-6 sm:pt-0">
                    <FormattedText text={studyGuide} />
                    <div className="flex flex-col sm:flex-row gap-4">
                      <button onClick={handleTestKnowledge} className="outline-button inline-flex w-full items-center justify-center rounded-full px-6 py-2.5 text-base font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto">
                        Test My Knowledge
                        <span className="material-symbols-outlined ml-2">quiz</span>
                      </button>
                      {studyMode === 'jamb' && getNextTopic() && (
                        <button onClick={handleLearnNext} className="inline-flex w-full items-center justify-center rounded-full bg-transparent px-6 py-2.5 text-base font-medium text-gray-400 ring-offset-background transition-colors hover:bg-gray-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto">
                          Learn Next
                          <span className="material-symbols-outlined ml-2">arrow_forward</span>
                          <span className="text-xs text-gray-400 ml-2">({getNextTopic()})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <aside className="">
          <h2 className="text-2xl font-bold" style={{color: 'var(--text-color)'}}>Study History</h2>
          <div className="relative rounded-xl">
            <StudyHistory history={studyHistory.slice(0, displayedHistoryCount)} onSelectGuide={handleSelectGuide} />
          </div>
          {studyHistory.length > displayedHistoryCount && (
            <div className="text-center mt-4">
              <button
                onClick={handleShowMoreHistory}
                className="text-[var(--primary-500)] hover:underline font-semibold"
              >
                Show More ({studyHistory.length - displayedHistoryCount} more)
              </button>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};

export default StudyGuide;
