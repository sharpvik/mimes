export interface PersonaAvatarProps {
  /** Persona name; drives initials and a stable tint when no photo */
  name: string;
  /** Portrait photo URL */
  src?: string;
  size?: number;
  tint?: "peach" | "sky" | "sage" | "lilac" | "butter" | "rose";
  status?: "online" | "typing" | "away";
  /** Blue selection ring */
  ring?: boolean;
}
export declare function PersonaAvatar(props: PersonaAvatarProps): JSX.Element;