import React, { Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Loader from './components/common/Loader';
import { AuthProvider } from './components/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import { Dashboard, QuizSetup, QuizInProgress, QuizResultComponent, JambSetupPage, AuthForm, PerformanceDashboard, StarredQuestionsPage, StudyGuide } from './App.lazy';
import ErrorBoundary from './components/ErrorBoundary';
import Root from './components/Root';
import Layout from './components/Layout';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Root />,
    children: [
      {
        element: <Layout />,
        children: [
          {
            index: true,
            element: <Dashboard />,
          },
          {
            path: 'performance',
            element: <PerformanceDashboard />,
          },
          {
            path: 'starred-questions',
            element: <StarredQuestionsPage />,
          },
          {
            path: 'quiz/setup',
            element: <QuizSetup />,
          },
          {
            path: 'quiz/in-progress/:quizId',
            element: <QuizInProgress />,
          },
          {
            path: 'quiz/result',
            element: <QuizResultComponent />,
          },
          {
            path: 'jamb-setup',
            element: <JambSetupPage />,
          },
          {
            path: 'study-guide',
            element: <StudyGuide />,
          },
        ]
      },
    ],
  },
  {
    path: '/auth',
    element: <Suspense fallback={<Loader message="Loading..." />}><AuthForm /></Suspense>,
  },
  {
    path: '*' , element: <div>404 Not Found</div>
  }
]);



const App: React.FC = () => (
  <ErrorBoundary>
    <AuthProvider>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </AuthProvider>
  </ErrorBoundary>
);

export default App;
