import { useContext } from 'react';
import { ClassroomContext, type ClassroomContextValue } from '../contexts/ClassroomContext';

export function useClassroom(): ClassroomContextValue {
  const ctx = useContext(ClassroomContext);
  if (!ctx) {
    throw new Error('useClassroom must be used inside ClassroomProvider');
  }
  return ctx;
}
