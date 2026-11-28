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

/** POST /api/problem-severity/enhance (reference section 2.5). */
export interface ProblemSeverity {
  urgency_score: number;
  intensity_score: number;
  frequency_score: number;
  urgency_justification: string;
  intensity_justification: string;
  frequency_justification: string;
  /** 0–100, computed by the service; don't recompute it. */
  overall_score: number;
  severity_classification: "critical" | "moderate" | "minor";
  expected_cadence: string;
  complaint_themes: {
    theme: string;
    description: string;
    /** source_url is null when the "evidence" is our own problem statement echoed back. */
    evidence: { quote: string; source_url: string | null; source_platform: string }[];
  }[];
  most_common_workaround: string;
  economic_signal: string;
  go_no_go: "go" | "no_go";
  final_verdict: string;
  sources: { platform: string; title: string; url: string; evidence_count: number }[];
}

export interface Segment {
  segment_id: string;
  name: string;
  description?: string;
  estimated_size?: number;
  /** These three are 0–1, but the engine sends 0 for all of them: read them with segmentScore(). */
  market_share_potential?: number;
  accessibility_score?: number;
  business_fit_score?: number;
  priority_score?: number;
  key_characteristics?: Record<string, unknown>;
  segment_gender?: string;
  persona_name: string;
  /** Documented here, but the engine sends these on the preview persona only. */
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
    /** 0–1 from the engine. */
    growth_potential?: number | string;
    competitive_threats?: string[] | string;
    marketing_channels?: string[];
    avg_customer_value?: number | string;
    spending_behavior?: string;
  };
  ai_generated_content?: {
    bio?: string;
    solution_narrative?: string;
    pain_point_analysis?: string;
    channel_recommendations?: string[] | string;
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

