export interface TextareaProps {
  label?: string;
  hint?: string;
  error?: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
  /** Shows a live character count in the hint line */
  maxLength?: number;
  onChange?: (value: string, e: any) => void;
  style?: React.CSSProperties;
}
export declare function Textarea(props: TextareaProps): JSX.Element;