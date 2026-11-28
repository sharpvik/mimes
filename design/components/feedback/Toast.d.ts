export interface ToastProps {
  title?: string;
  message?: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "loading";
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
}
export declare function Toast(props: ToastProps): JSX.Element;