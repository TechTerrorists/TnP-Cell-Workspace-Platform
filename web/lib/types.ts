export interface Principal {
  user_id: string;
  email: string | null;
  roles: string[];
  department_ids: string[];
  student_id: string | null;
  company_id: string | null;
}
