export interface ChipProps {
  children?: React.ReactNode;
  icon?: string;
  selected?: boolean;
  onClick?: () => void;
  /** Shows an × that calls this */
  onRemove?: () => void;
  size?: "sm" | "md";
}
export declare function Chip(props: ChipProps): JSX.Element;