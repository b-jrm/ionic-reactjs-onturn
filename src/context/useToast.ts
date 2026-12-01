import { useContext } from 'react';

import { ToastContext } from './ToastContext';
import type { ToastContextType } from './toast.types';

export const useToast = (): ToastContextType => {

  const context = useContext(ToastContext);

  if (!context) {
    throw new Error(
      'useToast debe utilizarse dentro de ToastProvider'
    );
  }

  return context;
};