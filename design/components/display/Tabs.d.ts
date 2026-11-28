export interface TabsProps {
  items: (string | { value: string; label: string; count?: number })[];
  value: string;
  onChange?: (value: string) => void;
  /** pill = segmented control; line = underlined section tabs */
  variant?: "pill" | "line";
}
export declare function Tabs(props: TabsProps): JSX.Element;