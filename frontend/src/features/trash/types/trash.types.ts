export interface TrashApplicationItem {
  id: string;
  company_name: string;
  job_position: string;
  status: string;
  deleted_at: string;
  permanent_delete_at: string;
}

export interface TrashQueryParams {
  page: number;
  limit: number;
  search?: string;
}
