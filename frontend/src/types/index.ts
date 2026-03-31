export type Role = 'USER' | 'ADMIN';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type AuthChallengePurpose = 'REGISTER' | 'LOGIN';

export interface ApiError {
  field?: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: ApiError[];
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
  isEmailVerified: boolean;
  emailVerifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    tasks: number;
    categories: number;
  };
}

export interface Category {
  id: string;
  name: string;
  color: string;
  description?: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    tasks: number;
  };
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  reminderAt?: string | null;
  position: number;
  userId: string;
  categoryId?: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  category?: Category;
  createdBy?: User;
}

export interface AuthSession {
  user: User;
  accessToken: string;
}

export interface AuthChallenge {
  challengeId: string;
  email: string;
  maskedEmail: string;
  purpose: AuthChallengePurpose;
  expiresAt: string;
  resendAvailableAt: string;
}

export interface AuthVerificationResult {
  purpose: AuthChallengePurpose;
  requiresLogin?: boolean;
  email?: string;
  user?: User;
  accessToken?: string;
}

export interface GoogleRegistrationResult {
  email: string;
  maskedEmail: string;
  requiresLogin: boolean;
}

export type ActivityEntityType = 'TASK' | 'CATEGORY' | 'REMINDER' | 'AI';
export type ActivityAction =
  | 'CREATED'
  | 'UPDATED'
  | 'DELETED'
  | 'REORDERED'
  | 'REMINDER_SENT'
  | 'SUGGESTIONS_GENERATED';

export interface ActivityLog {
  id: string;
  userId: string;
  actorId?: string | null;
  taskId?: string | null;
  categoryId?: string | null;
  entityType: ActivityEntityType;
  action: ActivityAction;
  summary: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actor?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email' | 'role'> | null;
  task?: Pick<Task, 'id' | 'title' | 'status' | 'priority'> | null;
  category?: Pick<Category, 'id' | 'name' | 'color'> | null;
}

export interface AiTaskSuggestion {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  categoryName: string;
  rationale: string;
}

export interface PasskeySummary {
  id: string;
  credentialId: string;
  deviceType: string;
  backedUp: boolean;
  transports: string[];
  createdAt: string;
  lastUsedAt?: string | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface TaskFilters {
  search?: string;
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  categoryId?: string;
  dueFrom?: string;
  dueTo?: string;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'dueDate' | 'title' | 'priority';
  sortOrder?: 'asc' | 'desc';
}

export interface TaskPayload {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  reminderAt?: string | null;
  categoryId?: string | null;
}

export interface CategoryPayload {
  name: string;
  color: string;
  description?: string | null;
}

export interface ReorderPayload {
  id: string;
  status: TaskStatus;
  position: number;
}
