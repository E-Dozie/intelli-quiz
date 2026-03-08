
import React from 'react';
import styles from './Loader.module.css';
import { AnimatePresence } from 'motion/react';
import Spinner from '../Spinner';
import Card from './Card';


interface LoaderProps {
  message?: string;
  isLoading?: boolean;
}

const Loader: React.FC<LoaderProps> = ({ message = 'Loading...', isLoading = true }) => {
  return (
    <AnimatePresence>
      {isLoading && (
        <div className={styles.loaderOverlay}>
          <Card className="flex flex-col items-center justify-center p-12 bg-transparent shadow-none">
            <Spinner />
            <p className="mt-6 text-xl text-[var(--text-light)] font-semibold">{message}</p>
          </Card>
        </div>
      )}
    </AnimatePresence>
  );
};

export default Loader;
