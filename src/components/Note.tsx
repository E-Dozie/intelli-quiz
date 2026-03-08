import React from 'react';
import styles from './Note.module.css';

interface NoteProps {
  title: string;
  content: string;
  onTitleChange: (newTitle: string) => void;
  onContentChange: (newContent: string) => void;
}

const Note: React.FC<NoteProps> = ({ title, content, onTitleChange, onContentChange }) => {
  return (
    <div className={styles.note}>
      <input
        type="text"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className={styles.noteTitle}
        placeholder="Note Title"
      />
      <textarea
        value={content}
        onChange={(e) => onContentChange(e.target.value)}
        className={styles.noteContent}
        placeholder="Type your note here..."
      />
    </div>
  );
};

export default Note;
