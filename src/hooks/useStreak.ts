import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../components/AuthContext';

export const useStreak = () => {
  const { currentUser } = useAuth();
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    const fetchStreak = async () => {
      const userDocRef = doc(db, 'users', currentUser.uid);
      try {
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const lastQuizDate = (userData.lastQuizDate as Timestamp)?.toDate();
          let currentStreak = userData.streakCount || 0;

          if (lastQuizDate) {
            const today = new Date();
            const lastQuizDay = new Date(lastQuizDate.getFullYear(), lastQuizDate.getMonth(), lastQuizDate.getDate());
            const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
            
            const diffTime = todayDay.getTime() - lastQuizDay.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays > 1) {
              currentStreak = 0;
              // Also update in Firestore
              await setDoc(userDocRef, { streakCount: 0 }, { merge: true });
            }
          }
          setStreak(currentStreak);
        } else {
          // User document might not exist yet
          setStreak(0);
        }
      } catch (error) {
        console.error("Error fetching streak data:", error);
        setStreak(0);
      } finally {
        setLoading(false);
      }
    };

    fetchStreak();
  }, [currentUser]);

  return { streak, loading };
};

export const updateStreak = async (userId: string) => {
  const userDocRef = doc(db, 'users', userId);
  try {
    const userDoc = await getDoc(userDocRef);
    let streakCount = 0;
    const today = new Date();

    if (userDoc.exists()) {
      const userData = userDoc.data();
      const lastQuizDate = (userData.lastQuizDate as Timestamp)?.toDate();
      streakCount = userData.streakCount || 0;

      if (lastQuizDate) {
        const lastQuizDay = new Date(lastQuizDate.getFullYear(), lastQuizDate.getMonth(), lastQuizDate.getDate());
        const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        
        const diffTime = todayDay.getTime() - lastQuizDay.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          streakCount += 1; // Increment streak
        } else if (diffDays > 1) {
          streakCount = 1; // Reset streak
        }
        // If diffDays is 0, do nothing, they already completed a quiz today
      } else {
        streakCount = 1; // First quiz
      }
    } else {
      streakCount = 1; // New user
    }

    await setDoc(userDocRef, {
      streakCount,
      lastQuizDate: Timestamp.fromDate(today),
    }, { merge: true });

    return streakCount;

  } catch (error) {
    console.error("Error updating streak:", error);
    return 0;
  }
};