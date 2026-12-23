import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { AppState, TopicId } from '../types';
import { roadmap } from '../data/roadmap';

interface AppContextType extends AppState {
  setCurrentTopic: (id: TopicId) => void;
  markCompleted: (id: TopicId) => void;
  toggleTeacherMode: () => void;
  toggleRevealAnswers: () => void;
  setRevealAnswers: (value: boolean) => void;
  togglePointerMode: () => void;
  toggleDrawMode: () => void;
  nextTopic: () => void;
  prevTopic: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTopicId, setCurrentTopicId] = useState<TopicId>('page-1');
  const [completedTopics, setCompletedTopics] = useState<TopicId[]>([]);
  const [isTeacherMode, setIsTeacherMode] = useState(true);
  const [revealAnswers, setRevealAnswers] = useState(false);
  const [isPointerMode, setIsPointerMode] = useState(false);
  const [isDrawMode, setIsDrawMode] = useState(false);

  const setCurrentTopic = useCallback((id: TopicId) => {
    setCurrentTopicId(id);
    setRevealAnswers(false);
  }, []);

  const markCompleted = useCallback((id: TopicId) => {
    setCompletedTopics((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const nextTopic = useCallback(() => {
    const currentIndex = roadmap.findIndex((t) => t.id === currentTopicId);
    if (currentIndex < roadmap.length - 1) {
      markCompleted(currentTopicId);
      setCurrentTopicId(roadmap[currentIndex + 1].id);
      setRevealAnswers(false);
    }
  }, [currentTopicId, markCompleted]);

  const prevTopic = useCallback(() => {
    const currentIndex = roadmap.findIndex((t) => t.id === currentTopicId);
    if (currentIndex > 0) {
      setCurrentTopicId(roadmap[currentIndex - 1].id);
      setRevealAnswers(false);
    }
  }, [currentTopicId]);

  const toggleTeacherMode = useCallback(() => setIsTeacherMode((v) => !v), []);
  const toggleRevealAnswers = useCallback(() => setRevealAnswers((v) => !v), []);
  const togglePointerMode = useCallback(() => setIsPointerMode((v) => !v), []);
  const toggleDrawMode = useCallback(() => setIsDrawMode((v) => !v), []);

  return (
    <AppContext.Provider
      value={{
        currentTopicId,
        completedTopics,
        isTeacherMode,
        revealAnswers,
        isPointerMode,
        isDrawMode,
        setCurrentTopic,
        markCompleted,
        toggleTeacherMode,
        toggleRevealAnswers,
        setRevealAnswers,
        togglePointerMode,
        toggleDrawMode,
        nextTopic,
        prevTopic,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
