export interface DashboardLatestApplication {
  id: string;
  company_name: string;
  job_position: string;
  applied_at: string | null;
  work_location: string | null;
  employment_type: string | null;
  status: string;
  updated_at: string;
}

export interface DashboardSummary {
  total_applications: number;
  active_applications: number;
  interviews: number;
  offering: number;
  accepted: number;
  rejected: number;
  latest_applications: DashboardLatestApplication[];
}
