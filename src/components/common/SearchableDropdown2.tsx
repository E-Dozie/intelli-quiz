
import React, { useState, useEffect, useRef, useMemo } from 'react';
import styles from './SearchableDropdown2.module.css';

interface SearchableDropdown2Props {
  options: Record<string, string[]>;
  selectedValue: string;
  onSelect: (selected: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const SearchableDropdown2: React.FC<SearchableDropdown2Props> = ({
  options,
  selectedValue,
  onSelect,
  placeholder,
  disabled,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredOptions = useMemo(() => {
    if (!searchTerm) {
      return options;
    }
    const filtered: Record<string, string[]> = {};
    for (const section in options) {
      const filteredTopics = options[section].filter(topic =>
        topic.toLowerCase().includes(searchTerm.toLowerCase())
      );
      if (filteredTopics.length > 0) {
        filtered[section] = filteredTopics;
      }
    }
    return filtered;
  }, [options, searchTerm]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelect = (option: string) => {
    onSelect(option);
    setSearchTerm('');
    setIsOpen(false);
  };

  return (
    <div className={styles.dropdownContainer} ref={dropdownRef}>
      <div className={styles.inputContainer}>
        <input
          type="text"
          className={styles.dropdownInput}
          value={searchTerm || selectedValue}
          onChange={e => setSearchTerm(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
        />
        {isOpen && (
          <button
              type="button"
              className={styles.mainCloseButton}
              onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
              }}
          >
              &times;
          </button>
        )}
      </div>
      {isOpen && (
        <div className={styles.dropdownList}>
          {Object.entries(filteredOptions).map(([section, topics]: [string, string[]]) => (
            <div key={section} className={styles.sectionContainer}>
              <h4 className={styles.sectionHeader}>{section}</h4>
              <ul className={styles.topicList}>
                {topics.map(topic => (
                  <li key={topic} className={styles.topicItem} onClick={() => handleSelect(topic)}>
                    <span className={styles.topicName}>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchableDropdown2;
