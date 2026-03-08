import React from 'react';
import Latex from './Latex';

export const renderFormattedText = (text: string | null | undefined, latexClassName?: string) => {
    if (!text) return null;

    const parts = text.split(/(\*\*|\*|\$)/g);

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
            if (isMath) {
                const content = part.replace(/²/g, '^2').replace(/³/g, '^3');
                return <Latex key={index} className={latexClassName}>{content}</Latex>;
            }

            const content = part.replace(/\\/g, '\n');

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