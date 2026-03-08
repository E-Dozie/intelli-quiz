import React, { useRef, useLayoutEffect } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface LatexProps {
  children: string;
  displayMode?: boolean;
  className?: string;
}

const Latex: React.FC<LatexProps> = ({ children, displayMode = false, className = '' }) => {
  const containerRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (containerRef.current) {
      katex.render(children, containerRef.current, {
        throwOnError: false,
        displayMode,
      });
    }
  }, [children, displayMode]);

  return <span ref={containerRef} className={className} />;
};

export default Latex;
