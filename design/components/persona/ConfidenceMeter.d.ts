export interface ConfidenceMeterProps {
  /** 0–1, from Persona.confidence_score */
  value: number;
  label?: string;
  /** Bars only, no text */
  compact?: boolean;
}
export declare function ConfidenceMeter(props: ConfidenceMeterProps): JSX.Element;