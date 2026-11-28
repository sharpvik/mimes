// Shapes of the AI engine's requests and responses, as documented in
// docs/python-ai-service-api.md and observed in docs/api-examples/.

export type SegmentType = "Consumer" | "Business" | "Supplier";

export interface ProjectAnalysis {
  summary: string;
  shortDescription: string;
  problemStatement: string;
  solution: string;
  howItWorks: string;
}

export interface Segment {
  segment_id: string;
  name: string;
  description?: string;
  estimated_size?: number;
  market_share_potential?: number;
  priority_score?: number;
  accessibility_score?: number;
  business_fit_score?: number;
  key_characteristics?: Record<string, unknown>;
  segment_gender?: string;
  persona_name: string;
  driving_motivation?: string;
  segment_type?: SegmentType;
}

export interface PreviewPersona {
  preview_name: string;
  occupation?: string;
  location?: string;
  segment_type?: SegmentType;
  segment_id?: string;
  segment_name?: string;
  driving_motivation?: string;
  estimated_size?: number;
  preview_description?: string;
  preview_metadata?: Record<string, unknown>;
}

export interface Persona {
  name: string;
  confidence_score?: number;
  metadata?: {
    segment_name?: string;
    segment_classification?: string;
    [key: string]: unknown;
  };
  demographics?: {
    age?: number | string;
    location?: string;
    education?: string;
    family_status?: string;
    occupation?: string;
    gender?: string;
    languages?: string;
    income?: string;
    income_source?: string;
  };
  psychographics?: {
    goals?: string[];
    values?: string[] | string;
    motivations?: string[];
    frustrations?: string[];
    personality_traits?: string[] | string;
    lifestyle_preferences?: string[] | string;
  };
  market_insights?: {
    segment_size?: number | string;
    market_share?: number | string;
    growth_potential?: string;
    competitive_threats?: string[] | string;
    marketing_channels?: string[];
    avg_customer_value?: number | string;
    spending_behavior?: string;
  };
  ai_generated_content?: {
    bio?: string;
    solution_narrative?: string;
    pain_point_analysis?: string;
    channel_recommendations?: string;
    competitive_positioning?: string;
  };
}

export interface SegmentAnalysis {
  workflow_type?: string;
  subscription_tier?: string;
  analysis_summary?: {
    total_segments_identified?: number;
    preview_personas_generated?: number;
    full_personas_generated?: number;
    processing_time?: number;
    confidence_score?: number;
  };
  segmentation_data: { all_segments: Segment[] };
  preview_personas: PreviewPersona[];
  full_personas: Persona[];
  workflow_metadata?: Record<string, unknown>;
}

export interface SegmentRequest {
  business_idea: string;
  project_name?: string;
  region?: string;
  subscription_tier?: string;
  max_full_personas?: number;
  existing_segments_count?: number;
  segment_overrides?: Segment[];
  stored_segment_names?: string[];
  completed_segment_names?: string[];
  pending_segment_names?: string[];
  existing_personas?: { name: string; segment_type?: string }[];
}

export interface ChatPersona {
  persona_name: string;
  occupation?: string;
  age?: number | string;
  location?: string;
  income?: string;
  gender?: string;
  education?: string;
  languages?: string;
  family_status?: string;
  spending_behavior?: string;
  solution_narrative?: string;
  key_pain_points?: string[];
  psychographics?: {
    goals?: string[];
    values?: string[] | string;
    motivations?: string[];
    frustrations?: string[];
  };
}

export interface ChatProject {
  name: string;
  businessIdea: string;
  region?: string;
  problem?: string;
  solution?: string;
  howItWorks?: string;
  developmentStage?: string;
  competitors?: string[];
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  persona: ChatPersona;
  project?: ChatProject;
  otherPersonas?: { persona_name: string; occupation?: string }[];
  history?: ChatTurn[];
  message?: string;
  isStart?: boolean;
}
