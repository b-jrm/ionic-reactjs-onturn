import { IonToast } from '@ionic/react';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { ToastContext } from './ToastContext';
import type { ToastColor, ToastData } from './toast.types';

interface Props {
  children: ReactNode;
}

export const ToastProvider: React.FC<Props> = ({ children }) => {

  const [toast, setToast] = useState<ToastData | null>(null);

  const showToast = (
    message: string,
    color: ToastColor = 'success',
    duration: number = 2500
  ): void => {

    setToast({
      id: Date.now(),
      message,
      color,
      duration
    });
  };

  return (
    <ToastContext.Provider value={{ showToast }}>

      {children}

      <IonToast
        key={toast?.id}
        isOpen={toast !== null}
        message={toast?.message}
        color={toast?.color}
        duration={toast?.duration}
        position="bottom" 
        cssClass={`on-toast on-toast-${toast?.color}`}        
        onDidDismiss={() => setToast(null)}
      />

    </ToastContext.Provider>
  );
};