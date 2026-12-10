export interface ReviewSubmission {
  id: string;
  submittedAt: Date;
  submittedBy: string;
  submittedByRole: string;
  pageUrl: string;
  position: {
    x: number;
    y: number;
    element?: string;
  };
  screenshotUrl?: string;
  note: string;
  status: ReviewStatus;
  priority: ReviewPriority;
  assignedTo?: string;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolution?: string;
  metadata?: {
    userAgent?: string;
    viewportSize?: {
      width: number;
      height: number;
    };
    timestamp: number;
  };
}

export enum ReviewStatus {
  PENDING = 'PENDING',
  UNDER_REVIEW = 'UNDER_REVIEW',
  RESOLVED = 'RESOLVED',
  REJECTED = 'REJECTED',
  BLOCKED = 'BLOCKED'
}

export enum ReviewPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export interface ReviewSettings {
  enabled: boolean;
  requireScreenshot: boolean;
  maxDailySubmissions: number;
  autoApprovePriority: ('low' | 'medium' | 'high' | 'urgent')[];
  notifyOnSubmission: boolean;
}

export interface ReviewStats {
  total: number;
  pending: number;
  resolved: number;
  avgResolutionTime: number; // in hours
  submissionsByDay: Array<{
    date: string;
    count: number;
  }>;
}