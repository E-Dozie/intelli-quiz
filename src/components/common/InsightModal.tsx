import React from 'react';
import { motion } from 'motion/react';
import styles from './InsightModal.module.css';
import { QuizQuestion } from '../../types';
import Spinner from '../Spinner';
import { renderFormattedText } from './textUtils';

interface InsightModalProps {
  question: QuizQuestion | null;
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  content: string | null;
  error: string | null;
  onRefresh: () => void;
}

const InsightModal: React.FC<InsightModalProps> = ({ isOpen, onClose, isLoading, content, error, onRefresh }) => {
  const handleClose = () => {
    onClose();
  };

  return (
    <motion.div>
      {isOpen && (
        <div className={styles.modalOverlay} onClick={handleClose}>
          <motion.div 
            className={styles.modalContent}
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                <span className="material-symbols-outlined">lightbulb</span>
                Insight
              </h2>
              <div>
                {error && (
                  <button onClick={onRefresh} className={styles.closeButton} title="Refresh">
                    <span className="material-symbols-outlined">refresh</span>
                  </button>
                )}
                <button onClick={handleClose} className={styles.closeButton} title="Close"><span className="material-symbols-outlined">close</span></button>
              </div>
            </div>
            <div className={styles.modalBody}>
              {isLoading ? (
                <div className={styles.loaderContainer}><Spinner /></div>
              ) : error ? (
                <div className={styles.errorContainer}>
                  <span className="material-symbols-outlined">error</span>
                  <p>{error}</p>
                  <button onClick={onRefresh} className={styles.retryButton}>Retry</button>
                </div>
              ) : (<div className={styles.contentText}>{renderFormattedText(content || '')}</div>)}
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default InsightModal;