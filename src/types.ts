export type Job = {
  id: string;
  name: string;
  address: string | null;
  active: boolean;
};

export type CostCode = {
  id: string;
  code: string;
  description: string;
  job_id: string | null;
};

export type TimeEntry = {
  id: string;
  user_id: string;
  job_id: string;
  cost_code_id: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
};

// time_entries row with its job/cost_code joined in, as returned by list queries.
export type TimeEntryWithRefs = TimeEntry & {
  jobs: Pick<Job, "name"> | null;
  cost_codes: Pick<CostCode, "code" | "description"> | null;
};
