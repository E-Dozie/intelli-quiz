import React, { useState, useEffect, useRef } from 'react';
import styles from './Dropdown.module.css';

interface DropdownProps {
  options: Record<string, string[]> | string[];
  selectedValue: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const Dropdown: React.FC<DropdownProps> = ({ options, selectedValue, onSelect, placeholder, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (option: string) => {
    onSelect(option);
    setIsOpen(false);
  };

  const renderOptions = () => {
    if (Array.isArray(options)) {
      return options.map((option) => (
        <li key={option} className={styles.dropdownItem} onClick={() => handleSelect(option)}>
          {option}
        </li>
      ));
    } else {
      return Object.entries(options).map(([section, topics]: [string, string[]]) => (
        <React.Fragment key={section}>
          <li className={styles.sectionHeader}>{section}</li>
          {topics.map((topic) => (
            <li key={topic} className={styles.dropdownItem} onClick={() => handleSelect(topic)}>
              {topic}
            </li>
          ))}
        </React.Fragment>
      ));
    }
  };

  return (
    <div className={`${styles.dropdownContainer} ${disabled ? styles.disabled : ''}`} ref={dropdownRef}>
      <div className={styles.dropdownHeader} onClick={() => !disabled && setIsOpen(!isOpen)}>
        <span>{selectedValue || placeholder}</span>
        <span className={`${styles.arrow} ${isOpen ? styles.open : ''}`}></span>
      </div>
      {isOpen && (
        <ul className={styles.dropdownList}>
          {renderOptions()}
        </ul>
      )}
    </div>
  );
};

export default Dropdown;
