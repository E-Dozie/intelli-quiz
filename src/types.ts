export const JAMB_CATEGORIES: { [category: string]: string[] } = {
    "Medicine & Surgery": ["Use of English", "Biology", "Chemistry", "Physics"],
    "Engineering": ["Use of English", "Mathematics", "Physics", "Chemistry"],
    "Law": ["Use of English", "Literature in English", "Government", "Christian Religious Studies"],
    "Business Administration": ["Use of English", "Mathematics", "Economics", "Government"],
    "Computer Science": ["Use of English", "Mathematics", "Physics", "Chemistry"],
};

export enum Difficulty {
  Easy = 'Easy',
  Medium = 'Medium',
  Hard = 'Hard',
}

export interface QuizSettings {
  subject: string;
  topic: string;
  numQuestions: number;
  difficulty: Difficulty;
  useTimer: boolean;
  topics?: string[];
}

// Base interface with common properties
interface BaseQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  learningSources: string[];
  topic?: string;
  instruction?: string;
  isStarred?: boolean;
}

// Specific type for standard questions
export interface StandardQuizQuestion extends BaseQuizQuestion {
  questionType: 'standard';
}

// Specific type for questions that include an image
export interface ImageQuizQuestion extends BaseQuizQuestion {
  questionType: 'image';
  imageUrl: string;
}

// Specific type for questions that are based on a reading passage
export interface PassageQuizQuestion extends BaseQuizQuestion {
  questionType: 'passage';
  passage: string;
}

// Union type for any possible quiz question format
export type QuizQuestion = StandardQuizQuestion | ImageQuizQuestion | PassageQuizQuestion;

export interface JambQuestion {
  subject: string;
  topic: string;
  questionText: string;
  options: { [key: string]: string };
  answer: string;
  explanation: string;
  passage: string | null;
  imageUrl: string | null;
  instruction?: string;
  hints?: {
    level_1?: string;
    level_2?: string;
  };
}

export interface UserAnswer {
  questionId: string;
  question: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isStarred?: boolean;
}

export interface FirebaseTimestamp {
  toDate: () => Date;
}

export interface QuizResult {
  settings: QuizSettings;
  answers: UserAnswer[];
  score: number;
  date: Date | FirebaseTimestamp;
  questions: QuizQuestion[];
  type?: 'standard' | 'jamb';
}

export interface QuizResultWithId extends QuizResult {
  id: string;
}

export interface InProgressQuiz {
  id?: string; // Optional, will be added by Firestore
  userId: string;
  quizSettings: QuizSettings;
  questions?: QuizQuestion[];
  userAnswers: UserAnswer[];
  currentQuestionIndex: number;
  savedAt: Date | FirebaseTimestamp;
  type?: 'standard' | 'jamb';
}

export interface DiveDeeperQuestion extends UserAnswer {
  topic: string;
  subject?: string;
  passage?: string | null;
  instruction?: string | null;
  options?: string[];
  imageUrl?: string | null;
  explanation?: string;
}

export interface SimilarQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface DiveDeeperContent {
  type: string;
  content: string | SimilarQuestion;
}

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  // Add other properties from Firebase User if needed
}

export interface Topic {
  name: string;
  starred: boolean;
}

export interface Subject {
  name: string;
  starred: boolean;
  topics: Record<string, Topic[]>;
}

export type Subjects = Record<string, Subject>;

export interface StudyGuide {
  id?: string;
  userId: string;
  topic: string;
  guide: string;
  createdAt: Date;
}

export interface StarredItems {
  subjects: string[];
  topics: { [key: string]: string[] };
}