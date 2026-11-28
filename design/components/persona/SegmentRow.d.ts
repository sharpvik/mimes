/** A segment trait reduced to 1–4, read from the prose in Segment.key_characteristics. */
export interface SegmentLevel {
  /** The level's word, e.g. "High", "Low to medium", "Within weeks" */
  label: string;
  value: 1 | 2 | 3 | 4;
  /** The engine's full sentence, shown on hover */
  detail?: string;
}
export interface SegmentRowProps {
  name: string;
  description?: string;
  segmentType?: "Consumer" | "Business" | "Supplier";
  /** Segment.persona_name — drives the avatar */
  personaName?: string;
  estimatedSize?: number;
  /** From key_characteristics.problem_intensity; a dash when missing */
  pain?: SegmentLevel;
  /** From key_characteristics.time_horizon; a dash when missing */
  urgency?: SegmentLevel;
  /** Priority order, shown as 01, 02… */
  rank?: number;
  onClick?: () => void;
}
export declare function SegmentRow(props: SegmentRowProps): JSX.Element;
