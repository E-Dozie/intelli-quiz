import React, { useState, useEffect } from 'react';
import { motion, easeOut, easeIn } from 'motion/react';
import Note from './Note';
import styles from './NoteManager.module.css';
import { getNotes, addNote, updateNote, deleteNote, Note as NoteData } from '../services/noteService';

interface NoteManagerProps {
  onClose: () => void;
}

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.3 } }
};

const modalVariants = {
  hidden: { scale: 0.95, opacity: 0 },
  visible: { scale: 1, opacity: 1, transition: { duration: 0.3, ease: easeOut } },
  exit: { scale: 0.95, opacity: 0, transition: { duration: 0.3, ease: easeIn } }
};

const NoteManager: React.FC<NoteManagerProps> = ({ onClose }) => {
  const [notes, setNotes] = useState<NoteData[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isSideNavOpen, setIsSideNavOpen] = useState(false);

  useEffect(() => {
    const fetchNotes = async () => {
      const userNotes = await getNotes();
      setNotes(userNotes);
      if (userNotes.length > 0) {
        setActiveNoteId(userNotes[0].id!);
      }
    };
    fetchNotes();
  }, []);

  const activeNote = notes.find(note => note.id === activeNoteId);

  const handleAddNote = async () => {
    const newNote = await addNote({ title: 'New Note', content: '' });
    setNotes([...notes, newNote]);
    setActiveNoteId(newNote.id!);
  };

  const handleNoteChange = async (id: string, change: { title?: string; content?: string }) => {
    const noteToUpdate = notes.find(note => note.id === id);
    if (!noteToUpdate) return;

    const updatedNote = { ...noteToUpdate, ...change };
    setNotes(notes.map(note => (note.id === id ? updatedNote : note)));

    await updateNote(id, change);
  };

  const handleDeleteNote = async (id: string) => {
    await deleteNote(id);
    setNotes(notes.filter(note => note.id !== id));
    if (activeNoteId === id) {
      setActiveNoteId(notes.length > 1 ? notes[0].id! : null);
    }
  };

  return (
    <motion.div
      className={styles.noteManagerOverlay}
      variants={overlayVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      onClick={onClose}
    >
      <motion.div
        className={styles.noteManager}
        variants={modalVariants}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <button className={styles.menuButton} onClick={() => setIsSideNavOpen(!isSideNavOpen)}>
            <span className="material-symbols-outlined">menu</span>
          </button>
          <h2>Notes</h2>
          <button onClick={onClose} className={styles.closeButton}>&times;</button>
        </div>
        <div className={styles.main}>
          <div className={`${styles.noteList} ${isSideNavOpen ? styles.sideNavOpen : ''}`}>
            {notes.map(note => (
              <div
                key={note.id}
                className={`${styles.noteListItem} ${note.id === activeNoteId ? styles.active : ''}`}
                onClick={() => setActiveNoteId(note.id!)}
              >
                <span>{note.title || note.content.split('\n')[0] || 'New Note'}</span>
                <button onClick={(e) => { e.stopPropagation(); handleDeleteNote(note.id!); }} className={styles.deleteButton}>&times;</button>
              </div>
            ))}
            <button onClick={handleAddNote} className={styles.addNoteButton}>+ New Note</button>
          </div>
          <div className={styles.noteEditor} onClick={() => { if (isSideNavOpen) setIsSideNavOpen(false); }}>
            {activeNote && (
              <Note
                title={activeNote.title}
                content={activeNote.content}
                onTitleChange={(newTitle) => handleNoteChange(activeNote.id!, { title: newTitle })}
                onContentChange={(newContent) => handleNoteChange(activeNote.id!, { content: newContent })}
              />
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default NoteManager;
