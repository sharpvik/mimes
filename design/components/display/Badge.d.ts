export interface BadgeProps {
  children?: React.ReactNode;
  /** Status, segment type (consumer/business/supplier) or raw persona tint */
  tone?: "neutral" | "accent" | "success" | "warning" | "danger" | "consumer" | "business" | "supplier" | "peach" | "butter" | "sage" | "sky" | "lilac" | "rose";
  icon?: string;
  dot?: boolean;
}
export declare function Badge(props: BadgeProps): JSX.Element;