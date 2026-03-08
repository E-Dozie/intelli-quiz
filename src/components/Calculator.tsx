import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import styles from './Calculator.module.css';

interface CalculatorProps {
  isOpen: boolean;
  onClose: () => void;
}

const Calculator: React.FC<CalculatorProps> = ({ isOpen, onClose }) => {
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');
  const calculatorRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isOpen) {
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const calcWidth = calculatorRef.current?.offsetWidth || 0;
      const calcHeight = calculatorRef.current?.offsetHeight || 0;
      setPosition({
        x: (screenWidth - calcWidth) / 2,
        y: (screenHeight - calcHeight) / 2,
      });

      const handleClickOutside = (event: MouseEvent) => {
        if (calculatorRef.current && !calculatorRef.current.contains(event.target as Node)) {
          onClose();
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen, onClose]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (headerRef.current && headerRef.current.contains(e.target as Node)) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleButtonClick = (value: string) => {
    if (result) {
      setInput(result + value);
      setResult('');
    } else {
      setInput(input + value);
    }
  };

  const handleClear = () => {
    setInput('');
    setResult('');
  };

  const handleCalculate = () => {
    try {
      // eslint-disable-next-line no-eval
      const evalResult = eval(input);
      setResult(String(evalResult));
    } catch (error) {
      setResult('Error');
      console.log(error)
    }
  };

  const buttons = [
    '7', '8', '9', '/',
    '4', '5', '6', '*',
    '1', '2', '3', '-',
    '0', '.', '=', '+',
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={calculatorRef}
          className={styles.calculator}
          style={{ top: position.y, left: position.x }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div ref={headerRef} className={styles.header}>
            <span>Calculator</span>
            <button onClick={onClose} className={styles.closeButton}>&times;</button>
          </div>
          <div className={styles.display}>
            <div className={styles.input}>{input}</div>
            <div className={styles.result}>{result}</div>
          </div>
          <div className={styles.buttons}>
            <button onClick={handleClear} className={`${styles.button} ${styles.clear}`}>C</button>
            {buttons.map((btn) => (
              <button
                key={btn}
                onClick={() => (btn === '=' ? handleCalculate() : handleButtonClick(btn))}
                className={`${styles.button} ${/[0-9.]/.test(btn) ? styles.number : styles.operator}`}
              >
                {btn}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Calculator;
