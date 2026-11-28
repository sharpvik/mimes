export interface PersonaCardProps {
  name: string;
  src?: string;
  age?: number;
  occupation?: string;
  location?: string;
  segmentType?: "Consumer" | "Business" | "Supplier";
  /** One-line first-person quote, e.g. a top frustration */
  quote?: string;
  /** 0–1 confidence_score */
  confidence?: number;
  selected?: boolean;
  onOpen?: () => void;
  onInterview?: () => void;
}
/** @startingPoint section="Personas" subtitle="Warm character card with portrait, quote, and interview action" viewport="700x380" */
export declare function PersonaCard(props: PersonaCardProps): JSX.Element;