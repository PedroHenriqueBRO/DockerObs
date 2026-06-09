import { useState, useCallback } from 'react';

export function useModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [jsonContent, setJsonContent] = useState('');

  const open = useCallback((t: string, content: string | object) => {
    setTitle(t);
    setJsonContent(typeof content === 'object' ? JSON.stringify(content, null, 2) : content);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setTitle('');
    setJsonContent('');
  }, []);

  return { isOpen, title, jsonContent, open, close };
}
