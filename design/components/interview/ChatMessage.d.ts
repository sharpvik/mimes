export interface ChatMessageProps {
  /** "user" = the founder (right, blue); "persona" = in-character reply (left, card) */
  role?: "user" | "persona";
  name?: string;
  src?: string;
  children?: React.ReactNode;
  time?: string;
  /** Hide avatar for consecutive messages */
  showAvatar?: boolean;
}
export declare function ChatMessage(props: ChatMessageProps): JSX.Element;