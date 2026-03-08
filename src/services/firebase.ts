// Forcing a reload
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs, addDoc, orderBy, doc, setDoc, deleteDoc } from "firebase/firestore";
import { getAnalytics, Analytics } from "firebase/analytics";
import { JambQuestion, QuizQuestion, StudyGuide, QuizResult, QuizResultWithId } from "../types";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let analytics: Analytics;
if (firebaseConfig.measurementId) {
  analytics = getAnalytics(app);
}

const googleProvider = new GoogleAuthProvider();

export const fetchJambQuestions = async (
  subject: string,
  numQuestions: number,
  topics?: string[]
): Promise<QuizQuestion[]> => {
  const subjectLower = subject.toLowerCase();
  const questionsCollection = collection(db, "subjects", subjectLower, "questions");

  let q;

  if (topics && topics.length > 0) {
    q = query(questionsCollection, where("topic", "in", topics));
  } else {
    q = query(questionsCollection);
  }

  const querySnapshot = await getDocs(q);

  const allQuestions: (JambQuestion & { id: string })[] = [];
  querySnapshot.forEach((doc) => {
    allQuestions.push({ ...(doc.data() as JambQuestion), id: doc.id });
  });


  // Shuffle the array to get random questions
  const shuffled = allQuestions.sort(() => 0.5 - Math.random());

  // Get the requested number of questions
  const selectedQuestions = shuffled.slice(0, numQuestions);

  // Map to the QuizQuestion format
  const formattedQuestions: QuizQuestion[] = selectedQuestions.map(
    (jambQuestion) => {
      // The options are an object { A: '...', B: '...' }, convert to an array
      // Sorting by key to ensure consistent order (A, B, C, D)
      const options = Object.keys(jambQuestion.options)
        .sort() //comment out to try to randomize
        .map((key) => jambQuestion.options[key].trim());

      // The correct answer in the DB is the key (e.g., 'B'). We need the text.
      const correctAnswerText = jambQuestion.options[jambQuestion.answer]?.trim() || '';

      let questionType: 'standard' | 'image' | 'passage' = 'standard';
      if (jambQuestion.imageUrl) {
        questionType = 'image';
      } else if (jambQuestion.passage) {
        questionType = 'passage';
      }

      const questionData: QuizQuestion = {
        id: jambQuestion.id,
        questionType: questionType,
        question: jambQuestion.questionText || '',
        options: options,
        correctAnswer: correctAnswerText,
        explanation: jambQuestion.explanation || 'No explanation provided.', 
        learningSources: [], // Not available in JAMB questions
        topic: jambQuestion.topic,
        instruction: jambQuestion.instruction || null,
        imageUrl: jambQuestion.imageUrl || null,
        passage: jambQuestion.passage || null,
      };

      return questionData;
    }
  );

  return formattedQuestions;
};


export const fetchAvailableSubjects = async (): Promise<string[]> => {
  try {
    const subjectsCollection = collection(db, "subjects");
    const querySnapshot = await getDocs(subjectsCollection);
    const subjects: string[] = [];
    querySnapshot.forEach((doc) => {
      subjects.push(doc.id.charAt(0).toUpperCase() + doc.id.slice(1));
    });
    return subjects.sort();
  } catch (error) {
    console.error("Error fetching available subjects:", error);
    return []; // Return an empty array on error
  }
};

export const fetchTopicsForSubject = async (subject: string): Promise<string[]> => {
  try {
    const subjectLower = subject.toLowerCase();
    const questionsCollection = collection(db, "subjects", subjectLower, "questions");
    const querySnapshot = await getDocs(questionsCollection);

    const topics = new Set<string>();
    querySnapshot.forEach((doc) => {
      const topic = doc.data().topic as string;
      if (topic) {
        topics.add(topic);
      }
    });

    return Array.from(topics).sort();
  } catch (error) {
    console.error(`Error fetching topics for subject ${subject}:`, error);
    return []; // Return an empty array on error
  }
};

export const fetchQuestionCountForTopic = async (subject: string, topics: string[]): Promise<number> => {
  const subjectLower = subject.toLowerCase();
  const questionsCollection = collection(db, "subjects", subjectLower, "questions");

  let q;

  if (topics && topics.length > 0) {
    q = query(questionsCollection, where("topic", "in", topics));
  } else {
    q = query(questionsCollection);
  }

  const querySnapshot = await getDocs(q);

  return querySnapshot.size;
}




export const saveQuizSession = async (userId: string, result: QuizResult) => {
  const sessionData = {
    ...result, // Spread the entire result object
    userId,
    timestamp: new Date(),
  };

  try {
    // Remove non-serializable fields if they exist
    delete (sessionData as Partial<QuizResult>).date; 

    await addDoc(collection(db, "quizSessions"), sessionData);
  } catch (error) {
    console.error("Error saving quiz session:", error);
  }
};


export const getQuizSessions = async (userId: string): Promise<QuizResultWithId[]> => {
  const q = query(
    collection(db, "quizSessions"),
    where("userId", "==", userId),
    orderBy("timestamp", "desc")
  );

  const querySnapshot = await getDocs(q);
  const sessions: QuizResultWithId[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    // Convert Firestore Timestamp to JS Date
    const sessionDate = data.timestamp && typeof data.timestamp.toDate === 'function' 
      ? data.timestamp.toDate() 
      : new Date();

    sessions.push({ 
      id: doc.id, 
      ...data,
      date: sessionDate,
    } as QuizResultWithId);
  });

  return sessions;
};

export const toggleStarredQuestion = async (userId: string, question: QuizQuestion, isStarred: boolean) => {
  const starredQuestionRef = doc(db, "users", userId, "starredQuestions", question.id);
  try {
    if (isStarred) {
      await setDoc(starredQuestionRef, question);
      // console.log("Question starred:", question.id);
    } else {
      await deleteDoc(starredQuestionRef);
      // console.log("Question unstarred:", question.id);
    }
  } catch (e) {
    console.error("Error toggling starred question:", e);
    throw e; // Re-throw to handle in UI
  }
};

export const getStarredQuestions = async (userId: string): Promise<QuizQuestion[]> => {
  const q = query(
    collection(db, "users", userId, "starredQuestions"),
    orderBy("id", "asc") // Or any other relevant field for ordering
  );

  const querySnapshot = await getDocs(q);
  const starredQuestions: QuizQuestion[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    // console.log("Raw starred question data:", data);
    starredQuestions.push({ id: doc.id, ...(data as QuizQuestion) });
  });

  return starredQuestions;
};

export const getStarredItems = async (userId: string): Promise<{ subjects: string[], topics: { [key: string]: string[] } }> => {
  const userDocRef = doc(db, "users", userId);
  const starredSubjectsRef = collection(userDocRef, "starredSubjects");
  const starredTopicsRef = collection(userDocRef, "starredTopics");

  try {
    const [subjectsSnapshot, topicsSnapshot] = await Promise.all([
      getDocs(starredSubjectsRef),
      getDocs(starredTopicsRef)
    ]);

    const subjects = subjectsSnapshot.docs.map(doc => doc.id);
    const topics: { [key: string]: string[] } = {};
    topicsSnapshot.forEach(doc => {
      const { subject, topicName } = doc.data();
      if (!topics[subject]) {
        topics[subject] = [];
      }
      topics[subject].push(topicName);
    });

    return { subjects, topics };
  } catch (error) {
    console.error("Error fetching starred items:", error);
    return { subjects: [], topics: {} };
  }
};


export const toggleStarredSubject = async (userId: string, subjectName: string, isStarred: boolean) => {
  const subjectDocRef = doc(db, "users", userId, "starredSubjects", subjectName);
  try {
    if (isStarred) {
      // Check current starred subjects count
      const starredSubjectsCollectionRef = collection(db, "users", userId, "starredSubjects");
      const starredSubjectsSnapshot = await getDocs(starredSubjectsCollectionRef);
      if (starredSubjectsSnapshot.size >= 4) {
        throw new Error("You can only star up to 4 subjects.");
      }
      await setDoc(subjectDocRef, { name: subjectName, starredAt: new Date() });
    } else {
      await deleteDoc(subjectDocRef);
    }
  } catch (e) {
    console.error("Error toggling starred subject:", e);
    throw e;
  }
};

export const toggleStarredTopic = async (userId: string, subjectName: string, topicName: string, isStarred: boolean) => {
  // We use a composite ID to ensure uniqueness and easy retrieval
  const topicDocId = `${subjectName}_${topicName}`;
  const topicDocRef = doc(db, "users", userId, "starredTopics", topicDocId);

  try {
    if (isStarred) {
      await setDoc(topicDocRef, { 
        subject: subjectName,
        topicName: topicName,
        starredAt: new Date() 
      });
    } else {
      await deleteDoc(topicDocRef);
    }
  } catch (e) {
    console.error("Error toggling starred topic:", e);
    throw e;
  }
};

export const saveStudyGuide = async (userId: string, topic: string, guide: string): Promise<string> => {
  const studyGuideData = {
    topic,
    guide,
    createdAt: new Date(),
  };

  try {
    const docRef = await addDoc(collection(db, `users/${userId}/studyGuides`), studyGuideData);
    return docRef.id;
  } catch (e) {
    console.error("Error saving study guide:", e);
    throw new Error("Failed to save study guide.");
  }
};

export const getStudyGuides = async (userId: string): Promise<StudyGuide[]> => {
  const q = query(
    collection(db, `users/${userId}/studyGuides`),
    orderBy("createdAt", "desc")
  );

  const querySnapshot = await getDocs(q);
  const guides: StudyGuide[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    const guide: StudyGuide = {
      id: doc.id,
      userId: userId,
      topic: data.topic,
      guide: data.guide,
      createdAt: data.createdAt.toDate(),
    };
    guides.push(guide);
  });

  return guides;
};


export { auth, db, analytics, googleProvider };