export interface ApplicationListItem {
  id: string;
  company_name: string;
  job_position: string;
  location: string | null;
  applied_at: string | null;
  salary: string | null;
  work_location: string | null;
  employment_type: string | null;
  status: string;
  cv_id: string | null;
  cv_name_snapshot: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDetail extends ApplicationListItem {
  job_description: string | null;
  qualifications: string | null;
  job_url: string | null;
  personal_notes: string | null;
}

export interface StatusHistoryItem {
  id: string;
  previous_status: string | null;
  new_status: string;
  changed_at: string;
}

export interface ApplicationFilters {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  work_location?: string;
  employment_type?: string;
}

export interface ApplicationMutationPayload {
  company_name: string;
  job_position: string;
  location?: string | null;
  applied_at?: string | null;
  salary?: string | null;
  job_description?: string | null;
  qualifications?: string | null;
  job_url?: string | null;
  work_location?: string | null;
  employment_type?: string | null;
  status: string;
  personal_notes?: string | null;
  cv_id?: string | null;
}

export type PartialApplicationPayload = Partial<ApplicationMutationPayload>;
