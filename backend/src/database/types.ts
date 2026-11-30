export type Role = 'ADMIN' | 'DELEGATE' | 'EDIT' | 'VIEW';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'IN_REVIEW' | 'BLOCKED' | 'COMPLETED';
export type DependencyType = 'FINISH_TO_START' | 'START_TO_START' | 'FINISH_TO_FINISH';
export type AbsenceType = 'VACATION' | 'MEDICAL' | 'UNAVAILABLE';
export type AssignmentStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';
export type RecurrenceInterval = 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'SPRINT';
export type AutomationTrigger = 'TASK_CREATED' | 'STATUS_CHANGED' | 'DEADLINE_APPROACHING' | 'OVERDUE' | 'ASSIGNED_TO_ME';

export type ApprovalStatus = 'NONE' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
export type CostType = 'FIXED' | 'HOURLY';
export type ConditionType = 'SUPPLIER' | 'CLIENT' | 'BUDGET' | 'MATERIAL' | 'OTHER';
export type AuditAccessType = 'VIEW' | 'EDIT' | 'EXPORT' | 'PERMISSION_CHANGE';
export type ActivityActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'COMPLETE' | 'APPROVE' | 'REJECT' | 'COMMENT' | 'REORDER' | 'REASSIGN';
export type GoalPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  fcmToken?: string | null;
  quietUntil?: Date | null;
  burnoutThresholdHours?: number | null;
  continuousWorkDays?: number | null;
  lastRestDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
  category?: string | null;
  budget?: number | null;
  isArchived?: boolean;
  archivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: Role;
  createdAt: Date;
}

export interface TaskChecklistItem {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  completedAt?: Date | null;
  assigneeId?: string | null;
  assigneeName?: string | null;
  orderIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskDependency {
  id: string;
  taskId: string;
  dependsOnTaskId: string;
  dependencyType: DependencyType;
  createdAt: Date;
}

export interface UserAbsence {
  id: string;
  userId: string;
  type: AbsenceType;
  startDate: Date;
  endDate: Date;
  reason?: string | null;
  createdAt: Date;
}

export interface AutomationRule {
  id: string;
  projectId: string;
  name: string;
  trigger: AutomationTrigger;
  conditionsJson: string;
  actionsJson: string;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  priority: Priority;
  status: TaskStatus;
  effortHours?: number | null;
  startDate?: Date | null;
  dueDate?: Date | null;
  projectId: string;
  team?: string | null;
  assigneeId?: string | null;
  assigneeName?: string | null;
  assignmentStatus?: AssignmentStatus;
  declinedReason?: string | null;
  approvalStatus?: ApprovalStatus;
  approvedById?: string | null;
  approvedAt?: Date | null;
  rejectionReason?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationName?: string | null;
  locationRadius?: number | null;
  costType?: CostType | null;
  costRate?: number | null;
  totalCost?: number | null;
  isArchived?: boolean;
  archivedAt?: Date | null;
  customStatusId?: string | null;
  complexityIndex?: number | null;
  complexityLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  isRecurring?: boolean;
  recurrenceInterval?: RecurrenceInterval | null;
  recurrenceEnd?: Date | null;
  maxOccurrences?: number | null;
  currentOccurrence?: number;
  rotationUserIds?: string[];
  currentRotationIndex?: number;
  parentTaskId?: string | null;
  subtasks?: any[] | null;
  dependencies?: TaskDependency[];
  prerequisites?: TaskDependency[];
  checklist?: TaskChecklistItem[];
  version: number; // US06 Lock Otimista
  lockedBy?: { id: string; name: string; avatarUrl?: string } | null;
  lockedAt?: Date | null;
  createdById?: string | null;
  creatorName?: string | null;
  creatorAvatar?: string | null;
  creator?: { id: string; name: string; avatarUrl?: string } | null;
  updatedById?: string | null;
  updatedByName?: string | null;
  updatedByAvatar?: string | null;
  assigneeAvatar?: string | null;
  avatar?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  tasksJson: string;
  createdById?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskPreset {
  id: string;
  title: string;
  description?: string | null;
  defaultEffort: number;
  category?: string | null;
  icon?: string | null;
  createdAt: Date;
}

export interface CustomStatus {
  id: string;
  projectId: string;
  name: string;
  color: string;
  icon?: string | null;
  orderIndex: number;
  isCompletedType: boolean;
  createdAt: Date;
}

export interface ActivityLog {
  id: string;
  projectId: string;
  taskId?: string | null;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  actionType: ActivityActionType;
  detailsJson?: string | null;
  createdAt: Date;
}

export interface AccessAuditLog {
  id: string;
  projectId?: string | null;
  taskId?: string | null;
  userId: string;
  userName: string;
  ipAddress?: string | null;
  accessType: AuditAccessType;
  details?: string | null;
  createdAt: Date;
}

export interface UserGoal {
  id: string;
  userId: string;
  projectId?: string | null;
  period: GoalPeriod;
  targetCompletedTasks: number;
  targetHours?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PeerReview {
  id: string;
  taskId: string;
  reviewerId: string;
  reviewerName: string;
  status: ReviewStatus;
  qualityRating: number;
  deadlineRating: number;
  executionRating: number;
  feedbackText?: string | null;
  createdAt: Date;
}

export interface Retrospective {
  id: string;
  projectId: string;
  title: string;
  whatWentWell: string;
  whatCanImprove: string;
  actionItemsJson: string;
  conductedById: string;
  conductedAt: Date;
}

export interface ExternalCondition {
  id: string;
  taskId: string;
  description: string;
  conditionType: ConditionType;
  isMet: boolean;
  dueDate?: Date | null;
  metAt?: Date | null;
  createdAt: Date;
}

export interface EstimationAccuracyLog {
  id: string;
  taskId: string;
  userId: string;
  estimatedHours: number;
  actualHours: number;
  varianceHours: number;
  accuracyPercentage: number;
  createdAt: Date;
}

export interface QuickNote {
  id: string;
  userId: string;
  projectId?: string | null;
  content: string;
  isConverted: boolean;
  convertedTaskId?: string | null;
  createdAt: Date;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  projectId: string;
}

export interface TaskTag {
  taskId: string;
  tagId: string;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  mentions: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Attachment {
  id: string;
  taskId: string;
  commentId?: string | null;
  fileName: string;
  fileType: string;
  fileSize: number;
  storageKey: string;
  url: string;
  createdAt: Date;
}

export interface InviteToken {
  id: string;
  token: string;
  projectId?: string | null;
  taskId?: string | null;
  role: Role;
  expiresAt: Date;
  maxUses: number;
  usesCount: number;
  createdById: string;
  createdAt: Date;
}
