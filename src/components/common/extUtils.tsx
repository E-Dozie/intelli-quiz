import React from 'react';
import Latex from './Latex';

// The canonical rendering function for formatted text (bold, italics, LaTeX)
export const renderFormattedText = (text: string) => {
  if (!text) return null;

  // Split by bold, italic, or math delimiters
  const parts = text.split(/(\**|\*|\$)/g);
  let isBold = false;
  let isItalic = false;
  let isMath = false;

  return parts.map((part, index) => {
    if (part === '**') {
      isBold = !isBold;
      return null;
    }
    if (part === '*') {
      isItalic = !isItalic;
      return null;
    }
    if (part === '$') {
      isMath = !isMath;
      return null;
    }

    if (part) {
      // Handle escaped newlines and common superscript replacements
      const content = part.replace(/\\/g, '\n').replace(/² /g, '^2').replace(/³ /g, '^3');
      
      if (isMath) {
        return <Latex key={index}>{content}</Latex>;
      }
      if (isBold) {
        return <strong key={index}>{content}</strong>;
      }
      if (isItalic) {
        return <em key={index}>{content}</em>;
      }
      return <React.Fragment key={index}>{content}</React.Fragment>;
    }
    return null;
  });
};
