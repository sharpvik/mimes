export interface InputProps {
  label?: string;
  hint?: string;
  error?: string;
  /** Leading Lucide icon */
  icon?: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  onChange?: (value: string, e: any) => void;
  style?: React.CSSProperties;
}
export declare function Input(props: InputProps): JSX.Element;