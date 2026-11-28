export interface IconButtonProps {
  icon: string;
  /** Accessible label, also shown as native tooltip */
  label: string;
  variant?: "ghost" | "secondary" | "primary";
  size?: "sm" | "md" | "lg";
  active?: boolean;
  disabled?: boolean;
  onClick?: (e: any) => void;
  style?: React.CSSProperties;
}
export declare function IconButton(props: IconButtonProps): JSX.Element;