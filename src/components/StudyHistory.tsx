import React from 'react';
import { StudyGuide } from '../types';
import styles from './StudyHistory.module.css';

interface StudyHistoryProps {
  history: StudyGuide[];
  onSelectGuide: (guide: StudyGuide) => void;
}

const StudyHistory: React.FC<StudyHistoryProps> = ({ history, onSelectGuide }) => {

  return (
    <div className={styles.historyContainer}>
      
      {history.length === 0 ? (
        <p className={styles.noHistory}>No study guides generated yet.</p>
      ) : (
        <>
          <ul className={styles.historyList}>
            {history.map((item) => (
              <li key={item.id} className={styles.historyItem} onClick={() => onSelectGuide(item)}>
                <p className={styles.topic}>{item.topic}</p>
                <p className={styles.date}>{item.createdAt.toLocaleDateString()}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default StudyHistory;