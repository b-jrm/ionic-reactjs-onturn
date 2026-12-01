export type ToastColor =
  | 'success'
  | 'danger'
  | 'warning'
  | 'primary'
  | 'medium';

export interface ToastContextType {
  showToast: (
    message: string,
    color?: ToastColor,
    duration?: number
  ) => void;
}

export interface ToastData {
  id: number;
  message: string;
  color: ToastColor;
  duration: number;
}