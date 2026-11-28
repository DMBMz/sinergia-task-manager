export interface LocalTask {
  id: string;
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'PENDING' | 'IN_PROGRESS' | 'IN_REVIEW' | 'BLOCKED' | 'COMPLETED';
  effortHours: number;
  startDate?: string | null;
  dueDate?: string | null;
  projectId: string;
  assigneeId?: string | null;
  assignmentStatus?: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  approvalStatus?: 'NONE' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  approvedById?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationName?: string | null;
  locationRadius?: number | null;
  costType?: 'FIXED' | 'HOURLY' | null;
  costRate?: number | null;
  totalCost?: number | null;
  isArchived?: boolean;
  archivedAt?: string | null;
  customStatusId?: string | null;
  complexityIndex?: number | null;
  complexityLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  isRecurring?: boolean;
  recurrenceInterval?: 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'SPRINT' | null;
  rotationUserIds?: string[];
  currentRotationIndex?: number;
  parentTaskId?: string | null;
  version: number;
  _status: 'synced' | 'created' | 'updated' | 'deleted';
  createdAt: string;
  updatedAt: string;
}

export interface LocalProjectTemplate {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  tasksJson: string;
  createdById?: string | null;
  createdAt: string;
}

export interface LocalTaskPreset {
  id: string;
  title: string;
  description?: string | null;
  defaultEffort: number;
  category?: string | null;
  icon?: string | null;
  createdAt: string;
}

export interface LocalCustomStatus {
  id: string;
  projectId: string;
  name: string;
  color: string;
  icon?: string | null;
  orderIndex: number;
  isCompletedType: boolean;
  createdAt: string;
}

export interface LocalActivityLog {
  id: string;
  projectId: string;
  taskId?: string | null;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  actionType: string;
  detailsJson?: string | null;
  createdAt: string;
}

export interface LocalAccessAuditLog {
  id: string;
  projectId?: string | null;
  taskId?: string | null;
  userId: string;
  userName: string;
  ipAddress?: string | null;
  accessType: string;
  details?: string | null;
  createdAt: string;
}

export interface LocalUserGoal {
  id: string;
  userId: string;
  projectId?: string | null;
  period: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  targetCompletedTasks: number;
  targetHours?: number | null;
  createdAt: string;
}

export interface LocalPeerReview {
  id: string;
  taskId: string;
  reviewerId: string;
  reviewerName: string;
  status: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  qualityRating: number;
  deadlineRating: number;
  executionRating: number;
  feedbackText?: string | null;
  createdAt: string;
}

export interface LocalRetrospective {
  id: string;
  projectId: string;
  title: string;
  whatWentWell: string;
  whatCanImprove: string;
  actionItemsJson: string;
  conductedById: string;
  conductedAt: string;
}

export interface LocalExternalCondition {
  id: string;
  taskId: string;
  description: string;
  conditionType: 'SUPPLIER' | 'CLIENT' | 'BUDGET' | 'MATERIAL' | 'OTHER';
  isMet: boolean;
  dueDate?: string | null;
  metAt?: string | null;
  createdAt: string;
}

export interface LocalQuickNote {
  id: string;
  userId: string;
  projectId?: string | null;
  content: string;
  isConverted: boolean;
  convertedTaskId?: string | null;
  createdAt: string;
}

export interface LocalTaskDependency {
  id: string;
  taskId: string;
  dependsOnTaskId: string;
  dependencyType: 'FINISH_TO_START' | 'START_TO_START' | 'FINISH_TO_FINISH';
  createdAt: string;
}

export interface LocalChecklistItem {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  assigneeId?: string | null;
  orderIndex: number;
  createdAt: string;
}

export interface LocalUserAbsence {
  id: string;
  userId: string;
  type: 'VACATION' | 'MEDICAL' | 'UNAVAILABLE';
  startDate: string;
  endDate: string;
  reason?: string | null;
}

export interface LocalAutomationRule {
  id: string;
  projectId: string;
  name: string;
  trigger: string;
  conditionsJson: string;
  actionsJson: string;
  isActive: boolean;
}

export interface LocalComment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  content: string;
  mentions: string[];
  createdAt: string;
  _status: 'synced' | 'created';
}

export interface LocalAttachment {
  id: string;
  taskId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  url: string;
  createdAt: string;
}

export interface LocalTag {
  id: string;
  name: string;
  color: string;
  projectId: string;
}
