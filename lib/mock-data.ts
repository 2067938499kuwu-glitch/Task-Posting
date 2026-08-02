/**
 * Centralised, front-end-only domain fixtures for the Huaren design task demo.
 *
 * All identities, wallet addresses, transaction hashes and service responses in
 * this file are fictional. No private keys, identity documents or production
 * credentials are stored here.
 */

export type Role =
  | "creator"
  | "task_operator"
  | "content_reviewer"
  | "finance"
  | "risk_officer"
  | "super_admin";

export type Permission =
  | "task.browse"
  | "task.apply"
  | "invitation.accept"
  | "task.create"
  | "task.edit"
  | "task.publish"
  | "application.view"
  | "application.select"
  | "submission.create"
  | "script.view"
  | "review.view"
  | "review.decide"
  | "appeal.create"
  | "rating.view_own"
  | "rating.view_all"
  | "rating.adjust_request"
  | "wallet.manage_own"
  | "withdrawal.request"
  | "settlement.view"
  | "settlement.pay"
  | "risk.view"
  | "risk.manage"
  | "account.freeze"
  | "rbac.manage"
  | "audit.view"
  | "audit.export_sensitive"
  | "mock.configure";

export const roleLabels: Record<Role, string> = {
  creator: "创作者",
  task_operator: "任务运营",
  content_reviewer: "内容审核",
  finance: "财务结算",
  risk_officer: "账号风控",
  super_admin: "超级管理员",
};

export const rolePermissions: Record<Role, readonly Permission[]> = {
  creator: [
    "task.browse",
    "task.apply",
    "invitation.accept",
    "submission.create",
    "script.view",
    "appeal.create",
    "rating.view_own",
    "wallet.manage_own",
    "withdrawal.request",
  ],
  task_operator: [
    "task.browse",
    "task.create",
    "task.edit",
    "task.publish",
    "application.view",
    "application.select",
    "rating.view_all",
  ],
  content_reviewer: ["task.browse", "review.view", "review.decide"],
  finance: ["settlement.view", "settlement.pay", "audit.view"],
  risk_officer: [
    "risk.view",
    "risk.manage",
    "account.freeze",
    "audit.view",
  ],
  super_admin: [
    "task.browse",
    "task.apply",
    "invitation.accept",
    "task.create",
    "task.edit",
    "task.publish",
    "application.view",
    "application.select",
    "submission.create",
    "script.view",
    "review.view",
    "review.decide",
    "appeal.create",
    "rating.view_own",
    "rating.view_all",
    "rating.adjust_request",
    "wallet.manage_own",
    "withdrawal.request",
    "settlement.view",
    "settlement.pay",
    "risk.view",
    "risk.manage",
    "account.freeze",
    "rbac.manage",
    "audit.view",
    "audit.export_sensitive",
    "mock.configure",
  ],
};

export type TaskStatus =
  | "draft"
  | "pending_publish_review"
  | "inviting"
  | "accepting_applications"
  | "pending_selection"
  | "assigned"
  | "in_progress"
  | "submitted"
  | "under_review"
  | "revision"
  | "approved"
  | "failed"
  | "cancelled"
  | "appealing"
  | "completed";

export type SettlementStatus =
  | "not_generated"
  | "pending_effective"
  | "withdrawable"
  | "withdrawal_review"
  | "risk_frozen"
  | "on_chain"
  | "arrived"
  | "failed_pending";

export type AccountStatus =
  | "unverified"
  | "normal"
  | "orders_restricted"
  | "withdrawals_restricted"
  | "manual_review"
  | "frozen"
  | "closed";

export const taskStatusLabels: Record<TaskStatus, string> = {
  draft: "草稿",
  pending_publish_review: "待发布审核",
  inviting: "邀请中",
  accepting_applications: "申请中",
  pending_selection: "待选人",
  assigned: "已分配",
  in_progress: "创作中",
  submitted: "已提交",
  under_review: "审核中",
  revision: "返修中",
  approved: "已通过",
  failed: "失败",
  cancelled: "已取消",
  appealing: "申诉中",
  completed: "已完成",
};

export const settlementStatusLabels: Record<SettlementStatus, string> = {
  not_generated: "未生成",
  pending_effective: "待生效",
  withdrawable: "可提现",
  withdrawal_review: "提现审核中",
  risk_frozen: "风险冻结",
  on_chain: "链上处理中",
  arrived: "已到账",
  failed_pending: "失败待处理",
};

export const accountStatusLabels: Record<AccountStatus, string> = {
  unverified: "未验证",
  normal: "正常",
  orders_restricted: "限制接单",
  withdrawals_restricted: "限制提现",
  manual_review: "人工复核",
  frozen: "冻结",
  closed: "注销",
};

export type KycStatus =
  | "not_started"
  | "pending"
  | "passed"
  | "failed"
  | "manual_review";
export type RiskLevel = "low" | "medium" | "high" | "blocked";
export type TaskCategory = "original" | "adaptation";
export type AssignmentMode = "public" | "invite";
export type InvitationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "expired"
  | "invalidated";
export type ApplicationStatus =
  | "pending"
  | "selected"
  | "not_selected"
  | "withdrawn";
export type SubmissionStatus =
  | "uploaded"
  | "submitted"
  | "under_review"
  | "revision_requested"
  | "approved"
  | "rejected";
export type ReviewDecision = "approved" | "revision" | "rejected";
export type AppealStatus = "pending" | "upheld" | "overturned" | "expired";
export type WithdrawalStatus =
  | "review"
  | "risk_frozen"
  | "on_chain"
  | "arrived"
  | "failed_pending";
export type ScriptProvisionMode = "preloaded" | "progressive";
export type CreationProjectStatus =
  | "draft"
  | "active"
  | "awaiting_continuation"
  | "completed"
  | "terminated";
export type ProductionUnitKind = "trial" | "episode_batch";
export type ProductionUnitStatus =
  | "planned"
  | "ready_to_assign"
  | "assigned"
  | "in_progress"
  | "submitted"
  | "under_review"
  | "revision"
  | "approved"
  | "rejected"
  | "delayed"
  | "completed"
  | "cancelled";
export type ContinuationDecision =
  | "pending"
  | "continue_same_creator"
  | "reassign"
  | "terminate_project";
export type ProductionSettlementOutcome =
  | "approved"
  | "rejected"
  | "delayed";
export type OnboardingStatus =
  | "draft"
  | "pending_review"
  | "supplement_requested"
  | "approved"
  | "rejected";
export type OnboardingReviewDecision =
  | "approved"
  | "supplement_requested"
  | "rejected";

export interface Money {
  amount: number;
  currency: "USDC";
}

export interface ProductionUnitPricing {
  normal: Money;
  rejected: Money;
  delayed: Money;
}

export interface EpisodeRange {
  start: number;
  end: number;
}

export interface ProductionScript {
  fullScript: string;
  documentVersion: string;
  uploadedAt?: string;
  releasedAt?: string;
  accessExpiresAt?: string;
  traceSeed: string;
}

/**
 * A project is the top-level production container. Its ordered units are a
 * configurable paid trial followed by ten-episode production batches.
 */
export interface CreationProject {
  id: string;
  reference: string;
  title: string;
  publicSummary: string;
  fullScript: string;
  totalEpisodes: number;
  scriptProvisionMode: ScriptProvisionMode;
  status: CreationProjectStatus;
  operatorId: string;
  unitIds: readonly string[];
  currentUnitId?: string;
  createdAt: string;
  updatedAt: string;
  terminatedAt?: string;
  terminationReason?: string;
}

/**
 * One independently assigned, submitted, reviewed and settled unit. The
 * Chinese labels "一卡、二卡" are production batches, not UI cards.
 */
export interface ProductionUnit {
  id: string;
  projectId: string;
  sequence: number;
  kind: ProductionUnitKind;
  label: string;
  episodeRange?: EpisodeRange;
  trialScope?: string;
  deliverables?: string;
  status: ProductionUnitStatus;
  pricing: ProductionUnitPricing;
  assignmentMode: AssignmentMode;
  assignedCreatorId?: string;
  deliveryDeadline?: string;
  maxRevisions: number;
  revisionsUsed: number;
  script: ProductionScript;
  continuationDecision: ContinuationDecision;
  continuationDecidedAt?: string;
  continuationDecidedBy?: string;
  scriptAccessRevokedAt?: string;
  scriptAccessRevocationReason?: "reassigned" | "project_terminated";
}

export interface ProductionSubmissionVersion {
  id: string;
  projectId: string;
  unitId: string;
  creatorId: string;
  version: number;
  file: MockFile;
  note: string;
  status: SubmissionStatus;
  submittedAt: string;
  supersedesVersionId?: string;
}

export interface ProductionUnitReview {
  id: string;
  projectId: string;
  unitId: string;
  submissionVersionId: string;
  reviewerId: string;
  decision: ReviewDecision;
  structuredReasons: readonly string[];
  qualityScore?: number;
  revisionDeadline?: string;
  decidedAt: string;
}

export interface ProductionUnitBill {
  id: string;
  projectId: string;
  unitId: string;
  creatorId: string;
  outcome: ProductionSettlementOutcome;
  amount: Money;
  status: SettlementStatus;
  createdAt: string;
  updatedAt: string;
  availableAt?: string;
}

export interface PortfolioWork {
  id: string;
  title: string;
  description: string;
  file: MockFile;
  submittedAt: string;
}

export interface CreatorOnboardingApplication {
  id: string;
  creatorId: string;
  status: OnboardingStatus;
  works: readonly PortfolioWork[];
  statement: string;
  submittedAt?: string;
  reviewerId?: string;
  reviewReason?: string;
  reviewedAt?: string;
  resubmitAfter?: string;
}

export interface CreatorPerformance {
  completed: number;
  onTimeRate: number;
  firstPassRate: number;
  revisionRate: number;
  abandonmentRate: number;
  qualityScore: number;
}

export interface RatingChange {
  id: string;
  from: number | null;
  to: number;
  reason: string;
  occurredAt: string;
  ruleVersion: string;
}

export interface Creator {
  id: string;
  userCode: string;
  displayName: string;
  handle: string;
  countryCode: string;
  countryName: string;
  timezone: string;
  languages: readonly string[];
  skills: readonly string[];
  rating: number | null;
  ratingRuleVersion: string;
  ratingChanges: readonly RatingChange[];
  performance: CreatorPerformance;
  accountStatus: AccountStatus;
  onboardingStatus?: OnboardingStatus;
  kycStatus: KycStatus;
  regionEligible: boolean;
  restrictionReason?: string;
  demoAccess?: {
    allRolesEnabled: true;
    roles: readonly Role[];
    permissions: readonly Permission[];
  };
  joinedAt: string;
}

export interface StaffUser {
  id: string;
  displayName: string;
  role: Exclude<Role, "creator">;
  department: string;
  timezone: string;
}

export interface TaskTerms {
  confidentialityVersion: string;
  rightsTransferVersion: string;
  prohibitSelfPublishing: boolean;
  acknowledgementRequired: boolean;
}

export interface ScriptAccessPolicy {
  availableFrom: string;
  expiresAt: string;
  documentVersion: string;
  traceSeed: string;
}

export interface Task {
  id: string;
  reference: string;
  title: string;
  publicSummary: string;
  fullScript: string;
  category: TaskCategory;
  taskType: "short_video" | "key_visual" | "storyboard" | "brand_identity";
  status: TaskStatus;
  reward: Money;
  applicationDeadline: string;
  deliveryDeadline: string;
  appealDeadline?: string;
  publishedAt?: string;
  completedAt?: string;
  maxRevisions: number;
  revisionsUsed: number;
  minimumRating: number | null;
  deliverableFormats: readonly string[];
  deliverables: readonly string[];
  reviewRequirements: readonly string[];
  terms: TaskTerms;
  assignmentMode: AssignmentMode;
  operatorId: string;
  assignedCreatorId?: string;
  applicationCount: number;
  invitationCount: number;
  scriptAccess: ScriptAccessPolicy;
  tags: readonly string[];
}

export interface Invitation {
  id: string;
  taskId: string;
  creatorId: string;
  status: InvitationStatus;
  invitedAt: string;
  expiresAt: string;
  acceptedAt?: string;
  invalidatedAt?: string;
  invalidationReason?: "claimed_by_another" | "task_cancelled";
}

export interface Application {
  id: string;
  taskId: string;
  creatorId: string;
  status: ApplicationStatus;
  statement: string;
  termsAcceptedAt: string;
  confidentialityAccepted: boolean;
  rightsTransferAccepted: boolean;
  appliedAt: string;
  selectedAt?: string;
  decidedBy?: string;
}

export interface MockFile {
  name: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  scanResult: "clean" | "malicious" | "failed" | "pending";
}

export interface SubmissionVersion {
  id: string;
  taskId: string;
  creatorId: string;
  version: number;
  file: MockFile;
  note: string;
  status: SubmissionStatus;
  submittedAt: string;
  supersedesVersionId?: string;
}

export interface Review {
  id: string;
  taskId: string;
  submissionVersionId: string;
  reviewerId: string;
  decision: ReviewDecision;
  reasonCode?: string;
  structuredReasons: readonly string[];
  qualityScore?: number;
  revisionDeadline?: string;
  decidedAt: string;
}

export interface Appeal {
  id: string;
  taskId: string;
  creatorId: string;
  billId?: string;
  status: AppealStatus;
  reason: string;
  submittedAt: string;
  reviewedAt?: string;
  conclusion?: string;
}

export interface Wallet {
  id: string;
  creatorId: string;
  network: "Polygon" | "Ethereum" | "Arbitrum";
  address: string;
  maskedAddress: string;
  verified: boolean;
  riskLevel: RiskLevel;
  mockVerification: true;
  addedAt: string;
}

export interface Balance {
  creatorId: string;
  pending: number;
  available: number;
  frozen: number;
  totalPaid: number;
  currency: "USDC";
  updatedAt: string;
}

export interface Bill {
  id: string;
  taskId: string;
  creatorId: string;
  amount: Money;
  status: SettlementStatus;
  availableAt?: string;
  frozenReason?: string;
  withdrawalId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceSnapshot {
  kyc: "passed" | "failed" | "pending" | "manual_review";
  region: "allowed" | "restricted";
  walletRisk: RiskLevel;
  checkedAt: string;
  mock: true;
}

export interface Withdrawal {
  id: string;
  creatorId: string;
  walletId: string;
  amount: Money;
  mockFee: Money;
  status: WithdrawalStatus;
  idempotencyKey: string;
  compliance: ComplianceSnapshot;
  requestedAt: string;
  reviewedAt?: string;
  submittedAt?: string;
  completedAt?: string;
  transactionHash?: string;
  processedCallbackIds: readonly string[];
  duplicateCallbackCount: number;
  failureReason?: string;
}

export type RiskEventType =
  | "kyc_review"
  | "restricted_region"
  | "high_risk_wallet"
  | "anomalous_login"
  | "script_access"
  | "suspected_leak"
  | "account_frozen"
  | "unauthorized_action";

export interface RiskEvent {
  id: string;
  type: RiskEventType;
  severity: "info" | "warning" | "critical";
  creatorId?: string;
  taskId?: string;
  walletId?: string;
  status: "open" | "reviewing" | "resolved";
  summary: string;
  conclusion?: string;
  occurredAt: string;
  resolvedAt?: string;
}

export type AuditEventType =
  | "task_published"
  | "production_continuation_decided"
  | "script_viewed"
  | "script_access_revoked"
  | "review_decided"
  | "onboarding_reviewed"
  | "rating_change_requested"
  | "wallet_changed"
  | "withdrawal_requested"
  | "withdrawal_submitted"
  | "withdrawal_callback"
  | "account_restricted"
  | "permission_denied"
  | "sensitive_export";

export interface AuditLog {
  id: string;
  eventType: AuditEventType;
  actorId: string;
  actorRole: Role;
  taskId?: string;
  creatorId?: string;
  targetId?: string;
  summary: string;
  reason?: string;
  occurredAt: string;
  ipHint: string;
  correlationId: string;
  mock: true;
}

export type MockKycResult = "passed" | "failed" | "manual_review";
export type MockRegionResult = "allowed" | "restricted";
export type MockWalletRiskResult = "low" | "medium" | "high" | "blocked";
export type MockUploadResult = "clean" | "malicious" | "failed";
export type MockChainResult = "success" | "timeout" | "failed" | "unknown";

export interface MockServiceResults {
  kyc: MockKycResult;
  region: MockRegionResult;
  walletRisk: MockWalletRiskResult;
  uploadScan: MockUploadResult;
  chain: MockChainResult;
  invitationRaceWinnerId: string;
  notification: "suppressed";
}

export const defaultMockServiceResults: MockServiceResults = {
  kyc: "passed",
  region: "allowed",
  walletRisk: "low",
  uploadScan: "clean",
  chain: "success",
  invitationRaceWinnerId: "creator-004",
  notification: "suppressed",
};

export const mockServiceOptions = {
  kyc: ["passed", "failed", "manual_review"],
  region: ["allowed", "restricted"],
  walletRisk: ["low", "medium", "high", "blocked"],
  uploadScan: ["clean", "malicious", "failed"],
  chain: ["success", "timeout", "failed", "unknown"],
} as const;

export const creators: readonly Creator[] = [
  {
    id: "creator-001",
    userCode: "CR-1048",
    displayName: "周以晴",
    handle: "@yiqing.studio",
    countryCode: "CA",
    countryName: "加拿大",
    timezone: "America/Toronto",
    languages: ["简体中文", "English"],
    skills: ["插画", "短视频视觉"],
    rating: null,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [],
    performance: {
      completed: 0,
      onTimeRate: 0,
      firstPassRate: 0,
      revisionRate: 0,
      abandonmentRate: 0,
      qualityScore: 0,
    },
    accountStatus: "unverified",
    onboardingStatus: "pending_review",
    kycStatus: "pending",
    regionEligible: true,
    restrictionReason: "身份验证尚未完成，暂不可领取高报酬任务",
    joinedAt: "2026-07-11T02:18:00.000Z",
  },
  {
    id: "creator-002",
    userCode: "CR-0873",
    displayName: "林述",
    handle: "@linshu.motion",
    countryCode: "GB",
    countryName: "英国",
    timezone: "Europe/London",
    languages: ["简体中文", "English"],
    skills: ["动态设计", "分镜"],
    rating: 1,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-002-01",
        from: null,
        to: 1,
        reason: "完成首个有效任务，按基础规则获得一星",
        occurredAt: "2026-05-02T12:20:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 3,
      onTimeRate: 0.67,
      firstPassRate: 0.33,
      revisionRate: 0.67,
      abandonmentRate: 0,
      qualityScore: 3.4,
    },
    accountStatus: "normal",
    kycStatus: "passed",
    regionEligible: true,
    joinedAt: "2026-02-14T15:30:00.000Z",
  },
  {
    id: "creator-003",
    userCode: "CR-0631",
    displayName: "许曼",
    handle: "@manxu.design",
    countryCode: "AU",
    countryName: "澳大利亚",
    timezone: "Australia/Sydney",
    languages: ["简体中文", "English"],
    skills: ["品牌视觉", "排版"],
    rating: 3,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-003-01",
        from: 2,
        to: 3,
        reason: "近 8 个任务按时率和质量评分达到三星区间",
        occurredAt: "2026-06-20T08:12:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 18,
      onTimeRate: 0.94,
      firstPassRate: 0.78,
      revisionRate: 0.22,
      abandonmentRate: 0.03,
      qualityScore: 4.3,
    },
    accountStatus: "normal",
    kycStatus: "passed",
    regionEligible: true,
    joinedAt: "2025-10-08T07:40:00.000Z",
  },
  {
    id: "creator-004",
    userCode: "CR-0197",
    displayName: "沈砚",
    handle: "@shenyan.lab",
    countryCode: "US",
    countryName: "美国",
    timezone: "America/Los_Angeles",
    languages: ["简体中文", "English"],
    skills: ["创意指导", "影视分镜", "品牌系统"],
    rating: 5,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-004-01",
        from: 4,
        to: 5,
        reason: "连续 12 个任务按时交付且一次通过率达标",
        occurredAt: "2026-07-02T18:00:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 64,
      onTimeRate: 0.98,
      firstPassRate: 0.91,
      revisionRate: 0.09,
      abandonmentRate: 0,
      qualityScore: 4.9,
    },
    accountStatus: "normal",
    kycStatus: "passed",
    regionEligible: true,
    joinedAt: "2024-11-19T22:10:00.000Z",
  },
  {
    id: "creator-005",
    userCode: "CR-0522",
    displayName: "郭睿",
    handle: "@rui.visual",
    countryCode: "SG",
    countryName: "新加坡",
    timezone: "Asia/Singapore",
    languages: ["简体中文", "English"],
    skills: ["插画", "海报"],
    rating: 4,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [],
    performance: {
      completed: 29,
      onTimeRate: 0.9,
      firstPassRate: 0.81,
      revisionRate: 0.19,
      abandonmentRate: 0.02,
      qualityScore: 4.6,
    },
    accountStatus: "orders_restricted",
    kycStatus: "passed",
    regionEligible: false,
    restrictionReason: "地区合规结果待人工复核，暂时限制接单",
    joinedAt: "2025-06-08T04:55:00.000Z",
  },
  {
    id: "creator-006",
    userCode: "CR-0904",
    displayName: "安禾",
    handle: "@anhe.frames",
    countryCode: "JP",
    countryName: "日本",
    timezone: "Asia/Tokyo",
    languages: ["简体中文", "日本語"],
    skills: ["分镜", "动画"],
    rating: 2,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-006-01",
        from: 3,
        to: 2,
        reason: "履约异常经复核后按规则降级",
        occurredAt: "2026-07-20T01:15:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 11,
      onTimeRate: 0.73,
      firstPassRate: 0.55,
      revisionRate: 0.45,
      abandonmentRate: 0.09,
      qualityScore: 3.8,
    },
    accountStatus: "frozen",
    kycStatus: "manual_review",
    regionEligible: true,
    restrictionReason: "疑似剧本泄密事件调查中，账号已冻结",
    joinedAt: "2025-12-21T09:40:00.000Z",
  },
  {
    id: "creator-007",
    userCode: "CR-0316",
    displayName: "唐悦",
    handle: "@tangyue.frame",
    countryCode: "KR",
    countryName: "韩国",
    timezone: "Asia/Seoul",
    languages: ["简体中文", "English"],
    skills: ["分镜", "影视剪辑"],
    rating: 3,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-007-01",
        from: 2,
        to: 3,
        reason: "连续履约与一次通过率提升，达到三星区间",
        occurredAt: "2026-06-28T10:00:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 21,
      onTimeRate: 0.92,
      firstPassRate: 0.76,
      revisionRate: 0.24,
      abandonmentRate: 0.02,
      qualityScore: 4.2,
    },
    accountStatus: "normal",
    kycStatus: "passed",
    regionEligible: true,
    joinedAt: "2025-08-15T10:20:00.000Z",
  },
  {
    id: "creator-008",
    userCode: "CR-1102",
    displayName: "贺知秋",
    handle: "@he.zhiqiu",
    countryCode: "DE",
    countryName: "德国",
    timezone: "Europe/Berlin",
    languages: ["简体中文", "English"],
    skills: ["插画", "绘本"],
    rating: null,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [],
    performance: {
      completed: 0,
      onTimeRate: 0,
      firstPassRate: 0,
      revisionRate: 0,
      abandonmentRate: 0,
      qualityScore: 0,
    },
    accountStatus: "unverified",
    onboardingStatus: "pending_review",
    kycStatus: "pending",
    regionEligible: true,
    restrictionReason: "身份验证尚未完成，暂不可领取高报酬任务",
    joinedAt: "2026-07-26T02:18:00.000Z",
  },
  {
    id: "creator-009",
    userCode: "CR-0589",
    displayName: "白芷",
    handle: "@baizhi.type",
    countryCode: "FR",
    countryName: "法国",
    timezone: "Europe/Paris",
    languages: ["简体中文", "English"],
    skills: ["品牌视觉", "动态设计"],
    rating: 4,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-009-01",
        from: 3,
        to: 4,
        reason: "高质量交付与稳定履约升至四星",
        occurredAt: "2026-05-19T07:30:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 37,
      onTimeRate: 0.95,
      firstPassRate: 0.84,
      revisionRate: 0.16,
      abandonmentRate: 0.01,
      qualityScore: 4.6,
    },
    accountStatus: "normal",
    kycStatus: "passed",
    regionEligible: true,
    joinedAt: "2025-03-02T07:30:00.000Z",
  },
  {
    id: "creator-demo-all",
    userCode: "DEMO-ALL",
    displayName: "全权限演示账号",
    handle: "@demo.all-access",
    countryCode: "SG",
    countryName: "新加坡",
    timezone: "Asia/Singapore",
    languages: ["简体中文", "English"],
    skills: ["短视频视觉", "品牌视觉", "分镜", "动态设计"],
    rating: 5,
    ratingRuleVersion: "rating-v2.1",
    ratingChanges: [
      {
        id: "rating-demo-all-01",
        from: 4,
        to: 5,
        reason: "演示账号：完整履约指标达到五星区间",
        occurredAt: "2026-07-28T00:00:00.000Z",
        ruleVersion: "rating-v2.1",
      },
    ],
    performance: {
      completed: 88,
      onTimeRate: 1,
      firstPassRate: 0.96,
      revisionRate: 0.04,
      abandonmentRate: 0,
      qualityScore: 5,
    },
    accountStatus: "normal",
    kycStatus: "passed",
    regionEligible: true,
    demoAccess: {
      allRolesEnabled: true,
      roles: [
        "creator",
        "task_operator",
        "content_reviewer",
        "finance",
        "risk_officer",
        "super_admin",
      ],
      permissions: rolePermissions.super_admin,
    },
    joinedAt: "2024-01-01T00:00:00.000Z",
  },
];

export const staffUsers: readonly StaffUser[] = [
  {
    id: "staff-ops-01",
    displayName: "陈致远",
    role: "task_operator",
    department: "全球任务运营",
    timezone: "Asia/Shanghai",
  },
  {
    id: "staff-review-01",
    displayName: "赵宁",
    role: "content_reviewer",
    department: "内容质量",
    timezone: "Asia/Shanghai",
  },
  {
    id: "staff-finance-01",
    displayName: "苏遥",
    role: "finance",
    department: "财务结算",
    timezone: "Asia/Singapore",
  },
  {
    id: "staff-risk-01",
    displayName: "方峻",
    role: "risk_officer",
    department: "信任与安全",
    timezone: "Asia/Shanghai",
  },
  {
    id: "staff-admin-01",
    displayName: "系统管理员",
    role: "super_admin",
    department: "平台治理",
    timezone: "UTC",
  },
];

const sharedTerms: TaskTerms = {
  confidentialityVersion: "NDA-2026.07",
  rightsTransferVersion: "IP-TRANSFER-2026.03",
  prohibitSelfPublishing: true,
  acknowledgementRequired: true,
};

export const creationProjects: readonly CreationProject[] = [
  {
    id: "project-script-001",
    reference: "SCR-2607-021",
    title: "都市情感短剧《逆光而行》",
    publicSummary: "30 集都市情感短剧剧本制作，先完成付费试稿，再按每十集一个批次推进。",
    fullScript:
      "《逆光而行》完整剧本\n\n第 1–10 集：女主深夜便利店收到匿名来信，旧案线索逐步展开；第 10 集匿名来信来源初步曝光。\n第 11–20 集：旧案主线推进，人物立场在第 20 集发生反转。\n第 21–30 集：真相收束，所有伏笔统一回收，结局达成和解。\n\n（完整剧本正文由运营在合同签约后一次性上传，创作者签约后可直接预览全部内容。）",
    totalEpisodes: 30,
    scriptProvisionMode: "preloaded",
    status: "active",
    operatorId: "staff-ops-01",
    unitIds: [
      "unit-script-001-trial",
      "unit-script-001-batch-01",
      "unit-script-001-batch-02",
      "unit-script-001-batch-03",
    ],
    currentUnitId: "unit-script-001-batch-01",
    createdAt: "2026-07-12T02:00:00.000Z",
    updatedAt: "2026-07-28T08:20:00.000Z",
  },
  {
    id: "project-script-002",
    reference: "SCR-2607-026",
    title: "海外创业轻喜剧《第二间办公室》",
    publicSummary: "20 集轻喜剧项目，后续批次剧本在前一阶段确认继续后逐批补充。",
    fullScript:
      "《第二间办公室》完整剧本\n\n第 1–10 集：三位创始人在海外合租办公室，风格差异引发系列笑料，第 10 集出现资金危机。\n第 11–20 集：融资线推进，团队关系经历考验，最终达成新的合作方式。\n\n（完整剧本正文由运营在合同签约后一次性上传，创作者签约后可直接预览全部内容。）",
    totalEpisodes: 20,
    scriptProvisionMode: "progressive",
    status: "active",
    operatorId: "staff-ops-01",
    unitIds: [
      "unit-script-002-trial",
      "unit-script-002-batch-01",
      "unit-script-002-batch-02",
    ],
    currentUnitId: "unit-script-002-trial",
    createdAt: "2026-07-24T06:00:00.000Z",
    updatedAt: "2026-07-28T06:30:00.000Z",
  },
  {
    id: "project-script-003",
    reference: "SCR-2607-031",
    title: "古装悬疑短剧《烛火无声》",
    publicSummary: "20 集古装悬疑短剧剧本制作，先完成付费试稿，再按每十集一个批次推进。",
    fullScript:
      "《烛火无声》完整剧本\n\n第 1–10 集：灯会凶案揭开谜面，主角被卷入旧案，第 10 集锁定首位嫌疑人。\n第 11–20 集：层层反转揭露幕后，真相与十年前的烛坊大火关联，结局完成闭环。\n\n（完整剧本正文由运营在合同签约后一次性上传，创作者签约后可直接预览全部内容。）",
    totalEpisodes: 20,
    scriptProvisionMode: "progressive",
    status: "active",
    operatorId: "staff-ops-01",
    unitIds: [
      "unit-script-003-trial",
      "unit-script-003-batch-01",
      "unit-script-003-batch-02",
    ],
    currentUnitId: "unit-script-003-trial",
    createdAt: "2026-07-26T03:00:00.000Z",
    updatedAt: "2026-07-29T05:00:00.000Z",
  },
] as const;

export const productionUnits: readonly ProductionUnit[] = [
  {
    id: "unit-script-001-trial",
    projectId: "project-script-001",
    sequence: 0,
    kind: "trial",
    label: "试稿",
    trialScope: "第 1 集第 1–3 场，约 1,500–2,000 字",
    deliverables: "第 1 集第 1–3 场剧本正文 + 人物关系说明",
    status: "approved",
    pricing: {
      normal: { amount: 180, currency: "USDC" },
      rejected: { amount: 30, currency: "USDC" },
      delayed: { amount: 140, currency: "USDC" },
    },
    assignmentMode: "invite",
    assignedCreatorId: "creator-demo-all",
    deliveryDeadline: "2026-07-18T10:00:00.000Z",
    maxRevisions: 1,
    revisionsUsed: 0,
    script: {
      fullScript:
        "试稿要求：以女主在深夜便利店收到匿名来信为开场，完成前三场并建立主要人物冲突。",
      documentVersion: "SCR-021-TRIAL-v1.1",
      uploadedAt: "2026-07-12T02:10:00.000Z",
      releasedAt: "2026-07-14T08:00:00.000Z",
      accessExpiresAt: "2026-08-31T15:59:59.000Z",
      traceSeed: "P21T",
    },
    continuationDecision: "continue_same_creator",
    continuationDecidedAt: "2026-07-19T09:30:00.000Z",
    continuationDecidedBy: "staff-ops-01",
  },
  {
    id: "unit-script-001-batch-01",
    projectId: "project-script-001",
    sequence: 1,
    kind: "episode_batch",
    label: "第一阶段",
    episodeRange: { start: 1, end: 10 },
    deliverables: "第 1–10 集完整剧本（ZIP）+ 每集钩子说明",
    status: "under_review",
    pricing: {
      normal: { amount: 1_200, currency: "USDC" },
      rejected: { amount: 240, currency: "USDC" },
      delayed: { amount: 960, currency: "USDC" },
    },
    assignmentMode: "invite",
    assignedCreatorId: "creator-demo-all",
    deliveryDeadline: "2026-07-28T10:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript:
        "第一阶段制作要求：完成第 1–10 集，每集建立明确钩子；第 10 集以匿名来信来源初步曝光收束。",
      documentVersion: "SCR-021-B01-v2.0",
      uploadedAt: "2026-07-12T02:20:00.000Z",
      releasedAt: "2026-07-19T09:31:00.000Z",
      accessExpiresAt: "2026-08-31T15:59:59.000Z",
      traceSeed: "P21B1",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-001-batch-02",
    projectId: "project-script-001",
    sequence: 2,
    kind: "episode_batch",
    label: "第二阶段",
    episodeRange: { start: 11, end: 20 },
    deliverables: "第 11–20 集完整剧本（ZIP）+ 剧情反转标注",
    status: "assigned",
    assignedCreatorId: "creator-demo-all",
    pricing: {
      normal: { amount: 1_300, currency: "USDC" },
      rejected: { amount: 260, currency: "USDC" },
      delayed: { amount: 1_040, currency: "USDC" },
    },
    assignmentMode: "invite",
    deliveryDeadline: "2026-08-10T10:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript:
        "第二阶段制作要求：完成第 11–20 集，推进旧案线并在第 20 集形成一次人物立场反转。",
      documentVersion: "SCR-021-B02-v1.0",
      uploadedAt: "2026-07-12T02:30:00.000Z",
      traceSeed: "P21B2",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-001-batch-03",
    projectId: "project-script-001",
    sequence: 3,
    kind: "episode_batch",
    label: "第三阶段",
    episodeRange: { start: 21, end: 30 },
    deliverables: "第 21–30 集完整剧本（ZIP）+ 全剧伏笔回收表",
    status: "assigned",
    assignedCreatorId: "creator-demo-all",
    pricing: {
      normal: { amount: 1_400, currency: "USDC" },
      rejected: { amount: 280, currency: "USDC" },
      delayed: { amount: 1_120, currency: "USDC" },
    },
    assignmentMode: "public",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript:
        "第三阶段制作要求：完成第 21–30 集，回收匿名来信伏笔并完成主要人物关系闭环。",
      documentVersion: "SCR-021-B03-v1.0",
      uploadedAt: "2026-07-12T02:40:00.000Z",
      traceSeed: "P21B3",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-002-trial",
    projectId: "project-script-002",
    sequence: 0,
    kind: "trial",
    label: "试稿",
    trialScope: "第 1 集完整剧本，约 2,500 字",
    deliverables: "第 1 集完整剧本（约 2,500 字）+ 人物小传",
    status: "ready_to_assign",
    pricing: {
      normal: { amount: 220, currency: "USDC" },
      rejected: { amount: 50, currency: "USDC" },
      delayed: { amount: 170, currency: "USDC" },
    },
    assignmentMode: "public",
    deliveryDeadline: "2026-08-03T10:00:00.000Z",
    maxRevisions: 1,
    revisionsUsed: 0,
    script: {
      fullScript:
        "试稿要求：完成第一集，以两位主角误租同一间办公室为核心冲突，结尾形成轻喜剧钩子。",
      documentVersion: "SCR-026-TRIAL-v1.0",
      uploadedAt: "2026-07-24T06:10:00.000Z",
      releasedAt: "2026-07-27T08:00:00.000Z",
      traceSeed: "P26T",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-002-batch-01",
    projectId: "project-script-002",
    sequence: 1,
    kind: "episode_batch",
    label: "第一阶段",
    episodeRange: { start: 1, end: 10 },
    deliverables: "第 1–10 集完整剧本（ZIP）+ 场景架构说明",
    status: "assigned",
    assignedCreatorId: "creator-demo-all",
    pricing: {
      normal: { amount: 1_100, currency: "USDC" },
      rejected: { amount: 220, currency: "USDC" },
      delayed: { amount: 880, currency: "USDC" },
    },
    assignmentMode: "invite",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript: "",
      documentVersion: "待上传",
      traceSeed: "P26B1",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-002-batch-02",
    projectId: "project-script-002",
    sequence: 2,
    kind: "episode_batch",
    label: "第二阶段",
    episodeRange: { start: 11, end: 20 },
    status: "assigned",
    assignedCreatorId: "creator-demo-all",
    pricing: {
      normal: { amount: 1_200, currency: "USDC" },
      rejected: { amount: 240, currency: "USDC" },
      delayed: { amount: 960, currency: "USDC" },
    },
    assignmentMode: "public",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript: "",
      documentVersion: "待上传",
      traceSeed: "P26B2",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-003-trial",
    projectId: "project-script-003",
    sequence: 0,
    kind: "trial",
    label: "试稿",
    trialScope: "第 1 集第 1–4 场，约 1,800–2,400 字",
    deliverables: "第 1 集第 1–4 场剧本正文 + 线索埋点清单",
    status: "ready_to_assign",
    pricing: {
      normal: { amount: 200, currency: "USDC" },
      rejected: { amount: 40, currency: "USDC" },
      delayed: { amount: 160, currency: "USDC" },
    },
    assignmentMode: "public",
    deliveryDeadline: "2026-08-04T10:00:00.000Z",
    maxRevisions: 1,
    revisionsUsed: 0,
    script: {
      fullScript: "试稿要求：以烛火坊命案现场开场，完成前四场并埋下双重线索。",
      documentVersion: "SCR-031-TRIAL-v1.0",
      uploadedAt: "2026-07-26T03:10:00.000Z",
      releasedAt: "2026-07-29T06:00:00.000Z",
      traceSeed: "P31T",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-003-batch-01",
    projectId: "project-script-003",
    sequence: 1,
    kind: "episode_batch",
    label: "第一阶段",
    episodeRange: { start: 1, end: 10 },
    status: "assigned",
    assignedCreatorId: "creator-demo-all",
    pricing: {
      normal: { amount: 1_250, currency: "USDC" },
      rejected: { amount: 250, currency: "USDC" },
      delayed: { amount: 1_000, currency: "USDC" },
    },
    assignmentMode: "invite",
    deliveryDeadline: "2026-08-20T10:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript: "",
      documentVersion: "待上传",
      traceSeed: "P31B1",
    },
    continuationDecision: "pending",
  },
  {
    id: "unit-script-003-batch-02",
    projectId: "project-script-003",
    sequence: 2,
    kind: "episode_batch",
    label: "第二阶段",
    episodeRange: { start: 11, end: 20 },
    deliverables: "第 11–20 集完整剧本（ZIP）+ 真相揭示结构图",
    status: "assigned",
    assignedCreatorId: "creator-demo-all",
    pricing: {
      normal: { amount: 1_350, currency: "USDC" },
      rejected: { amount: 270, currency: "USDC" },
      delayed: { amount: 1_080, currency: "USDC" },
    },
    assignmentMode: "public",
    deliveryDeadline: "2026-09-03T10:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    script: {
      fullScript: "",
      documentVersion: "待上传",
      traceSeed: "P31B2",
    },
    continuationDecision: "pending",
  },
] as const;

export const productionSubmissionVersions: readonly ProductionSubmissionVersion[] =
  [
    {
      id: "production-submission-trial-001-v1",
      projectId: "project-script-001",
      unitId: "unit-script-001-trial",
      creatorId: "creator-demo-all",
      version: 1,
      file: {
        name: "逆光而行_试稿_v1.zip",
        mimeType: "application/zip",
        sizeBytes: 2_184_210,
        sha256: "mock-script-trial-001-v1",
        scanResult: "clean",
      },
      note: "包含试稿正文、人物小传和创作说明。",
      status: "approved",
      submittedAt: "2026-07-18T08:42:00.000Z",
    },
    {
      id: "production-submission-batch-01-v1",
      projectId: "project-script-001",
      unitId: "unit-script-001-batch-01",
      creatorId: "creator-demo-all",
      version: 1,
      file: {
        name: "逆光而行_一卡_01-10集_v1.zip",
        mimeType: "application/zip",
        sizeBytes: 18_620_440,
        sha256: "mock-script-batch-001-v1",
        scanResult: "clean",
      },
      note: "第一阶段整体提交，ZIP 内按 01–10 集编号组织。",
      status: "under_review",
      submittedAt: "2026-07-28T08:20:00.000Z",
    },
  ] as const;

export const productionUnitReviews: readonly ProductionUnitReview[] = [
  {
    id: "production-review-trial-001",
    projectId: "project-script-001",
    unitId: "unit-script-001-trial",
    submissionVersionId: "production-submission-trial-001-v1",
    reviewerId: "staff-review-01",
    decision: "approved",
    structuredReasons: ["人物冲突建立清晰", "试稿范围和格式完整"],
    qualityScore: 4.7,
    decidedAt: "2026-07-19T08:50:00.000Z",
  },
] as const;

export const productionUnitBills: readonly ProductionUnitBill[] = [
  {
    id: "production-bill-trial-001",
    projectId: "project-script-001",
    unitId: "unit-script-001-trial",
    creatorId: "creator-demo-all",
    outcome: "approved",
    amount: { amount: 180, currency: "USDC" },
    status: "pending_effective",
    createdAt: "2026-07-19T08:50:00.000Z",
    updatedAt: "2026-07-19T08:50:00.000Z",
    availableAt: "2026-07-26T08:50:00.000Z",
  },
] as const;

export const onboardingApplications: readonly CreatorOnboardingApplication[] = [
  {
    id: "onboarding-creator-001",
    creatorId: "creator-001",
    status: "pending_review",
    statement: "曾参与短剧分集梗概与对白创作，申请加入剧本创作者任务池。",
    works: [
      {
        id: "portfolio-creator-001-01",
        title: "都市短剧《回声》节选",
        description: "本人独立完成的前三集剧本与人物设定，已对委托方信息脱敏。",
        file: {
          name: "历史作品_回声_节选.zip",
          mimeType: "application/zip",
          sizeBytes: 6_820_440,
          sha256: "mock-portfolio-creator-001-01",
          scanResult: "clean",
        },
        submittedAt: "2026-07-27T07:20:00.000Z",
      },
      {
        id: "portfolio-creator-001-02",
        title: "轻喜剧《合租指南》节选",
        description: "包含五集分集大纲、第一集正文与个人创作说明。",
        file: {
          name: "历史作品_合租指南_节选.zip",
          mimeType: "application/zip",
          sizeBytes: 4_240_112,
          sha256: "mock-portfolio-creator-001-02",
          scanResult: "clean",
        },
        submittedAt: "2026-07-27T07:22:00.000Z",
      },
    ],
    submittedAt: "2026-07-27T07:25:00.000Z",
  },
] as const;

export const tasks: readonly Task[] = [
  {
    id: "task-001",
    reference: "DSN-2607-108",
    title: "新中式香氛品牌发布短片",
    publicSummary: "为国际香氛品牌创作 45 秒竖屏短片视觉方案，强调东方留白。",
    fullScript:
      "镜头一：清晨薄雾掠过器物轮廓；镜头二：香材纹理与手部动作交替；镜头三：品牌字标在留白中出现。旁白与品牌名称仅供已领取创作者在线查看。",
    category: "original",
    taskType: "short_video",
    status: "assigned",
    reward: { amount: 1280, currency: "USDC" },
    applicationDeadline: "2026-07-29T08:00:00.000Z",
    deliveryDeadline: "2026-08-04T08:00:00.000Z",
    publishedAt: "2026-07-25T03:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 3,
    deliverableFormats: ["ZIP"],
    deliverables: ["45 秒成片", "关键帧 PDF", "字体与素材来源清单", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["画面安全区正确", "无未授权素材", "品牌字标使用准确"],
    terms: sharedTerms,
    assignmentMode: "invite",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-004",
    applicationCount: 0,
    invitationCount: 3,
    scriptAccess: {
      availableFrom: "2026-07-28T02:00:00.000Z",
      expiresAt: "2026-08-12T08:00:00.000Z",
      documentVersion: "SCRIPT-1.3",
      traceSeed: "Q7F2",
    },
    tags: ["香氛", "新中式", "竖屏"],
  },
  {
    id: "task-002",
    reference: "DSN-2607-112",
    title: "海外华人餐桌故事视觉海报",
    publicSummary: "围绕三代人餐桌记忆设计系列主视觉，用于线下文化展。",
    fullScript:
      "主线从一只旧瓷碗展开，串联广州、温哥华与墨尔本三个家庭片段。完整人物关系、展览标题与赞助方信息仅向最终执行者开放。",
    category: "original",
    taskType: "key_visual",
    status: "pending_selection",
    reward: { amount: 860, currency: "USDC" },
    applicationDeadline: "2026-07-28T14:00:00.000Z",
    deliveryDeadline: "2026-08-06T14:00:00.000Z",
    publishedAt: "2026-07-23T06:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 1,
    deliverableFormats: ["ZIP"],
    deliverables: ["A1 主视觉", "三张社媒裁切", "印刷说明", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["人物呈现尊重文化语境", "印刷色域符合规范", "素材来源可追溯"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    applicationCount: 3,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-28T14:00:00.000Z",
      expiresAt: "2026-08-14T14:00:00.000Z",
      documentVersion: "BRIEF-2.0",
      traceSeed: "M4K8",
    },
    tags: ["文化展", "海报", "印刷"],
  },
  {
    id: "task-003",
    reference: "DSN-2607-096",
    title: "智能茶具品牌动态标识",
    publicSummary: "将既有标识扩展为 6 秒动态片头，用于海外发布会。",
    fullScript:
      "动态从水波扩散开始，笔画依次显现并收束为品牌标识；不可改变注册字标比例。发布会代号与产品轮廓属于保密信息。",
    category: "adaptation",
    taskType: "brand_identity",
    status: "in_progress",
    reward: { amount: 720, currency: "USDC" },
    applicationDeadline: "2026-07-22T10:00:00.000Z",
    deliveryDeadline: "2026-08-01T10:00:00.000Z",
    publishedAt: "2026-07-18T02:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 3,
    deliverableFormats: ["ZIP"],
    deliverables: ["透明通道 MOV", "H.264 预览", "动效参数说明", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["标识比例不得变形", "首尾帧可无缝衔接", "不得使用生成式品牌字形"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-003",
    applicationCount: 5,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-22T12:00:00.000Z",
      expiresAt: "2026-08-08T10:00:00.000Z",
      documentVersion: "MOTION-1.1",
      traceSeed: "C2N9",
    },
    tags: ["动效", "品牌", "发布会"],
  },
  {
    id: "task-004",
    reference: "DSN-2607-083",
    title: "城市漫游短片分镜优化",
    publicSummary: "基于已确认脚本优化 30 镜分镜与节奏标注。",
    fullScript:
      "人物沿旧城电车线路行走，以车窗反射串联四个时间片段。不得新增品牌未授权地标；结尾保留两秒版权页。",
    category: "adaptation",
    taskType: "storyboard",
    status: "revision",
    reward: { amount: 640, currency: "USDC" },
    applicationDeadline: "2026-07-17T06:00:00.000Z",
    deliveryDeadline: "2026-07-30T06:00:00.000Z",
    publishedAt: "2026-07-12T01:00:00.000Z",
    maxRevisions: 3,
    revisionsUsed: 1,
    minimumRating: 1,
    deliverableFormats: ["ZIP"],
    deliverables: ["30 镜分镜 PDF", "镜头时长表", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["镜号连续", "景别与运镜明确", "返修点逐条回应"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-002",
    applicationCount: 4,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-18T06:00:00.000Z",
      expiresAt: "2026-08-03T06:00:00.000Z",
      documentVersion: "SCRIPT-2.4",
      traceSeed: "R6H1",
    },
    tags: ["分镜", "城市", "二创"],
  },
  {
    id: "task-005",
    reference: "DSN-2606-241",
    title: "节气礼盒全球版主视觉",
    publicSummary: "完成节气礼盒海外版主视觉与电商延展。",
    fullScript:
      "以夏至日影为核心构图，使用品牌提供的器物摄影，不得改变产品本体色彩。所有文字以最终多语言文案包为准。",
    category: "adaptation",
    taskType: "key_visual",
    status: "completed",
    reward: { amount: 1180, currency: "USDC" },
    applicationDeadline: "2026-06-17T08:00:00.000Z",
    deliveryDeadline: "2026-06-28T08:00:00.000Z",
    publishedAt: "2026-06-10T03:00:00.000Z",
    completedAt: "2026-07-06T12:20:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 4,
    deliverableFormats: ["ZIP"],
    deliverables: ["主视觉源文件", "五种电商尺寸", "授权素材清单", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["图层命名规范", "多语言安全区正确", "产品色差在范围内"],
    terms: sharedTerms,
    assignmentMode: "invite",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-004",
    applicationCount: 0,
    invitationCount: 1,
    scriptAccess: {
      availableFrom: "2026-06-18T08:00:00.000Z",
      expiresAt: "2026-07-13T08:00:00.000Z",
      documentVersion: "BRIEF-3.2",
      traceSeed: "P8V5",
    },
    tags: ["包装", "电商", "节气"],
  },
  {
    id: "task-006",
    reference: "DSN-2605-174",
    title: "旅行纪录片片头分镜",
    publicSummary: "为华人迁徙主题纪录片设计片头分镜。",
    fullScript:
      "片头由六封家书和海图坐标构成，人物姓名及信件正文不得外传。访问授权已在项目关闭后过期。",
    category: "original",
    taskType: "storyboard",
    status: "failed",
    reward: { amount: 940, currency: "USDC" },
    applicationDeadline: "2026-05-18T08:00:00.000Z",
    deliveryDeadline: "2026-06-01T08:00:00.000Z",
    publishedAt: "2026-05-11T08:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 1,
    minimumRating: 3,
    deliverableFormats: ["ZIP"],
    deliverables: ["片头分镜", "素材使用说明", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["隐私信息脱敏", "历史信息准确"],
    terms: sharedTerms,
    assignmentMode: "invite",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-003",
    applicationCount: 0,
    invitationCount: 2,
    scriptAccess: {
      availableFrom: "2026-05-19T08:00:00.000Z",
      expiresAt: "2026-06-05T08:00:00.000Z",
      documentVersion: "SCRIPT-0.9",
      traceSeed: "X3D7",
    },
    tags: ["纪录片", "片头", "过期案例"],
  },
  {
    id: "task-007",
    reference: "DSN-2607-061",
    title: "非遗木作人物短片",
    publicSummary: "为非遗木作人物故事制作 60 秒短片视觉包装。",
    fullScript:
      "人物在工坊完成榫卯结构，旁白引用采访原话。不得改写人物身份，不得将未发布工作照用于个人作品集。",
    category: "original",
    taskType: "short_video",
    status: "appealing",
    reward: { amount: 760, currency: "USDC" },
    applicationDeadline: "2026-07-05T09:00:00.000Z",
    deliveryDeadline: "2026-07-21T09:00:00.000Z",
    appealDeadline: "2026-07-30T09:00:00.000Z",
    publishedAt: "2026-06-29T03:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 2,
    minimumRating: 1,
    deliverableFormats: ["ZIP"],
    deliverables: ["60 秒成片", "字幕文件", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["采访原意准确", "字幕无错字", "素材授权完整"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-002",
    applicationCount: 2,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-06T09:00:00.000Z",
      expiresAt: "2026-08-02T09:00:00.000Z",
      documentVersion: "SCRIPT-1.0",
      traceSeed: "A9L4",
    },
    tags: ["非遗", "人物", "申诉案例"],
  },
  {
    id: "task-008",
    reference: "DSN-2607-101",
    title: "双语播客季封面系统",
    publicSummary: "为文化播客新一季制作封面系统和平台裁切规范。",
    fullScript:
      "本季主题为‘在两种语言之间’，八期嘉宾以抽象声纹区分。嘉宾名单在正式官宣前保密。",
    category: "original",
    taskType: "brand_identity",
    status: "under_review",
    reward: { amount: 580, currency: "USDC" },
    applicationDeadline: "2026-07-20T15:00:00.000Z",
    deliveryDeadline: "2026-07-27T15:00:00.000Z",
    appealDeadline: "2026-08-04T15:00:00.000Z",
    publishedAt: "2026-07-14T06:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: null,
    deliverableFormats: ["ZIP"],
    deliverables: ["季封面", "八期模板", "平台裁切规范", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["双语层级清晰", "小尺寸可辨识", "源文件结构规范"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-001",
    applicationCount: 6,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-21T15:00:00.000Z",
      expiresAt: "2026-08-07T15:00:00.000Z",
      documentVersion: "BRIEF-1.6",
      traceSeed: "B5T2",
    },
    tags: ["播客", "双语", "品牌系统"],
  },
  {
    id: "task-009",
    reference: "DSN-2607-126",
    title: "海外华人青年影像节动态预告",
    publicSummary: "为青年影像节制作 30 秒动态预告，定向邀请多位具备动态视觉经验的创作者。",
    fullScript:
      "以机场到达屏、旧家书和城市夜景为线索，串联三位青年创作者的迁徙片段。片名与嘉宾信息在官宣前保密。",
    category: "original",
    taskType: "short_video",
    status: "inviting",
    reward: { amount: 960, currency: "USDC" },
    applicationDeadline: "2026-07-31T12:00:00.000Z",
    deliveryDeadline: "2026-08-09T12:00:00.000Z",
    publishedAt: "2026-07-27T04:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 3,
    deliverableFormats: ["ZIP"],
    deliverables: ["30 秒动态预告", "无字幕版本", "关键帧与素材来源清单", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["节奏符合分镜", "人物素材授权清晰", "双语安全区正确"],
    terms: sharedTerms,
    assignmentMode: "invite",
    operatorId: "staff-ops-01",
    applicationCount: 0,
    invitationCount: 4,
    scriptAccess: {
      availableFrom: "2026-07-28T00:00:00.000Z",
      expiresAt: "2026-08-16T12:00:00.000Z",
      documentVersion: "SCRIPT-0.9",
      traceSeed: "M4R8",
    },
    tags: ["影像节", "动态视觉", "邀请场景"],
  },
  {
    id: "task-010",
    reference: "DSN-2607-129",
    title: "海外中文书店夏季阅读主视觉",
    publicSummary: "设计一套适配门店与社媒的夏季阅读活动主视觉，面向全球中文书店网络。",
    fullScript:
      "围绕‘在另一座城市读到故乡’构建视觉母题。合作书店名单、活动排期与未公开联名信息仅向领取者开放。",
    category: "adaptation",
    taskType: "key_visual",
    status: "accepting_applications",
    reward: { amount: 720, currency: "USDC" },
    applicationDeadline: "2026-08-02T10:00:00.000Z",
    deliveryDeadline: "2026-08-11T10:00:00.000Z",
    publishedAt: "2026-07-28T01:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 1,
    deliverableFormats: ["ZIP"],
    deliverables: ["主视觉母版", "门店海报", "三组社媒裁切", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["多地区语言层级清晰", "印刷与屏幕色彩规范完整", "素材来源可追溯"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    applicationCount: 1,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-08-03T10:00:00.000Z",
      expiresAt: "2026-08-18T10:00:00.000Z",
      documentVersion: "BRIEF-0.8",
      traceSeed: "R6K1",
    },
    tags: ["书店", "阅读", "主视觉"],
  },
  {
    id: "task-011",
    reference: "DSN-2607-132",
    title: "非遗漆器工艺纪录短片",
    publicSummary: "为非遗漆器工艺制作 90 秒纪录风格短片视觉方案，强调工艺质感。",
    fullScript:
      "以漆器胎体打磨、髹涂与描金三段工序为主线，穿插匠人口述字幕。片尾保留两秒工艺授权页。",
    category: "original",
    taskType: "short_video",
    status: "accepting_applications",
    reward: { amount: 1500, currency: "USDC" },
    applicationDeadline: "2026-08-04T08:00:00.000Z",
    deliveryDeadline: "2026-08-14T08:00:00.000Z",
    publishedAt: "2026-07-29T02:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 3,
    deliverableFormats: ["ZIP"],
    deliverables: ["90 秒成片", "字幕文件", "关键帧 PDF", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["工艺信息准确", "口述字幕无错字", "素材授权完整"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    applicationCount: 3,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-08-04T08:00:00.000Z",
      expiresAt: "2026-08-20T08:00:00.000Z",
      documentVersion: "SCRIPT-1.1",
      traceSeed: "L7Q2",
    },
    tags: ["非遗", "漆器", "纪录"],
  },
  {
    id: "task-012",
    reference: "DSN-2607-135",
    title: "绘本馆联名插画封面系列",
    publicSummary: "为海外中文绘本馆联名活动设计三册插画封面与展陈延展。",
    fullScript:
      "三册封面分别以山海、灯火与旧信为主题，需保持统一手绘语言。合作馆名单与档期在官宣前保密。",
    category: "original",
    taskType: "key_visual",
    status: "inviting",
    reward: { amount: 980, currency: "USDC" },
    applicationDeadline: "2026-08-03T10:00:00.000Z",
    deliveryDeadline: "2026-08-16T10:00:00.000Z",
    publishedAt: "2026-07-29T06:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 1,
    deliverableFormats: ["ZIP"],
    deliverables: ["三册封面源文件", "展陈海报", "社媒裁切", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["手绘语言统一", "书名信息准确", "印刷色域规范"],
    terms: sharedTerms,
    assignmentMode: "invite",
    operatorId: "staff-ops-01",
    applicationCount: 0,
    invitationCount: 3,
    scriptAccess: {
      availableFrom: "2026-07-30T06:00:00.000Z",
      expiresAt: "2026-08-20T10:00:00.000Z",
      documentVersion: "BRIEF-0.9",
      traceSeed: "M5K3",
    },
    tags: ["绘本", "插画", "联名"],
  },
  {
    id: "task-013",
    reference: "DSN-2607-118",
    title: "航海主题纪录片片头分镜",
    publicSummary: "为华人航海历史纪录片设计 40 镜片头分镜与节奏表。",
    fullScript:
      "片头由海图、罗盘与旧船票三个意象串联四个历史阶段，结尾收束为航程终点。",
    category: "original",
    taskType: "storyboard",
    status: "under_review",
    reward: { amount: 880, currency: "USDC" },
    applicationDeadline: "2026-07-24T08:00:00.000Z",
    deliveryDeadline: "2026-08-05T08:00:00.000Z",
    publishedAt: "2026-07-19T03:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 1,
    deliverableFormats: ["ZIP"],
    deliverables: ["40 镜分镜 PDF", "镜头时长表", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["镜号连续", "历史意象准确", "节奏标注完整"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-007",
    applicationCount: 2,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-25T08:00:00.000Z",
      expiresAt: "2026-08-10T08:00:00.000Z",
      documentVersion: "SCRIPT-1.0",
      traceSeed: "H6P9",
    },
    tags: ["纪录片", "航海", "片头"],
  },
  {
    id: "task-014",
    reference: "DSN-2607-120",
    title: "茶品牌节气动画系列",
    publicSummary: "为茶品牌制作立秋、白露两节气动画背景与转场规范。",
    fullScript:
      "以茶汤流动与节气元素构建统一动效语言；品牌字标比例不得改变。",
    category: "adaptation",
    taskType: "brand_identity",
    status: "under_review",
    reward: { amount: 760, currency: "USDC" },
    applicationDeadline: "2026-07-22T12:00:00.000Z",
    deliveryDeadline: "2026-08-01T12:00:00.000Z",
    publishedAt: "2026-07-17T06:00:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 0,
    minimumRating: 3,
    deliverableFormats: ["ZIP"],
    deliverables: ["两节气动画源文件", "H.264 预览", "动效参数说明", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["标识比例不得变形", "节气元素准确", "首尾帧衔接"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-009",
    applicationCount: 4,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-07-23T12:00:00.000Z",
      expiresAt: "2026-08-08T12:00:00.000Z",
      documentVersion: "MOTION-1.2",
      traceSeed: "C3N7",
    },
    tags: ["茶", "节气", "动画"],
  },
  {
    id: "task-015",
    reference: "DSN-2606-189",
    title: "城市声音地图 App 视觉系统",
    publicSummary: "为声音地图 App 设计品牌视觉系统与功能图标规范。",
    fullScript:
      "以声波与城市街区为母题，构建可在深浅两套主题下通用的视觉系统。",
    category: "original",
    taskType: "brand_identity",
    status: "completed",
    reward: { amount: 1350, currency: "USDC" },
    applicationDeadline: "2026-06-20T08:00:00.000Z",
    deliveryDeadline: "2026-07-05T08:00:00.000Z",
    publishedAt: "2026-06-13T02:00:00.000Z",
    completedAt: "2026-07-12T10:20:00.000Z",
    maxRevisions: 2,
    revisionsUsed: 1,
    minimumRating: 2,
    deliverableFormats: ["ZIP"],
    deliverables: ["品牌手册", "图标规范", "深浅主题资源", "最终提交单个 ZIP 压缩包"],
    reviewRequirements: ["主题切换一致", "图标网格规范", "无障碍对比度"],
    terms: sharedTerms,
    assignmentMode: "public",
    operatorId: "staff-ops-01",
    assignedCreatorId: "creator-007",
    applicationCount: 3,
    invitationCount: 0,
    scriptAccess: {
      availableFrom: "2026-06-21T08:00:00.000Z",
      expiresAt: "2026-07-10T08:00:00.000Z",
      documentVersion: "BRAND-2.1",
      traceSeed: "K8D4",
    },
    tags: ["App", "品牌系统", "图标"],
  },
];

export const invitations: readonly Invitation[] = [
  {
    id: "invite-009-demo-all",
    taskId: "task-009",
    creatorId: "creator-demo-all",
    status: "pending",
    invitedAt: "2026-07-28T01:05:00.000Z",
    expiresAt: "2026-07-31T01:05:00.000Z",
  },
  {
    id: "invite-009-a",
    taskId: "task-009",
    creatorId: "creator-003",
    status: "pending",
    invitedAt: "2026-07-28T01:05:00.000Z",
    expiresAt: "2026-07-31T01:05:00.000Z",
  },
  {
    id: "invite-009-b",
    taskId: "task-009",
    creatorId: "creator-004",
    status: "pending",
    invitedAt: "2026-07-28T01:05:00.000Z",
    expiresAt: "2026-07-31T01:05:00.000Z",
  },
  {
    id: "invite-009-c",
    taskId: "task-009",
    creatorId: "creator-005",
    status: "pending",
    invitedAt: "2026-07-28T01:05:00.000Z",
    expiresAt: "2026-07-31T01:05:00.000Z",
  },
  {
    id: "invite-001-a",
    taskId: "task-001",
    creatorId: "creator-003",
    status: "invalidated",
    invitedAt: "2026-07-27T01:00:00.000Z",
    expiresAt: "2026-07-29T01:00:00.000Z",
    invalidatedAt: "2026-07-28T02:00:00.018Z",
    invalidationReason: "claimed_by_another",
  },
  {
    id: "invite-001-b",
    taskId: "task-001",
    creatorId: "creator-004",
    status: "accepted",
    invitedAt: "2026-07-27T01:00:00.000Z",
    expiresAt: "2026-07-29T01:00:00.000Z",
    acceptedAt: "2026-07-28T02:00:00.018Z",
  },
  {
    id: "invite-001-c",
    taskId: "task-001",
    creatorId: "creator-005",
    status: "invalidated",
    invitedAt: "2026-07-27T01:00:00.000Z",
    expiresAt: "2026-07-29T01:00:00.000Z",
    invalidatedAt: "2026-07-28T02:00:00.018Z",
    invalidationReason: "claimed_by_another",
  },
  {
    id: "invite-005-a",
    taskId: "task-005",
    creatorId: "creator-004",
    status: "accepted",
    invitedAt: "2026-06-16T05:00:00.000Z",
    expiresAt: "2026-06-18T05:00:00.000Z",
    acceptedAt: "2026-06-17T16:22:00.000Z",
  },
  {
    id: "invite-006-a",
    taskId: "task-006",
    creatorId: "creator-003",
    status: "accepted",
    invitedAt: "2026-05-17T05:00:00.000Z",
    expiresAt: "2026-05-19T05:00:00.000Z",
    acceptedAt: "2026-05-18T11:10:00.000Z",
  },
  {
    id: "invite-006-b",
    taskId: "task-006",
    creatorId: "creator-004",
    status: "expired",
    invitedAt: "2026-05-17T05:00:00.000Z",
    expiresAt: "2026-05-19T05:00:00.000Z",
  },
  {
    id: "invite-012-demo-all",
    taskId: "task-012",
    creatorId: "creator-demo-all",
    status: "pending",
    invitedAt: "2026-07-29T06:10:00.000Z",
    expiresAt: "2026-08-01T06:10:00.000Z",
  },
  {
    id: "invite-012-a",
    taskId: "task-012",
    creatorId: "creator-007",
    status: "pending",
    invitedAt: "2026-07-29T06:10:00.000Z",
    expiresAt: "2026-08-01T06:10:00.000Z",
  },
  {
    id: "invite-012-b",
    taskId: "task-012",
    creatorId: "creator-009",
    status: "pending",
    invitedAt: "2026-07-29T06:10:00.000Z",
    expiresAt: "2026-08-01T06:10:00.000Z",
  },
];

export const applications: readonly Application[] = [
  {
    id: "application-010-a",
    taskId: "task-010",
    creatorId: "creator-003",
    status: "pending",
    statement: "有全球文化机构主视觉延展经验，可覆盖印刷与多平台裁切。",
    termsAcceptedAt: "2026-07-28T03:10:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-28T03:10:00.000Z",
  },
  {
    id: "application-002-a",
    taskId: "task-002",
    creatorId: "creator-002",
    status: "pending",
    statement: "有文化展印刷交付经验，可在两天内提交首轮构图。",
    termsAcceptedAt: "2026-07-25T10:20:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-25T10:20:00.000Z",
  },
  {
    id: "application-002-b",
    taskId: "task-002",
    creatorId: "creator-003",
    status: "pending",
    statement: "熟悉跨文化叙事与大型印刷物规范。",
    termsAcceptedAt: "2026-07-25T12:05:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-25T12:05:00.000Z",
  },
  {
    id: "application-002-c",
    taskId: "task-002",
    creatorId: "creator-004",
    status: "pending",
    statement: "可建立统一视觉母版并完成全套延展。",
    termsAcceptedAt: "2026-07-26T01:50:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-26T01:50:00.000Z",
  },
  {
    id: "application-003-selected",
    taskId: "task-003",
    creatorId: "creator-003",
    status: "selected",
    statement: "已完成多套品牌动态规范，可保证多格式交付。",
    termsAcceptedAt: "2026-07-20T06:30:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-20T06:30:00.000Z",
    selectedAt: "2026-07-22T11:35:00.000Z",
    decidedBy: "staff-ops-01",
  },
  {
    id: "application-003-not-selected",
    taskId: "task-003",
    creatorId: "creator-002",
    status: "not_selected",
    statement: "可完成基础动态标识。",
    termsAcceptedAt: "2026-07-20T07:05:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-20T07:05:00.000Z",
    selectedAt: "2026-07-22T11:35:00.000Z",
    decidedBy: "staff-ops-01",
  },
  {
    id: "application-004-selected",
    taskId: "task-004",
    creatorId: "creator-002",
    status: "selected",
    statement: "擅长节奏型分镜，会逐条标注运镜。",
    termsAcceptedAt: "2026-07-15T02:40:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-15T02:40:00.000Z",
    selectedAt: "2026-07-18T05:30:00.000Z",
    decidedBy: "staff-ops-01",
  },
  {
    id: "application-007-selected",
    taskId: "task-007",
    creatorId: "creator-002",
    status: "selected",
    statement: "有传统工艺题材经验。",
    termsAcceptedAt: "2026-07-03T13:10:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-03T13:10:00.000Z",
    selectedAt: "2026-07-06T08:45:00.000Z",
    decidedBy: "staff-ops-01",
  },
  {
    id: "application-008-selected",
    taskId: "task-008",
    creatorId: "creator-001",
    status: "selected",
    statement: "希望用声纹构建统一而克制的视觉语言。",
    termsAcceptedAt: "2026-07-18T09:30:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-18T09:30:00.000Z",
    selectedAt: "2026-07-21T14:12:00.000Z",
    decidedBy: "staff-ops-01",
  },
  {
    id: "application-011-a",
    taskId: "task-011",
    creatorId: "creator-007",
    status: "pending",
    statement: "有纪录短片与非遗题材视觉经验，可在一周内提交首轮方案。",
    termsAcceptedAt: "2026-07-29T03:40:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-29T03:40:00.000Z",
  },
  {
    id: "application-011-b",
    taskId: "task-011",
    creatorId: "creator-003",
    status: "pending",
    statement: "熟悉工艺纪录片的口述字幕与授权流程。",
    termsAcceptedAt: "2026-07-29T05:15:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-29T05:15:00.000Z",
  },
  {
    id: "application-011-c",
    taskId: "task-011",
    creatorId: "creator-009",
    status: "pending",
    statement: "可完成 90 秒成片与多格式交付，擅长纪实叙事节奏。",
    termsAcceptedAt: "2026-07-29T07:02:00.000Z",
    confidentialityAccepted: true,
    rightsTransferAccepted: true,
    appliedAt: "2026-07-29T07:02:00.000Z",
  },
];

export const submissionVersions: readonly SubmissionVersion[] = [
  {
    id: "submission-004-v1",
    taskId: "task-004",
    creatorId: "creator-002",
    version: 1,
    file: {
      name: "城市漫游分镜_v1.zip",
      mimeType: "application/zip",
      sizeBytes: 8_462_118,
      sha256: "mock-7c91b61e0e5d-v1",
      scanResult: "clean",
    },
    note: "首版 30 镜分镜及节奏表。",
    status: "revision_requested",
    submittedAt: "2026-07-25T05:42:00.000Z",
  },
  {
    id: "submission-005-v1",
    taskId: "task-005",
    creatorId: "creator-004",
    version: 1,
    file: {
      name: "节气礼盒全球版_交付.zip",
      mimeType: "application/zip",
      sizeBytes: 94_118_205,
      sha256: "mock-a817d8c95f34-v1",
      scanResult: "clean",
    },
    note: "最终源文件、裁切和授权清单。",
    status: "approved",
    submittedAt: "2026-06-27T20:12:00.000Z",
  },
  {
    id: "submission-007-v1",
    taskId: "task-007",
    creatorId: "creator-002",
    version: 1,
    file: {
      name: "木作人物短片_v1.zip",
      mimeType: "application/zip",
      sizeBytes: 71_225_430,
      sha256: "mock-83bca7c4df10-v1",
      scanResult: "clean",
    },
    note: "第一版成片。",
    status: "revision_requested",
    submittedAt: "2026-07-16T08:20:00.000Z",
  },
  {
    id: "submission-007-v2",
    taskId: "task-007",
    creatorId: "creator-002",
    version: 2,
    file: {
      name: "木作人物短片_v2.zip",
      mimeType: "application/zip",
      sizeBytes: 73_884_902,
      sha256: "mock-b6215e92d3a8-v2",
      scanResult: "clean",
    },
    note: "已调整字幕与采访段落；保留 v1 历史版本。",
    status: "rejected",
    submittedAt: "2026-07-20T07:55:00.000Z",
    supersedesVersionId: "submission-007-v1",
  },
  {
    id: "submission-008-v1",
    taskId: "task-008",
    creatorId: "creator-001",
    version: 1,
    file: {
      name: "播客季封面系统_v1.zip",
      mimeType: "application/zip",
      sizeBytes: 42_190_404,
      sha256: "mock-1653abc08c78-v1",
      scanResult: "clean",
    },
    note: "包含季封面、模板和平台裁切示例。",
    status: "under_review",
    submittedAt: "2026-07-27T13:44:00.000Z",
  },
  {
    id: "submission-013-v1",
    taskId: "task-013",
    creatorId: "creator-007",
    version: 1,
    file: {
      name: "航海片头分镜_v1.zip",
      mimeType: "application/zip",
      sizeBytes: 26 * 1024 * 1024,
      sha256: "sha256-4b6c9d0a...",
      scanResult: "clean",
    },
    note: "首版 40 镜分镜与节奏表，已按脚本章节分段标注。",
    status: "under_review",
    submittedAt: "2026-08-01T07:10:00.000Z",
  },
  {
    id: "submission-014-v1",
    taskId: "task-014",
    creatorId: "creator-009",
    version: 1,
    file: {
      name: "茶品牌节气动画_v1.zip",
      mimeType: "application/zip",
      sizeBytes: 64 * 1024 * 1024,
      sha256: "sha256-9f1a2b3c...",
      scanResult: "clean",
    },
    note: "包含立秋、白露两节气动画源文件与动效参数说明。",
    status: "under_review",
    submittedAt: "2026-07-31T06:40:00.000Z",
  },
  {
    id: "submission-015-v1",
    taskId: "task-015",
    creatorId: "creator-007",
    version: 1,
    file: {
      name: "声音地图App视觉系统_交付.zip",
      mimeType: "application/zip",
      sizeBytes: 52 * 1024 * 1024,
      sha256: "sha256-7d0c8e2f...",
      scanResult: "clean",
    },
    note: "最终品牌手册、图标规范与深浅两套主题资源。",
    status: "approved",
    submittedAt: "2026-07-04T09:30:00.000Z",
  },
];

export const reviews: readonly Review[] = [
  {
    id: "review-004-v1",
    taskId: "task-004",
    submissionVersionId: "submission-004-v1",
    reviewerId: "staff-review-01",
    decision: "revision",
    reasonCode: "STORYBOARD_CONTINUITY",
    structuredReasons: ["第 12–15 镜空间方向不连续", "第 24 镜缺少版权页时长标注"],
    revisionDeadline: "2026-07-30T06:00:00.000Z",
    decidedAt: "2026-07-26T04:30:00.000Z",
  },
  {
    id: "review-005-v1",
    taskId: "task-005",
    submissionVersionId: "submission-005-v1",
    reviewerId: "staff-review-01",
    decision: "approved",
    structuredReasons: ["交付格式完整", "视觉与品牌规范一致"],
    qualityScore: 4.9,
    decidedAt: "2026-06-28T10:05:00.000Z",
  },
  {
    id: "review-007-v1",
    taskId: "task-007",
    submissionVersionId: "submission-007-v1",
    reviewerId: "staff-review-01",
    decision: "revision",
    reasonCode: "SUBTITLE_ACCURACY",
    structuredReasons: ["三处采访字幕与原文不一致", "结尾授权署名缺失"],
    revisionDeadline: "2026-07-20T09:00:00.000Z",
    decidedAt: "2026-07-17T02:40:00.000Z",
  },
  {
    id: "review-007-v2",
    taskId: "task-007",
    submissionVersionId: "submission-007-v2",
    reviewerId: "staff-review-01",
    decision: "rejected",
    reasonCode: "REVISION_LIMIT_REACHED",
    structuredReasons: ["第二轮仍有关键采访原意偏差", "已达到最大返修次数"],
    decidedAt: "2026-07-22T05:15:00.000Z",
  },
  {
    id: "review-015-v1",
    taskId: "task-015",
    submissionVersionId: "submission-015-v1",
    reviewerId: "staff-review-01",
    decision: "approved",
    structuredReasons: ["主题切换一致", "图标网格规范完整", "无障碍对比度达标"],
    qualityScore: 4.6,
    decidedAt: "2026-07-06T08:40:00.000Z",
  },
];

export const appeals: readonly Appeal[] = [
  {
    id: "appeal-007-01",
    taskId: "task-007",
    creatorId: "creator-002",
    billId: "bill-007",
    status: "pending",
    reason: "申请复核第 42 秒采访字幕；创作者认为已按品牌方提供的修订文本更新。",
    submittedAt: "2026-07-24T08:35:00.000Z",
  },
];

export const wallets: readonly Wallet[] = [
  {
    id: "wallet-demo-all",
    creatorId: "creator-demo-all",
    network: "Polygon",
    address: "0xMOCKDEMOALL0000000000000000000000000001",
    maskedAddress: "0xMOCKD••••••••0001",
    verified: true,
    riskLevel: "low",
    mockVerification: true,
    addedAt: "2026-07-28T00:00:00.000Z",
  },
  {
    id: "wallet-004",
    creatorId: "creator-004",
    network: "Polygon",
    address: "0xMOCK0040000000000000000000000000000004",
    maskedAddress: "0xMOCK0••••••••0004",
    verified: true,
    riskLevel: "low",
    mockVerification: true,
    addedAt: "2026-01-05T06:20:00.000Z",
  },
  {
    id: "wallet-003",
    creatorId: "creator-003",
    network: "Arbitrum",
    address: "0xMOCK0030000000000000000000000000000003",
    maskedAddress: "0xMOCK0••••••••0003",
    verified: true,
    riskLevel: "low",
    mockVerification: true,
    addedAt: "2026-03-12T09:10:00.000Z",
  },
  {
    id: "wallet-005-risk",
    creatorId: "creator-005",
    network: "Ethereum",
    address: "0xMOCKRISK000000000000000000000000000005",
    maskedAddress: "0xMOCKR••••••••0005",
    verified: false,
    riskLevel: "blocked",
    mockVerification: true,
    addedAt: "2026-07-26T11:55:00.000Z",
  },
  {
    id: "wallet-007",
    creatorId: "creator-007",
    network: "Polygon",
    address: "0xMOCK0070000000000000000000000000000007",
    maskedAddress: "0xMOCK0••••••••0007",
    verified: true,
    riskLevel: "low",
    mockVerification: true,
    addedAt: "2026-04-18T03:00:00.000Z",
  },
  {
    id: "wallet-009",
    creatorId: "creator-009",
    network: "Arbitrum",
    address: "0xMOCK0090000000000000000000000000000009",
    maskedAddress: "0xMOCK0••••••••0009",
    verified: true,
    riskLevel: "low",
    mockVerification: true,
    addedAt: "2026-05-06T08:45:00.000Z",
  },
];

export const balances: readonly Balance[] = [
  {
    creatorId: "creator-demo-all",
    pending: 320,
    available: 8_880,
    frozen: 0,
    totalPaid: 28_600,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-001",
    pending: 580,
    available: 0,
    frozen: 0,
    totalPaid: 0,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-002",
    pending: 0,
    available: 126,
    frozen: 760,
    totalPaid: 1_420,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-003",
    pending: 0,
    available: 540,
    frozen: 0,
    totalPaid: 6_840,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-004",
    pending: 0,
    available: 2_340,
    frozen: 0,
    totalPaid: 18_660,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-005",
    pending: 0,
    available: 910,
    frozen: 300,
    totalPaid: 8_410,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-006",
    pending: 0,
    available: 0,
    frozen: 420,
    totalPaid: 2_105,
    currency: "USDC",
    updatedAt: "2026-07-28T04:00:00.000Z",
  },
  {
    creatorId: "creator-007",
    pending: 620,
    available: 1540,
    frozen: 0,
    totalPaid: 3420,
    currency: "USDC",
    updatedAt: "2026-08-01T04:00:00.000Z",
  },
  {
    creatorId: "creator-009",
    pending: 760,
    available: 0,
    frozen: 0,
    totalPaid: 0,
    currency: "USDC",
    updatedAt: "2026-07-31T04:00:00.000Z",
  },
];

export const bills: readonly Bill[] = [
  {
    id: "bill-005",
    taskId: "task-005",
    creatorId: "creator-004",
    amount: { amount: 1_180, currency: "USDC" },
    status: "arrived",
    availableAt: "2026-07-06T10:05:00.000Z",
    withdrawalId: "withdrawal-success-001",
    createdAt: "2026-06-28T10:05:00.000Z",
    updatedAt: "2026-07-10T09:16:00.000Z",
  },
  {
    id: "bill-007",
    taskId: "task-007",
    creatorId: "creator-002",
    amount: { amount: 760, currency: "USDC" },
    status: "risk_frozen",
    frozenReason: "申诉复核中，结算不得生效",
    createdAt: "2026-07-22T05:15:00.000Z",
    updatedAt: "2026-07-24T08:35:00.000Z",
  },
  {
    id: "bill-008",
    taskId: "task-008",
    creatorId: "creator-001",
    amount: { amount: 580, currency: "USDC" },
    status: "not_generated",
    createdAt: "2026-07-27T13:44:00.000Z",
    updatedAt: "2026-07-27T13:44:00.000Z",
  },
  {
    id: "bill-013",
    taskId: "task-013",
    creatorId: "creator-007",
    amount: { amount: 880, currency: "USDC" },
    status: "not_generated",
    createdAt: "2026-08-01T07:10:00.000Z",
    updatedAt: "2026-08-01T07:10:00.000Z",
  },
  {
    id: "bill-014",
    taskId: "task-014",
    creatorId: "creator-009",
    amount: { amount: 760, currency: "USDC" },
    status: "not_generated",
    createdAt: "2026-07-31T06:40:00.000Z",
    updatedAt: "2026-07-31T06:40:00.000Z",
  },
  {
    id: "bill-015",
    taskId: "task-015",
    creatorId: "creator-007",
    amount: { amount: 1350, currency: "USDC" },
    status: "arrived",
    availableAt: "2026-07-13T08:40:00.000Z",
    withdrawalId: "withdrawal-007-001",
    createdAt: "2026-07-06T08:40:00.000Z",
    updatedAt: "2026-07-16T10:10:00.000Z",
  },
];

export const withdrawals: readonly Withdrawal[] = [
  {
    id: "withdrawal-success-001",
    creatorId: "creator-004",
    walletId: "wallet-004",
    amount: { amount: 1_180, currency: "USDC" },
    mockFee: { amount: 1.24, currency: "USDC" },
    status: "arrived",
    idempotencyKey: "idem-creator004-20260708-001",
    compliance: {
      kyc: "passed",
      region: "allowed",
      walletRisk: "low",
      checkedAt: "2026-07-08T07:00:00.000Z",
      mock: true,
    },
    requestedAt: "2026-07-08T06:58:00.000Z",
    reviewedAt: "2026-07-08T08:20:00.000Z",
    submittedAt: "2026-07-08T08:23:00.000Z",
    completedAt: "2026-07-08T08:25:11.000Z",
    transactionHash: "0xmock_success_8be52d4a",
    processedCallbackIds: ["cb-success-001"],
    duplicateCallbackCount: 0,
  },
  {
    id: "withdrawal-callback-002",
    creatorId: "creator-003",
    walletId: "wallet-003",
    amount: { amount: 320, currency: "USDC" },
    mockFee: { amount: 0.88, currency: "USDC" },
    status: "arrived",
    idempotencyKey: "idem-creator003-20260721-002",
    compliance: {
      kyc: "passed",
      region: "allowed",
      walletRisk: "low",
      checkedAt: "2026-07-21T03:30:00.000Z",
      mock: true,
    },
    requestedAt: "2026-07-21T03:28:00.000Z",
    reviewedAt: "2026-07-21T04:02:00.000Z",
    submittedAt: "2026-07-21T04:05:00.000Z",
    completedAt: "2026-07-21T04:07:08.000Z",
    transactionHash: "0xmock_callback_5f7108aa",
    processedCallbackIds: ["cb-provider-7781"],
    duplicateCallbackCount: 1,
  },
  {
    id: "withdrawal-risk-003",
    creatorId: "creator-005",
    walletId: "wallet-005-risk",
    amount: { amount: 300, currency: "USDC" },
    mockFee: { amount: 2.8, currency: "USDC" },
    status: "risk_frozen",
    idempotencyKey: "idem-creator005-20260726-003",
    compliance: {
      kyc: "passed",
      region: "restricted",
      walletRisk: "blocked",
      checkedAt: "2026-07-26T12:02:00.000Z",
      mock: true,
    },
    requestedAt: "2026-07-26T12:00:00.000Z",
    reviewedAt: "2026-07-26T12:02:00.000Z",
    processedCallbackIds: [],
    duplicateCallbackCount: 0,
    failureReason: "模拟钱包风险检查命中高风险，提现已冻结",
  },
  {
    id: "withdrawal-007-001",
    creatorId: "creator-007",
    walletId: "wallet-007",
    amount: { amount: 1350, currency: "USDC" },
    mockFee: { amount: 1.6, currency: "USDC" },
    status: "arrived",
    idempotencyKey: "idem-creator007-20260714-001",
    compliance: {
      kyc: "passed",
      region: "allowed",
      walletRisk: "low",
      checkedAt: "2026-07-14T06:00:00.000Z",
      mock: true,
    },
    requestedAt: "2026-07-14T05:55:00.000Z",
    reviewedAt: "2026-07-14T07:20:00.000Z",
    submittedAt: "2026-07-14T07:24:00.000Z",
    completedAt: "2026-07-14T07:26:31.000Z",
    transactionHash: "0xmock_007_2e9f61ab",
    processedCallbackIds: ["cb-007-001"],
    duplicateCallbackCount: 0,
  },
];

export const riskEvents: readonly RiskEvent[] = [
  {
    id: "risk-wallet-001",
    type: "high_risk_wallet",
    severity: "critical",
    creatorId: "creator-005",
    walletId: "wallet-005-risk",
    status: "reviewing",
    summary: "Mock 钱包风险结果为 blocked，已阻止提现。",
    occurredAt: "2026-07-26T12:02:00.000Z",
  },
  {
    id: "risk-access-002",
    type: "script_access",
    severity: "warning",
    creatorId: "creator-003",
    taskId: "task-006",
    status: "resolved",
    summary: "剧本权限过期后的访问请求被拒绝，未返回正文。",
    conclusion: "访问控制按策略生效，无内容泄露证据。",
    occurredAt: "2026-07-28T01:18:00.000Z",
    resolvedAt: "2026-07-28T02:05:00.000Z",
  },
  {
    id: "risk-leak-003",
    type: "suspected_leak",
    severity: "critical",
    creatorId: "creator-006",
    status: "reviewing",
    summary: "动态水印追踪码与外部截图样本近似，账号已临时冻结。",
    occurredAt: "2026-07-20T01:10:00.000Z",
  },
  {
    id: "risk-login-004",
    type: "anomalous_login",
    severity: "warning",
    creatorId: "creator-002",
    status: "open",
    summary: "短时间内出现跨时区登录，等待用户确认。",
    occurredAt: "2026-07-27T22:12:00.000Z",
  },
  {
    id: "risk-permission-005",
    type: "unauthorized_action",
    severity: "warning",
    status: "resolved",
    summary: "内容审核角色尝试执行付款，被权限策略拒绝。",
    conclusion: "无资金状态变化，已生成审计记录。",
    occurredAt: "2026-07-27T08:42:00.000Z",
    resolvedAt: "2026-07-27T08:42:05.000Z",
  },
  {
    id: "risk-login-006",
    type: "anomalous_login",
    severity: "warning",
    creatorId: "creator-008",
    status: "open",
    summary: "新账号在德国注册后出现跨时区登录，等待身份验证。",
    occurredAt: "2026-07-30T21:10:00.000Z",
  },
  {
    id: "risk-leak-007",
    type: "suspected_leak",
    severity: "warning",
    creatorId: "creator-009",
    taskId: "task-014",
    status: "reviewing",
    summary: "剧本访问追踪码与外部样张存在相似度，正在复核。",
    occurredAt: "2026-07-31T09:05:00.000Z",
  },
];

export const auditLogs: readonly AuditLog[] = [
  {
    id: "audit-001",
    eventType: "task_published",
    actorId: "staff-ops-01",
    actorRole: "task_operator",
    taskId: "task-001",
    targetId: "task-001",
    summary: "发布定向邀请任务 DSN-2607-108。",
    occurredAt: "2026-07-25T03:00:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-task-001",
    mock: true,
  },
  {
    id: "audit-002",
    eventType: "script_viewed",
    actorId: "creator-004",
    actorRole: "creator",
    taskId: "task-001",
    creatorId: "creator-004",
    targetId: "SCRIPT-1.3",
    summary: "已授权创作者在线查看带水印剧本。",
    occurredAt: "2026-07-28T02:06:00.000Z",
    ipHint: "198.51.100.*",
    correlationId: "corr-script-001",
    mock: true,
  },
  {
    id: "audit-003",
    eventType: "review_decided",
    actorId: "staff-review-01",
    actorRole: "content_reviewer",
    taskId: "task-004",
    creatorId: "creator-002",
    targetId: "submission-004-v1",
    summary: "审核结论为返修，并设置新截止时间。",
    reason: "分镜空间连续性与版权页标注需调整",
    occurredAt: "2026-07-26T04:30:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-review-004",
    mock: true,
  },
  {
    id: "audit-004",
    eventType: "rating_change_requested",
    actorId: "staff-admin-01",
    actorRole: "super_admin",
    creatorId: "creator-006",
    targetId: "rating-approval-006",
    summary: "发起星级人工调整审批，尚未直接写入。",
    reason: "履约异常复核",
    occurredAt: "2026-07-20T01:12:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-rating-006",
    mock: true,
  },
  {
    id: "audit-005",
    eventType: "wallet_changed",
    actorId: "creator-005",
    actorRole: "creator",
    creatorId: "creator-005",
    targetId: "wallet-005-risk",
    summary: "添加模拟 Ethereum 钱包地址；未收集私钥或助记词。",
    occurredAt: "2026-07-26T11:55:00.000Z",
    ipHint: "192.0.2.*",
    correlationId: "corr-wallet-005",
    mock: true,
  },
  {
    id: "audit-006",
    eventType: "withdrawal_requested",
    actorId: "creator-004",
    actorRole: "creator",
    creatorId: "creator-004",
    targetId: "withdrawal-success-001",
    summary: "提交 1,180 USDC 模拟提现申请。",
    occurredAt: "2026-07-08T06:58:00.000Z",
    ipHint: "198.51.100.*",
    correlationId: "corr-withdrawal-001",
    mock: true,
  },
  {
    id: "audit-007",
    eventType: "withdrawal_submitted",
    actorId: "staff-finance-01",
    actorRole: "finance",
    creatorId: "creator-004",
    targetId: "withdrawal-success-001",
    summary: "二次确认后模拟发起链上交易。",
    occurredAt: "2026-07-08T08:23:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-withdrawal-001",
    mock: true,
  },
  {
    id: "audit-008",
    eventType: "withdrawal_callback",
    actorId: "mock-chain-service",
    actorRole: "super_admin",
    creatorId: "creator-003",
    targetId: "withdrawal-callback-002",
    summary: "重复回调 cb-provider-7781 被幂等忽略，未重复入账。",
    occurredAt: "2026-07-21T04:07:12.000Z",
    ipHint: "mock-service",
    correlationId: "corr-withdrawal-002",
    mock: true,
  },
  {
    id: "audit-009",
    eventType: "account_restricted",
    actorId: "staff-risk-01",
    actorRole: "risk_officer",
    creatorId: "creator-006",
    targetId: "creator-006",
    summary: "因疑似泄密事件临时冻结账号。",
    reason: "等待水印追踪复核",
    occurredAt: "2026-07-20T01:15:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-risk-006",
    mock: true,
  },
  {
    id: "audit-010",
    eventType: "permission_denied",
    actorId: "staff-review-01",
    actorRole: "content_reviewer",
    targetId: "withdrawal-success-001",
    summary: "内容审核尝试执行付款，权限校验拒绝。",
    reason: "角色不具备 settlement.pay 权限",
    occurredAt: "2026-07-27T08:42:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-denied-001",
    mock: true,
  },
  {
    id: "audit-011",
    eventType: "task_published",
    actorId: "staff-ops-01",
    actorRole: "task_operator",
    taskId: "task-011",
    targetId: "task-011",
    summary: "发布公开申请任务 DSN-2607-132。",
    occurredAt: "2026-07-29T02:00:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-task-011",
    mock: true,
  },
  {
    id: "audit-012",
    eventType: "script_viewed",
    actorId: "creator-009",
    actorRole: "creator",
    taskId: "task-014",
    creatorId: "creator-009",
    targetId: "MOTION-1.2",
    summary: "已授权创作者在线查看带水印剧本。",
    occurredAt: "2026-07-30T02:30:00.000Z",
    ipHint: "198.51.100.*",
    correlationId: "corr-script-014",
    mock: true,
  },
  {
    id: "audit-013",
    eventType: "withdrawal_submitted",
    actorId: "staff-finance-01",
    actorRole: "finance",
    creatorId: "creator-007",
    targetId: "withdrawal-007-001",
    summary: "二次确认后模拟发起链上交易。",
    occurredAt: "2026-07-14T07:24:00.000Z",
    ipHint: "203.0.113.*",
    correlationId: "corr-withdrawal-007",
    mock: true,
  },
];

export type DemoScenarioId =
  | "invite-race"
  | "public-selection"
  | "script-access-expired"
  | "revision-limit-appeal"
  | "withdrawal-success"
  | "duplicate-chain-callback"
  | "high-risk-wallet"
  | "permission-denied";

export interface DemoScenario {
  id: DemoScenarioId;
  title: string;
  area: "task" | "content" | "settlement" | "risk" | "permission";
  summary: string;
  entityRefs: readonly string[];
  expectedOutcome: string;
  mockControl: keyof MockServiceResults | "role";
}

export const demoScenarios: readonly DemoScenario[] = [
  {
    id: "invite-race",
    title: "多人邀请原子领取",
    area: "task",
    summary: "三名创作者几乎同时接受定向邀请。",
    entityRefs: ["task-001", "invite-001-a", "invite-001-b", "invite-001-c"],
    expectedOutcome: "creator-004 首先成功；其他邀请立即失效且不能覆盖执行者。",
    mockControl: "invitationRaceWinnerId",
  },
  {
    id: "public-selection",
    title: "公开申请唯一选人",
    area: "task",
    summary: "运营在三名合格申请者中选定一人。",
    entityRefs: [
      "task-002",
      "application-002-a",
      "application-002-b",
      "application-002-c",
    ],
    expectedOutcome: "仅一人进入已入选，其余申请同时进入未入选。",
    mockControl: "role",
  },
  {
    id: "script-access-expired",
    title: "剧本访问权限已过期",
    area: "content",
    summary: "原执行者在项目关闭后再次请求剧本正文。",
    entityRefs: ["task-006", "creator-003", "risk-access-002"],
    expectedOutcome: "显示无权限页，不返回任何剧本内容。",
    mockControl: "role",
  },
  {
    id: "revision-limit-appeal",
    title: "返修超限并申诉",
    area: "content",
    summary: "两次返修后被拒绝，创作者在有效期内发起唯一一次申诉。",
    entityRefs: ["task-007", "appeal-007-01", "bill-007"],
    expectedOutcome: "任务进入申诉中，账单冻结且不能转为可提现。",
    mockControl: "role",
  },
  {
    id: "withdrawal-success",
    title: "模拟提现成功",
    area: "settlement",
    summary: "KYC、地区和钱包风险 Mock 均通过，财务复核后模拟到账。",
    entityRefs: ["withdrawal-success-001", "wallet-004", "bill-005"],
    expectedOutcome: "展示模拟交易哈希与到账时间，不发生真实链上转账。",
    mockControl: "chain",
  },
  {
    id: "duplicate-chain-callback",
    title: "重复链上回调",
    area: "settlement",
    summary: "同一回调标识被模拟服务重复发送。",
    entityRefs: ["withdrawal-callback-002", "audit-008"],
    expectedOutcome: "第二次回调被幂等忽略，余额和累计到账不再变化。",
    mockControl: "chain",
  },
  {
    id: "high-risk-wallet",
    title: "高风险钱包拦截",
    area: "risk",
    summary: "钱包风险 Mock 返回 blocked，同时地区结果受限。",
    entityRefs: ["wallet-005-risk", "withdrawal-risk-003", "risk-wallet-001"],
    expectedOutcome: "提现冻结，财务不能发起模拟链上交易。",
    mockControl: "walletRisk",
  },
  {
    id: "permission-denied",
    title: "越权操作被拒绝",
    area: "permission",
    summary: "内容审核角色尝试执行付款。",
    entityRefs: ["staff-review-01", "withdrawal-success-001", "audit-010"],
    expectedOutcome: "权限判断返回拒绝，无资金变化并可在审计日志追溯。",
    mockControl: "role",
  },
];

export const mockData = {
  creators,
  staffUsers,
  creationProjects,
  productionUnits,
  productionSubmissionVersions,
  productionUnitReviews,
  productionUnitBills,
  onboardingApplications,
  tasks,
  invitations,
  applications,
  submissionVersions,
  reviews,
  appeals,
  wallets,
  balances,
  bills,
  withdrawals,
  riskEvents,
  auditLogs,
  demoScenarios,
  defaultMockServiceResults,
} as const;
