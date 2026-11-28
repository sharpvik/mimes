export interface SegmentRowProps {
  name: string;
  description?: string;
  segmentType?: "Consumer" | "Business" | "Supplier";
  /** Segment.persona_name — drives the avatar */
  personaName?: string;
  estimatedSize?: number;
  /** 0–1 */
  businessFit?: number;
  /** 0–1 */
  accessibility?: number;
  /** Priority order, shown as 01, 02… */
  rank?: number;
  onClick?: () => void;
}
export declare function SegmentRow(props: SegmentRowProps): JSX.Element;