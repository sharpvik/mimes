export interface CardProps {
  children?: React.ReactNode;
  padding?: number | string;
  /** Lifts 2px and deepens shadow on hover */
  interactive?: boolean;
  selected?: boolean;
  tone?: "default" | "sunken" | "accent";
  onClick?: () => void;
  style?: React.CSSProperties;
}
export declare function Card(props: CardProps): JSX.Element;