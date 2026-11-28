export interface ComposerProps {
  placeholder?: string;
  /** Suggested questions shown as chips above the input; clicking sends */
  suggestions?: string[];
  onSend?: (text: string) => void;
  disabled?: boolean;
}
/** @startingPoint section="Interview" subtitle="Chat composer with suggested questions" viewport="700x180" */
export declare function Composer(props: ComposerProps): JSX.Element;