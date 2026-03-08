import React, { useState, useEffect, useRef, useMemo } from 'react';
import styles from './SearchableDropdown.module.css';
import { Topic } from '../../types';
import Star from './Star';

interface SearchableDropdownProps {
  options: Record<string, Topic[]>;
  selectedOptions: string[];
  onSelectOption: (selected: string[]) => void;
  placeholder?: string;
  onStarTopic: (topicName: string) => void;
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  options,
  selectedOptions,
  onSelectOption,
  placeholder,
  onStarTopic,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredOptions = useMemo(() => {
    if (!searchTerm) {
      return options;
    }
    const filtered: Record<string, Topic[]> = {};
    for (const section in options) {
      const filteredTopics = options[section].filter(topic =>
        topic.name.toLowerCase().includes(searchTerm.toLowerCase())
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

  const handleTopicSelect = (topicName: string) => {
    let newSelectedOptions;
    if (selectedOptions.includes(topicName)) {
      newSelectedOptions = selectedOptions.filter(t => t !== topicName);
    } else {
      newSelectedOptions = [...selectedOptions, topicName];
    }
    onSelectOption(newSelectedOptions);
  };

  const handleRemove = (option: string) => {
    onSelectOption(selectedOptions.filter(item => item !== option));
  };

  return (
    <div className={styles.dropdownContainer} ref={dropdownRef}>
      <div className={styles.multiSelectContainer} onClick={() => setIsOpen(prev => !prev)}>
        {selectedOptions.map(option => (
          <div key={option} className={styles.tag}>
            {option}
            <button type="button" className={styles.removeButton} onClick={(e) => { e.stopPropagation(); handleRemove(option); }}>
              &times;
            </button>
          </div>
        ))}
        <input
          ref={inputRef}
          type="text"
          className={styles.dropdownInput}
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onClick={(e) => e.stopPropagation()} // Prevent closing when clicking input
          placeholder={selectedOptions.length === 0 ? placeholder : ''}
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
          {selectedOptions.length > 0 && (
            <button 
              type="button" 
              className={styles.clearAllButton}
              onClick={() => onSelectOption([])}
            >
              Clear All Selections
            </button>
          )}
          {Object.entries(filteredOptions).map(([section, topics]: [string, Topic[]]) => (
            <div key={section} className={styles.sectionContainer}>
              <h4 className={styles.sectionHeader}>{section}</h4>
              <ul className={styles.topicList}>
                {topics.map(topic => (
                  <li key={topic.name} className={styles.topicItem} onClick={() => handleTopicSelect(topic.name)}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={selectedOptions.includes(topic.name)}
                      readOnly
                    />
                    <span className={styles.topicName}>{topic.name}</span>
                    <Star
                      className="ml-auto"
                      isStarred={topic.starred}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStarTopic(topic.name);
                      }}
                    />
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

export { SearchableDropdown };
