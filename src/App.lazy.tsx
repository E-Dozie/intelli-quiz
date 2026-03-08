import { lazy } from 'react';

export const Dashboard = lazy(() => import('./components/Dashboard.tsx'));
export const QuizSetup = lazy(() => import('./components/QuizSetup.tsx'));
export const QuizInProgress = lazy(() => import('./components/QuizInProgress.tsx'));
export const QuizResultComponent = lazy(() => import('./components/QuizResult.tsx'));
export const JambSetupPage = lazy(() => import('./components/JambSetupPage.tsx'));
export const AuthForm = lazy(() => import('./components/AuthForm.tsx'));
export const PerformanceDashboard = lazy(() => import('./components/PerformanceDashboard.tsx'));
export const StarredQuestionsPage = lazy(() => import('./components/StarredQuestionsPage.tsx'));
export const StudyGuide = lazy(() => import('./components/StudyGuide'));

