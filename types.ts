
export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
export type Status = 'Draft' | 'In Development' | 'In Review' | 'Approved' | 'Implemented' | 'Verified';
export type UserRole = 'Admin' | 'Client' | 'Collaborator';

export interface Requirement {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  category: string;
  lastUpdated: string;
  author: string;
  assignee: string;
  complianceScore: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}
