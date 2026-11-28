export interface ButtonProps {
  /** primary = one per view; secondary = outlined; soft = blue tint; ghost = toolbar; danger = destructive */
  variant?: "primary" | "secondary" | "soft" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  /** Lucide icon name shown before the label */
  icon?: string;
  iconRight?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  type?: "button" | "submit";
  onClick?: (e: any) => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
/** @startingPoint section="Actions" subtitle="Pill buttons in five variants" viewport="700x260" */
export declare function Button(props: ButtonProps): JSX.Element;