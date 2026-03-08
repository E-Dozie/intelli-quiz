import React, { useEffect, useState, useMemo } from 'react';
import { generatePerformanceAnalysis } from '../services/aiService';
import { QuizResultWithId, UserAnswer } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, AreaChart, Area, TooltipProps } from 'recharts';
import styles from './PerformanceDashboard2.module.css';
import Spinner from './Spinner';
import { useOutletContext } from 'react-router-dom';
import { allSubjectsAndTopics } from '../data/subjects';

interface OutletContextType {
  quizHistory: QuizResultWithId[];
}

interface SubjectMasteryData {
    subject: string;
    score: number;
    questionsAnswered: number;
}

interface TopicBreakdownData {
    topic: string;
    score: number;
    correct: number;
    total: number;
}

interface CustomTooltipProps extends TooltipProps<number, string> {
  // Recharts passes payload to custom tooltips, but it's not in the type
  payload?: { payload: TopicBreakdownData }[];
}

import { usePageTheme } from './PageThemeContext';

const PerformanceDashboard: React.FC = () => {
  const { setPageTheme } = usePageTheme();

  useEffect(() => {
    setPageTheme('analysis');
    return () => setPageTheme('default'); // Reset on unmount
  }, [setPageTheme]);
  const context = useOutletContext<Partial<OutletContextType>>() || {quizHistory: []};
  const [sessions, setSessions] = useState<QuizResultWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<SubjectMasteryData | null>(null);
  const [topicBreakdown, setTopicBreakdown] = useState<TopicBreakdownData[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);

  useEffect(() => {
    setSessions(context.quizHistory || []);
    setLoading(false); 
  }, [context.quizHistory]);

  const subjectMasteryData = useMemo<SubjectMasteryData[]>(() => {
    const subjectStats: Record<string, { correct: number; total: number }> = {};

    sessions.forEach(session => {
        if (session.type === 'jamb' && session.settings.subject) {
            if (!subjectStats[session.settings.subject]) {
                subjectStats[session.settings.subject] = { correct: 0, total: 0 };
            }
            session.answers.forEach((answer: UserAnswer) => {
                subjectStats[session.settings.subject].total++;
                if (answer.isCorrect) {
                    subjectStats[session.settings.subject].correct++;
                }
            });
        }
    });

    return Object.entries(subjectStats).map(([subject, stats]) => ({
        subject,
        score: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
        questionsAnswered: stats.total
    }));
}, [sessions]);

const performanceOverTimeData = useMemo(() => {
    // Filter for JAMB quizzes and sort by date
    const jambSessions = sessions
        .filter(session => 
            session.type === 'jamb' && 
            session.date && 
            (!selectedSubject || session.settings.subject === selectedSubject.subject)
        )
        .sort((a, b) => {
            const dateA = (a.date instanceof Date) ? a.date : a.date.toDate();
            const dateB = (b.date instanceof Date) ? b.date : b.date.toDate();
            return dateA.getTime() - dateB.getTime();
        });

    return jambSessions.map(session => ({
        date: ((session.date instanceof Date) ? session.date : session.date.toDate()).toLocaleDateString(), // Format date for display
        score: Math.round(session.score),
    }));
}, [sessions, selectedSubject]);

useEffect(() => {
    if (!selectedSubject) {
        setTopicBreakdown([]);
        setAiAnalysis(null);
        return;
    };

    const calculateTopicBreakdown = () => {
        const subjectSections = allSubjectsAndTopics[selectedSubject.subject as keyof typeof allSubjectsAndTopics];
        if (!subjectSections) return [];

        const sectionStats: Record<string, { correct: number; total: number }> = {};

        // Initialize stats for all sections to ensure they appear in the chart
        Object.keys(subjectSections).forEach(section => {
            sectionStats[section] = { correct: 0, total: 0 };
        });

        sessions.forEach(session => {
            if (session.type === 'jamb' && session.settings.subject === selectedSubject.subject) {
                if (!session.questions) {
                    console.warn(`Session with ID ${session.id} is missing 'questions' array.`);
                    return; // Skip this session
                }
                session.answers.forEach(answer => {
                    const question = session.questions.find(q => q.id === answer.questionId);
                    if (question && question.topic) {
                        // Find which section this topic belongs to
                        const section = Object.keys(subjectSections).find(sec => 
                            (subjectSections[sec as keyof typeof subjectSections] as string[]).includes(question.topic!)
                        );
                        if (section) {
                            sectionStats[section].total++;
                            if (answer.isCorrect) {
                                sectionStats[section].correct++;
                            }
                        }
                    }
                });
            }
        });
        
        const breakdown = Object.entries(sectionStats).map(([section, stats]) => ({
            topic: section, // Keep 'topic' key for chart compatibility
            score: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
            correct: stats.correct,
            total: stats.total
        })).filter(s => s.total > 0); // Only show sections with questions answered

        setTopicBreakdown(breakdown);
        return breakdown;
    };
    
    const fetchAnalysis = async (breakdownData: TopicBreakdownData[]) => {
        if (breakdownData.length === 0) return;
        setIsLoadingAnalysis(true);
        setAiAnalysis(null);
        try {
            const analysisData = breakdownData.map(d => ({ topic: d.topic, score: d.score, questionsAnswered: d.total }));
            const result = await generatePerformanceAnalysis(selectedSubject.subject, analysisData);
            setAiAnalysis(result);
        } catch (error) {
            console.error(error);
            setAiAnalysis("Sorry, couldn't generate an AI analysis at this time.");
        } finally {
            setIsLoadingAnalysis(false);
        }
    }
    
    const breakdownData = calculateTopicBreakdown();
    if (breakdownData) {
      fetchAnalysis(breakdownData);
    }

}, [selectedSubject, sessions]);

  interface BarClickEvent {
    payload: SubjectMasteryData;
  }
  const handleBarClick = (data: BarClickEvent) => {
    setSelectedSubject(data.payload);
  };

  const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: 'var(--background-light)',
          borderColor: 'var(--border-color)',
          border: '1px solid',
          padding: '0.5rem',
          borderRadius: '0.5rem',
          whiteSpace: 'normal',
          wordWrap: 'break-word',
          maxWidth: '200px' // Limit tooltip width
        }}>
          <p style={{ color: 'var(--text-dark)', marginBottom: '0.25rem' }}>
            <strong style={{ color: '#8B5CF6' }}>{data.topic}</strong>
          </p>
          <p style={{ color: 'var(--text-dark)' }}>Score: {data.score}%</p>
          <p style={{ color: 'var(--text-dark)' }}>Correct: {data.correct}</p>
          <p style={{ color: 'var(--text-dark)' }}>Total: {data.total}</p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return <div className={styles.centered}>Loading...</div>;
  }

  if (sessions.length === 0) {
    return <div className={styles.centered}>No quiz sessions found. Start a quiz to see your performance!</div>;
  }

  return (
    <div className={styles.dashboardContainer}>
      <h1 className={styles.title}>Your Performance</h1>

      <div className={styles.chartCard}>
        <h2 className={styles.chartTitle}>Subject Mastery (JAMB Quizzes)</h2>
        <p style={{marginTop: '-1rem', marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--text-dark)'}}>Click on a subject bar to see a detailed breakdown.</p>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={subjectMasteryData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="subject" stroke="var(--text-dark)" />
            <YAxis stroke="var(--text-dark)" domain={[0, 100]} unit="%" />
            <Tooltip
                cursor={{fill: 'rgba(139, 92, 246, 0.1)'}}
                contentStyle={{
                    backgroundColor: 'var(--background-light)', 
                    borderColor: 'var(--border-color)' 
                }}
                wrapperStyle={{ overflow: 'hidden', whiteSpace: 'normal', zIndex: 1000 }}
            >
            </Tooltip>
            <Bar dataKey="score" name="Mastery" unit="%" style={{cursor: 'pointer'}} onClick={(data) => handleBarClick(data as BarClickEvent)}>
                {subjectMasteryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.subject === selectedSubject?.subject ? '#8B5CF6' : '#A78BFA'} />
                ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {selectedSubject && (
           <div className={styles.chartCard}>
              <div className={styles.cardHeader}>
                  <h2 className={styles.chartTitle}>Detailed Analysis for {selectedSubject.subject}</h2>
                  <button className={styles.closeButton} onClick={() => setSelectedSubject(null)}>Close</button>
              </div>
             
             <div className={styles.detailsGrid}>
                  <div>
                       <h3 style={{fontWeight: 600, marginBottom: '1rem'}}>Performance by Section</h3>
                       <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={topicBreakdown} layout="vertical">
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                              <XAxis type="number" stroke="var(--text-dark)" domain={[0, 100]} unit="%" />
                              <YAxis 
                                  type="category" 
                                  dataKey="topic" 
                                  width={120} 
                                  stroke="var(--text-dark)"
                                  tickFormatter={(value: string) => value.length > 20 ? value.substring(0, 18) + '...' : value}
                              />
                              <Tooltip
                                  cursor={{fill: 'rgba(139, 92, 246, 0.1)'}}
                                  content={<CustomTooltip />}
                                  wrapperStyle={{ overflow: 'hidden', whiteSpace: 'normal', zIndex: 1000 }}
                              />
                              <Bar dataKey="score" name="Score" unit="%" fill="#8B5CF6" />
                          </BarChart>
                       </ResponsiveContainer>
                  </div>
                  <div>
                      <h3 style={{fontWeight: 600, marginBottom: '1rem'}}>AI-Powered Insights</h3>
                      {isLoadingAnalysis ? (
                          <div className={styles.loaderContainer}><Spinner /></div>
                      ) : (
                          <div className={styles.aiInsights}>
                             {aiAnalysis && aiAnalysis.split('\n').map((line, i) => {
                                  let formattedLine: React.ReactNode = line;

                                  // Handle bold text (e.g., **text**)
                                  formattedLine = (formattedLine as string).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                                  // Handle italic text (e.g., *text*)
                                  formattedLine = (formattedLine as string).replace(/\*(.*?)\*/g, '<em>$1</em>');

                                  if (line.startsWith('### ')) {
                                      return <h3 key={i} dangerouslySetInnerHTML={{ __html: (formattedLine as string).substring(4) }} />;
                                  }
                                  if (line.startsWith('* ')) {
                                      return <li key={i} dangerouslySetInnerHTML={{ __html: (formattedLine as string).substring(2) }} />;
                                  }
                                  // If a line starts with ** and is not caught by the inline bold, treat it as a bold heading
                                  if (line.startsWith('**')) {
                                      return <strong key={i} dangerouslySetInnerHTML={{ __html: (formattedLine as string).replace(/\*\*/g, '') }} />;
                                  }
                                  return <p key={i} dangerouslySetInnerHTML={{ __html: formattedLine as string }} />;
                             })}
                          </div>
                      )}
                  </div>
             </div>
          </div>
      )}

      <div className={styles.chartCard}>
        <h2 className={styles.chartTitle}>Performance Over Time (JAMB Quizzes){selectedSubject ? `: ${selectedSubject.subject}` : ''}</h2>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={performanceOverTimeData}
            margin={{
              top: 10, right: 30, left: 0, bottom: 0,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="date" stroke="var(--text-dark)" />
            <YAxis stroke="var(--text-dark)" domain={[0, 100]} unit="%" />
            <Tooltip
                contentStyle={{
                    backgroundColor: 'var(--background-light)', 
                    borderColor: 'var(--border-color)' 
                }}
                wrapperStyle={{ overflow: 'hidden', whiteSpace: 'normal', zIndex: 1000 }}
            />
            <defs>
              <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="score" stroke="#8B5CF6" fillOpacity={1} fill="url(#colorUv)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PerformanceDashboard;