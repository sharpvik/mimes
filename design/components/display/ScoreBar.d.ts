export interface ScoreBarProps {
  label?: string;
  /** Raw value; API scores are 0–1 */
  value: number;
  max?: number;
  tone?: "accent" | "success" | "warning" | "neutral";
  showValue?: boolean;
  format?: (value: number) => string;
}
export declare function ScoreBar(props: ScoreBarProps): JSX.Element;