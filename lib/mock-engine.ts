/**
 * Immutable, deterministic state helpers for the front-end demo.
 *
 * These functions intentionally receive timestamps, identifiers and service
 * results as input. They do not call a chain, KYC provider, risk provider,
 * notification service or persistence layer.
 */

import {
  rolePermissions,
  type AccountStatus,
  type Appeal,
  type Application,
  type Balance,
  type Bill,
  type ComplianceSnapshot,
  type ContinuationDecision,
  type CreationProject,
  type Creator,
  type CreatorOnboardingApplication,
  type Invitation,
  type MockFile,
  type OnboardingReviewDecision,
  type Permission,
  type ProductionSettlementOutcome,
  type ProductionSubmissionVersion,
  type ProductionUnit,
  type ProductionUnitBill,
  type ProductionUnitReview,
  type Role,
  type SubmissionVersion,
  type Task,
  type Withdrawal,
  type WithdrawalStatus,
} from "./mock-data.ts";

export type EngineSuccess<T> = {
  ok: true;
  value: T;
  idempotent?: boolean;
  message?: string;
};

export type EngineFailure<C extends string = string> = {
  ok: false;
  code: C;
  message: string;
};

export type EngineResult<T, C extends string = string> =
  | EngineSuccess<T>
  | EngineFailure<C>;

const successful = <T>(
  value: T,
  options: Pick<EngineSuccess<T>, "idempotent" | "message"> = {},
): EngineSuccess<T> => ({ ok: true, value, ...options });

const failed = <C extends string>(
  code: C,
  message: string,
): EngineFailure<C> => ({ ok: false, code, message });

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}

export function checkRolePermission(
  role: Role,
  permission: Permission,
): EngineResult<{ role: Role; permission: Permission }, "PERMISSION_DENIED"> {
  if (!hasPermission(role, permission)) {
    return failed(
      "PERMISSION_DENIED",
      `角色无权执行 ${permission}；本次操作未产生任何状态变化。`,
    );
  }
  return successful({ role, permission });
}

export type InvitationClaimFailure =
  | "PERMISSION_DENIED"
  | "TASK_NOT_INVITE_ONLY"
  | "INVITATION_NOT_FOUND"
  | "INVITATION_OWNER_MISMATCH"
  | "INVITATION_EXPIRED"
  | "INVITATION_NOT_AVAILABLE"
  | "TASK_ALREADY_CLAIMED";

export interface InvitationClaimState {
  task: Task;
  invitations: readonly Invitation[];
  claimReceipt?: {
    taskId: string;
    invitationId: string;
    creatorId: string;
    claimedAt: string;
  };
}

export interface AcceptInvitationInput extends InvitationClaimState {
  invitationId: string;
  creatorId: string;
  now: string;
  role?: Role;
}

/**
 * Compare-and-set semantics for a multi-invite task. Pass the returned state to
 * every subsequent claim attempt; once a winner exists it can never be replaced.
 */
export function acceptInvitationAtomically(
  input: AcceptInvitationInput,
): EngineResult<InvitationClaimState, InvitationClaimFailure> {
  const role = input.role ?? "creator";
  if (!hasPermission(role, "invitation.accept")) {
    return failed("PERMISSION_DENIED", "当前角色不能接受任务邀请。");
  }
  if (input.task.assignmentMode !== "invite") {
    return failed("TASK_NOT_INVITE_ONLY", "该任务不是定向邀请任务。");
  }

  const invitation = input.invitations.find(
    (candidate) => candidate.id === input.invitationId,
  );
  if (!invitation || invitation.taskId !== input.task.id) {
    return failed("INVITATION_NOT_FOUND", "未找到对应任务邀请。");
  }
  if (invitation.creatorId !== input.creatorId) {
    return failed("INVITATION_OWNER_MISMATCH", "该邀请不属于当前创作者。");
  }

  const accepted = input.invitations.find(
    (candidate) =>
      candidate.taskId === input.task.id && candidate.status === "accepted",
  );
  const winnerId =
    input.claimReceipt?.creatorId ??
    input.task.assignedCreatorId ??
    accepted?.creatorId;
  if (winnerId) {
    if (winnerId === input.creatorId && invitation.status === "accepted") {
      return successful(
        {
          task: input.task,
          invitations: input.invitations,
          claimReceipt:
            input.claimReceipt ??
            (invitation.acceptedAt
              ? {
                  taskId: input.task.id,
                  invitationId: invitation.id,
                  creatorId: input.creatorId,
                  claimedAt: invitation.acceptedAt,
                }
              : undefined),
        },
        { idempotent: true, message: "邀请已由当前创作者领取。" },
      );
    }
    return failed(
      "TASK_ALREADY_CLAIMED",
      "任务已被其他创作者领取，当前邀请已失效。",
    );
  }

  if (new Date(input.now).getTime() >= new Date(invitation.expiresAt).getTime()) {
    return failed("INVITATION_EXPIRED", "邀请已过期。");
  }
  if (invitation.status !== "pending") {
    return failed("INVITATION_NOT_AVAILABLE", "当前邀请不可领取。");
  }

  const nextInvitations = input.invitations.map((candidate): Invitation => {
    if (candidate.taskId !== input.task.id) return candidate;
    if (candidate.id === invitation.id) {
      return {
        ...candidate,
        status: "accepted",
        acceptedAt: input.now,
      };
    }
    if (candidate.status === "pending") {
      return {
        ...candidate,
        status: "invalidated",
        invalidatedAt: input.now,
        invalidationReason: "claimed_by_another",
      };
    }
    return candidate;
  });

  return successful({
    task: {
      ...input.task,
      status: "assigned",
      assignedCreatorId: input.creatorId,
    },
    invitations: nextInvitations,
    claimReceipt: {
      taskId: input.task.id,
      invitationId: invitation.id,
      creatorId: input.creatorId,
      claimedAt: input.now,
    },
  });
}

export const claimInvitationAtomically = acceptInvitationAtomically;

export type InvitationExpiryFailure =
  | "TASK_NOT_INVITE_ONLY"
  | "TASK_ALREADY_CLAIMED"
  | "NO_INVITATIONS";

export interface ExpireInvitationPoolInput {
  task: Task;
  invitations: readonly Invitation[];
  now: string;
}

/**
 * Expires every elapsed pending invitation in one immutable pass. Once the
 * final invitation is no longer active, the task automatically becomes a
 * public application task. No notification or external scheduler is called.
 */
export function expireInvitationsAndOpenPublicPool(
  input: ExpireInvitationPoolInput,
): EngineResult<InvitationClaimState, InvitationExpiryFailure> {
  if (
    input.task.assignmentMode === "public" &&
    input.task.status === "accepting_applications"
  ) {
    return successful(
      { task: input.task, invitations: input.invitations },
      { idempotent: true, message: "任务已在公开任务池中。" },
    );
  }
  if (input.task.assignmentMode !== "invite") {
    return failed("TASK_NOT_INVITE_ONLY", "该任务不是定向邀请任务。");
  }
  if (
    input.task.assignedCreatorId ||
    input.invitations.some(
      (invitation) =>
        invitation.taskId === input.task.id && invitation.status === "accepted",
    )
  ) {
    return failed("TASK_ALREADY_CLAIMED", "任务已有领取人，不能转入公开任务池。");
  }

  const taskInvitations = input.invitations.filter(
    (invitation) => invitation.taskId === input.task.id,
  );
  if (!taskInvitations.length) {
    return failed("NO_INVITATIONS", "任务没有可处理的邀请记录。");
  }

  const nowMs = new Date(input.now).getTime();
  const nextInvitations = input.invitations.map((invitation): Invitation => {
    if (
      invitation.taskId === input.task.id &&
      invitation.status === "pending" &&
      nowMs >= new Date(invitation.expiresAt).getTime()
    ) {
      return { ...invitation, status: "expired" };
    }
    return invitation;
  });
  const stillActive = nextInvitations.some(
    (invitation) =>
      invitation.taskId === input.task.id && invitation.status === "pending",
  );
  if (stillActive) {
    return successful(
      { task: input.task, invitations: nextInvitations },
      { message: "仍有有效邀请，任务保持邀请中。" },
    );
  }

  return successful({
    task: {
      ...input.task,
      assignmentMode: "public",
      status: "accepting_applications",
    },
    invitations: nextInvitations,
  });
}

export interface AtomicInvitationLock extends InvitationClaimState {
  now: string;
  role?: Role;
}

/**
 * Compact test/demo facade: resolves the pending invitation from `userId` and
 * applies the same compare-and-set rule as `acceptInvitationAtomically`.
 */
export function acceptInvitationAtomic(
  lock: AtomicInvitationLock,
  userId: string,
): EngineResult<InvitationClaimState, InvitationClaimFailure> {
  const invitation = lock.invitations.find(
    (candidate) =>
      candidate.taskId === lock.task.id && candidate.creatorId === userId,
  );
  if (!invitation) {
    return failed("INVITATION_NOT_FOUND", "未找到当前用户的任务邀请。");
  }
  return acceptInvitationAtomically({
    ...lock,
    invitationId: invitation.id,
    creatorId: userId,
  });
}

export type PublicSelectionFailure =
  | "PERMISSION_DENIED"
  | "TASK_NOT_PUBLIC"
  | "TASK_ALREADY_ASSIGNED"
  | "APPLICATION_NOT_FOUND"
  | "APPLICATION_NOT_ELIGIBLE";

export interface PublicSelectionState {
  task: Task;
  applications: readonly Application[];
  selectedApplicationId?: string;
}

export interface SelectPublicApplicantInput extends PublicSelectionState {
  creatorId: string;
  operatorId: string;
  role: Role;
  now: string;
}

/**
 * Selects exactly one public applicant and marks every other pending applicant
 * as not selected. Repeating the same selection is safe and idempotent.
 */
export function selectPublicApplicant(
  input: SelectPublicApplicantInput,
): EngineResult<PublicSelectionState, PublicSelectionFailure> {
  if (!hasPermission(input.role, "application.select")) {
    return failed(
      "PERMISSION_DENIED",
      "仅任务运营或具备对应权限的管理员可以选定执行者。",
    );
  }
  if (input.task.assignmentMode !== "public") {
    return failed("TASK_NOT_PUBLIC", "该任务不是公开申请任务。");
  }

  const selected = input.applications.find(
    (application) =>
      application.taskId === input.task.id &&
      application.status === "selected",
  );
  const existingCreatorId =
    input.task.assignedCreatorId ?? selected?.creatorId;
  if (existingCreatorId) {
    if (existingCreatorId === input.creatorId) {
      return successful(
        {
          task: input.task,
          applications: input.applications,
          selectedApplicationId:
            input.selectedApplicationId ?? selected?.id,
        },
        { idempotent: true, message: "该申请者已经是任务执行者。" },
      );
    }
    return failed(
      "TASK_ALREADY_ASSIGNED",
      "任务已选定其他执行者，此操作不可覆盖原选择。",
    );
  }

  const candidate = input.applications.find(
    (application) =>
      application.taskId === input.task.id &&
      application.creatorId === input.creatorId,
  );
  if (!candidate) {
    return failed("APPLICATION_NOT_FOUND", "未找到该创作者的申请。");
  }
  if (
    candidate.status !== "pending" ||
    !candidate.confidentialityAccepted ||
    !candidate.rightsTransferAccepted
  ) {
    return failed(
      "APPLICATION_NOT_ELIGIBLE",
      "申请状态或必选条款确认不满足选人条件。",
    );
  }

  const nextApplications = input.applications.map(
    (application): Application => {
      if (application.taskId !== input.task.id) return application;
      if (application.id === candidate.id) {
        return {
          ...application,
          status: "selected",
          selectedAt: input.now,
          decidedBy: input.operatorId,
        };
      }
      if (application.status === "pending") {
        return {
          ...application,
          status: "not_selected",
          selectedAt: input.now,
          decidedBy: input.operatorId,
        };
      }
      return application;
    },
  );

  return successful({
    task: {
      ...input.task,
      status: "assigned",
      assignedCreatorId: input.creatorId,
    },
    applications: nextApplications,
    selectedApplicationId: candidate.id,
  });
}

export const selectApplicantOnce = selectPublicApplicant;

/**
 * Compact unique-assignment facade. The richer `selectPublicApplicant` function
 * should be used when application rows also need to be updated.
 */
export function selectApplicant(
  task: Task,
  userId: string,
  role: Role,
): EngineResult<
  Task,
  "PERMISSION_DENIED" | "TASK_NOT_PUBLIC" | "TASK_ALREADY_ASSIGNED"
> {
  if (!hasPermission(role, "application.select")) {
    return failed(
      "PERMISSION_DENIED",
      "仅任务运营或具备对应权限的管理员可以选定执行者。",
    );
  }
  if (task.assignmentMode !== "public") {
    return failed("TASK_NOT_PUBLIC", "该任务不是公开申请任务。");
  }
  if (task.assignedCreatorId) {
    if (task.assignedCreatorId === userId) {
      return successful(task, {
        idempotent: true,
        message: "该创作者已被选定。",
      });
    }
    return failed(
      "TASK_ALREADY_ASSIGNED",
      "任务已选定其他执行者，此操作不可覆盖原选择。",
    );
  }
  return successful({
    ...task,
    status: "assigned",
    assignedCreatorId: userId,
  });
}

export type ProductionSubmissionFailure =
  | "NOT_ASSIGNED_CREATOR"
  | "UNIT_NOT_SUBMITTABLE"
  | "REVISION_LIMIT_REACHED"
  | "INVALID_FILE_TYPE"
  | "DUPLICATE_FILE"
  | "FILE_SCAN_NOT_CLEAN";

export interface SubmitProductionUnitInput {
  unit: ProductionUnit;
  versions: readonly ProductionSubmissionVersion[];
  creatorId: string;
  file: MockFile;
  note: string;
  submittedAt: string;
  versionId?: string;
}

export interface ProductionSubmissionState {
  unit: ProductionUnit;
  versions: readonly ProductionSubmissionVersion[];
  appendedVersion: ProductionSubmissionVersion;
}

/**
 * A trial or ten-episode batch is submitted as one ZIP and receives one
 * immutable version timeline. Individual episodes are never separate
 * submissions.
 */
export function submitProductionUnitZip(
  input: SubmitProductionUnitInput,
): EngineResult<ProductionSubmissionState, ProductionSubmissionFailure> {
  if (input.unit.assignedCreatorId !== input.creatorId) {
    return failed(
      "NOT_ASSIGNED_CREATOR",
      "仅当前试稿或批次执行者可以提交作品。",
    );
  }
  const submittableStates: readonly ProductionUnit["status"][] = [
    "assigned",
    "in_progress",
    "revision",
    "delayed",
  ];
  if (!submittableStates.includes(input.unit.status)) {
    return failed(
      "UNIT_NOT_SUBMITTABLE",
      "当前试稿或批次状态不允许提交。",
    );
  }
  if (
    input.unit.status === "revision" &&
    input.unit.revisionsUsed >= input.unit.maxRevisions
  ) {
    return failed(
      "REVISION_LIMIT_REACHED",
      "该试稿或批次已达到最大返修次数，不能继续提交。",
    );
  }
  if (
    !/\.zip$/i.test(input.file.name) ||
    input.file.mimeType !== "application/zip"
  ) {
    return failed(
      "INVALID_FILE_TYPE",
      "每个试稿或十集批次必须整体提交一个 ZIP 压缩包。",
    );
  }
  if (input.file.scanResult !== "clean") {
    return failed(
      "FILE_SCAN_NOT_CLEAN",
      "Mock 文件扫描未通过，提交版本未创建。",
    );
  }
  const unitVersions = input.versions.filter(
    (version) => version.unitId === input.unit.id,
  );
  if (
    unitVersions.some(
      (version) => version.file.sha256 === input.file.sha256,
    )
  ) {
    return failed(
      "DUPLICATE_FILE",
      "检测到相同 ZIP 文件哈希，历史版本保持不变。",
    );
  }
  const latest = unitVersions.reduce<ProductionSubmissionVersion | undefined>(
    (current, candidate) =>
      !current || candidate.version > current.version ? candidate : current,
    undefined,
  );
  const nextVersion = (latest?.version ?? 0) + 1;
  const appendedVersion: ProductionSubmissionVersion = {
    id:
      input.versionId ??
      `${input.unit.id}-submission-v${String(nextVersion)}`,
    projectId: input.unit.projectId,
    unitId: input.unit.id,
    creatorId: input.creatorId,
    version: nextVersion,
    file: { ...input.file },
    note: input.note,
    status: "submitted",
    submittedAt: input.submittedAt,
    supersedesVersionId: latest?.id,
  };

  return successful({
    unit: {
      ...input.unit,
      status: "submitted",
      revisionsUsed:
        input.unit.status === "revision"
          ? input.unit.revisionsUsed + 1
          : input.unit.revisionsUsed,
    },
    versions: [...input.versions, appendedVersion],
    appendedVersion,
  });
}

export type ProductionReviewFailure =
  | "PERMISSION_DENIED"
  | "SUBMISSION_NOT_FOUND"
  | "SUBMISSION_UNIT_MISMATCH"
  | "UNIT_NOT_REVIEWABLE"
  | "REVISION_DEADLINE_REQUIRED"
  | "REVISION_LIMIT_REACHED";

export interface ReviewProductionUnitInput {
  unit: ProductionUnit;
  versions: readonly ProductionSubmissionVersion[];
  reviews: readonly ProductionUnitReview[];
  submissionVersionId: string;
  reviewerId: string;
  role: Role;
  decision: ProductionUnitReview["decision"];
  structuredReasons: readonly string[];
  qualityScore?: number;
  revisionDeadline?: string;
  decidedAt: string;
  reviewId?: string;
}

export interface ProductionReviewState {
  unit: ProductionUnit;
  reviews: readonly ProductionUnitReview[];
  review: ProductionUnitReview;
}

/**
 * Reviewers only determine quality. The continuation/reassignment decision is
 * intentionally handled by `decideProductionContinuation`.
 */
export function reviewProductionUnitSubmission(
  input: ReviewProductionUnitInput,
): EngineResult<ProductionReviewState, ProductionReviewFailure> {
  if (!hasPermission(input.role, "review.decide")) {
    return failed(
      "PERMISSION_DENIED",
      "仅内容审核角色可以给出试稿或批次质量结论。",
    );
  }
  const submission = input.versions.find(
    (version) => version.id === input.submissionVersionId,
  );
  if (!submission) {
    return failed("SUBMISSION_NOT_FOUND", "未找到待审核 ZIP 版本。");
  }
  if (
    submission.unitId !== input.unit.id ||
    submission.projectId !== input.unit.projectId
  ) {
    return failed(
      "SUBMISSION_UNIT_MISMATCH",
      "提交版本不属于当前项目批次。",
    );
  }
  if (
    input.unit.status !== "submitted" &&
    input.unit.status !== "under_review"
  ) {
    return failed(
      "UNIT_NOT_REVIEWABLE",
      "当前试稿或批次状态不允许提交审核结论。",
    );
  }
  if (input.decision === "revision" && !input.revisionDeadline) {
    return failed(
      "REVISION_DEADLINE_REQUIRED",
      "返修必须填写新的截止时间。",
    );
  }
  if (
    input.decision === "revision" &&
    input.unit.revisionsUsed >= input.unit.maxRevisions
  ) {
    return failed(
      "REVISION_LIMIT_REACHED",
      "已达到最大返修次数，不能再次要求返修。",
    );
  }

  const review: ProductionUnitReview = {
    id:
      input.reviewId ??
      `${input.unit.id}-review-${String(input.reviews.length + 1)}`,
    projectId: input.unit.projectId,
    unitId: input.unit.id,
    submissionVersionId: input.submissionVersionId,
    reviewerId: input.reviewerId,
    decision: input.decision,
    structuredReasons: [...input.structuredReasons],
    qualityScore: input.qualityScore,
    revisionDeadline: input.revisionDeadline,
    decidedAt: input.decidedAt,
  };
  const statusByDecision: Record<
    ProductionUnitReview["decision"],
    ProductionUnit["status"]
  > = {
    approved: "approved",
    revision: "revision",
    rejected: "rejected",
  };

  return successful({
    unit: {
      ...input.unit,
      status: statusByDecision[input.decision],
      deliveryDeadline:
        input.decision === "revision"
          ? input.revisionDeadline
          : input.unit.deliveryDeadline,
    },
    reviews: [...input.reviews, review],
    review,
  });
}

export type ProductionSettlementFailure =
  | "UNIT_NOT_FINAL"
  | "CREATOR_NOT_ASSIGNED"
  | "SETTLEMENT_OUTCOME_MISMATCH";

export interface SettleProductionUnitInput {
  unit: ProductionUnit;
  bills: readonly ProductionUnitBill[];
  outcome: ProductionSettlementOutcome;
  createdAt: string;
  billId?: string;
  availableAt?: string;
}

export interface ProductionSettlementState {
  unit: ProductionUnit;
  bills: readonly ProductionUnitBill[];
  bill: ProductionUnitBill;
}

/**
 * Generates one immutable settlement record for one trial/batch. A later
 * continuation, reassignment or project termination cannot change this bill.
 */
export function settleProductionUnit(
  input: SettleProductionUnitInput,
): EngineResult<ProductionSettlementState, ProductionSettlementFailure> {
  const existing = input.bills.find((bill) => bill.unitId === input.unit.id);
  if (existing) {
    return successful(
      {
        unit: input.unit,
        bills: input.bills,
        bill: existing,
      },
      {
        idempotent: true,
        message: "该试稿或批次已生成结算记录，重复操作不会改价。",
      },
    );
  }
  if (!input.unit.assignedCreatorId) {
    return failed(
      "CREATOR_NOT_ASSIGNED",
      "试稿或批次尚未分配执行者，不能生成结算。",
    );
  }
  const finalStates: readonly ProductionUnit["status"][] = [
    "approved",
    "rejected",
    "delayed",
    "completed",
  ];
  if (!finalStates.includes(input.unit.status)) {
    return failed(
      "UNIT_NOT_FINAL",
      "只有已审核完成或确认延期的试稿/批次可以结算。",
    );
  }
  if (
    (input.outcome === "approved" &&
      input.unit.status !== "approved" &&
      input.unit.status !== "completed") ||
    (input.outcome === "rejected" && input.unit.status !== "rejected") ||
    (input.outcome === "delayed" && input.unit.status !== "delayed")
  ) {
    return failed(
      "SETTLEMENT_OUTCOME_MISMATCH",
      "结算价格类型与当前批次结果不一致。",
    );
  }
  const amountByOutcome: Record<
    ProductionSettlementOutcome,
    ProductionUnit["pricing"][keyof ProductionUnit["pricing"]]
  > = {
    approved: input.unit.pricing.normal,
    rejected: input.unit.pricing.rejected,
    delayed: input.unit.pricing.delayed,
  };
  const bill: ProductionUnitBill = {
    id: input.billId ?? `${input.unit.id}-bill`,
    projectId: input.unit.projectId,
    unitId: input.unit.id,
    creatorId: input.unit.assignedCreatorId,
    outcome: input.outcome,
    amount: { ...amountByOutcome[input.outcome] },
    status: "pending_effective",
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
    availableAt: input.availableAt,
  };

  return successful({
    unit: { ...input.unit, status: "completed" },
    bills: [...input.bills, bill],
    bill,
  });
}

export type ProductionContinuationFailure =
  | "PERMISSION_DENIED"
  | "CURRENT_UNIT_NOT_FOUND"
  | "CURRENT_UNIT_NOT_REVIEWED"
  | "NO_ASSIGNED_CREATOR"
  | "NO_NEXT_UNIT"
  | "REPLACEMENT_REQUIRED"
  | "REPLACEMENT_MUST_DIFFER"
  | "DECISION_ALREADY_FINAL";

export interface DecideProductionContinuationInput {
  project: CreationProject;
  units: readonly ProductionUnit[];
  currentUnitId: string;
  decision: Exclude<ContinuationDecision, "pending">;
  operatorId: string;
  role: Role;
  decidedAt: string;
  replacementCreatorId?: string;
  terminationReason?: string;
}

export interface ProductionContinuationState {
  project: CreationProject;
  units: readonly ProductionUnit[];
  currentUnit: ProductionUnit;
  nextUnit?: ProductionUnit;
}

/**
 * Operations makes the business decision after quality review. Reassignment or
 * termination immediately revokes every script body previously available to
 * the outgoing creator, while immutable submissions, reviews and bills remain.
 */
export function decideProductionContinuation(
  input: DecideProductionContinuationInput,
): EngineResult<ProductionContinuationState, ProductionContinuationFailure> {
  if (!hasPermission(input.role, "task.edit")) {
    return failed(
      "PERMISSION_DENIED",
      "仅任务运营可以决定原作者续作、换人或终止项目。",
    );
  }
  const currentIndex = input.units.findIndex(
    (unit) =>
      unit.id === input.currentUnitId && unit.projectId === input.project.id,
  );
  if (currentIndex < 0) {
    return failed(
      "CURRENT_UNIT_NOT_FOUND",
      "未找到当前项目的试稿或生产批次。",
    );
  }
  const current = input.units[currentIndex];
  const reviewedStates: readonly ProductionUnit["status"][] = [
    "approved",
    "rejected",
    "completed",
  ];
  if (!reviewedStates.includes(current.status)) {
    return failed(
      "CURRENT_UNIT_NOT_REVIEWED",
      "必须先形成质量审核结论，运营才能决定后续制作。",
    );
  }
  if (current.continuationDecision !== "pending") {
    return failed(
      "DECISION_ALREADY_FINAL",
      "该阶段已完成后续制作决策，不能重复覆盖。",
    );
  }
  if (!current.assignedCreatorId) {
    return failed(
      "NO_ASSIGNED_CREATOR",
      "当前阶段没有执行者，无法作出续作或换人决定。",
    );
  }
  const projectUnits = input.units
    .filter((unit) => unit.projectId === input.project.id)
    .sort((left, right) => left.sequence - right.sequence);
  const next = projectUnits.find((unit) => unit.sequence > current.sequence);
  if (
    input.decision !== "terminate_project" &&
    !next
  ) {
    return failed("NO_NEXT_UNIT", "项目已没有待制作的后续批次。");
  }
  if (input.decision === "reassign" && !input.replacementCreatorId) {
    return failed(
      "REPLACEMENT_REQUIRED",
      "决定换人后，任务运营必须选择新的执行者。",
    );
  }
  if (
    input.decision === "reassign" &&
    input.replacementCreatorId === current.assignedCreatorId
  ) {
    return failed(
      "REPLACEMENT_MUST_DIFFER",
      "换人时必须选择与原执行者不同的创作者。",
    );
  }

  const shouldRevoke =
    input.decision === "reassign" ||
    input.decision === "terminate_project";
  const outgoingCreatorId = current.assignedCreatorId;
  const nextUnits = input.units.map((unit) => {
    let updated = unit;
    if (
      shouldRevoke &&
      unit.projectId === input.project.id &&
      unit.assignedCreatorId === outgoingCreatorId
    ) {
      updated = {
        ...updated,
        scriptAccessRevokedAt: input.decidedAt,
        scriptAccessRevocationReason:
          input.decision === "reassign"
            ? "reassigned"
            : "project_terminated",
      };
    }
    if (unit.id === current.id) {
      updated = {
        ...updated,
        continuationDecision: input.decision,
        continuationDecidedAt: input.decidedAt,
        continuationDecidedBy: input.operatorId,
      };
    }
    if (next && unit.id === next.id && input.decision !== "terminate_project") {
      updated = {
        ...updated,
        status: "assigned",
        assignedCreatorId:
          input.decision === "continue_same_creator"
            ? outgoingCreatorId
            : input.replacementCreatorId,
        script: {
          ...updated.script,
          releasedAt: input.decidedAt,
        },
        scriptAccessRevokedAt: undefined,
        scriptAccessRevocationReason: undefined,
      };
    }
    return updated;
  });
  const nextCurrent = nextUnits.find((unit) => unit.id === current.id)!;
  const nextProductionUnit =
    next && input.decision !== "terminate_project"
      ? nextUnits.find((unit) => unit.id === next.id)
      : undefined;
  const project: CreationProject =
    input.decision === "terminate_project"
      ? {
          ...input.project,
          status: "terminated",
          currentUnitId: current.id,
          updatedAt: input.decidedAt,
          terminatedAt: input.decidedAt,
          terminationReason:
            input.terminationReason ?? "运营根据当前阶段审核结果终止项目。",
        }
      : {
          ...input.project,
          status: "active",
          currentUnitId: next?.id,
          updatedAt: input.decidedAt,
        };

  return successful({
    project,
    units: nextUnits,
    currentUnit: nextCurrent,
    nextUnit: nextProductionUnit,
  });
}

export type ProductionScriptAccessDenial =
  | "PERMISSION_DENIED"
  | "NOT_ASSIGNED_CREATOR"
  | "ONBOARDING_NOT_APPROVED"
  | "ACCOUNT_FROZEN"
  | "ACCOUNT_RESTRICTED"
  | "SCRIPT_NOT_RELEASED"
  | "ACCESS_REVOKED"
  | "ACCESS_EXPIRED"
  | "SCRIPT_NOT_UPLOADED";

export type ProductionScriptAccessResult =
  | {
      allowed: true;
      projectId: string;
      unitId: string;
      documentVersion: string;
      watermark: string;
      protections: {
        download: false;
        print: false;
        conventionalCopy: false;
        screenshotProof: false;
      };
    }
  | {
      allowed: false;
      reason: ProductionScriptAccessDenial;
      message: string;
    };

export function canAccessProductionUnitScript(input: {
  unit: ProductionUnit;
  creator: Creator;
  now: string;
  trackingCode: string;
  role?: Role;
}): ProductionScriptAccessResult {
  const role = input.role ?? "creator";
  if (!hasPermission(role, "script.view")) {
    return {
      allowed: false,
      reason: "PERMISSION_DENIED",
      message: "当前角色没有剧本查看权限。",
    };
  }
  if (input.unit.assignedCreatorId !== input.creator.id) {
    return {
      allowed: false,
      reason: "NOT_ASSIGNED_CREATOR",
      message: "仅当前批次执行者可以在线查看剧本。",
    };
  }
  if (
    input.creator.onboardingStatus &&
    input.creator.onboardingStatus !== "approved"
  ) {
    return {
      allowed: false,
      reason: "ONBOARDING_NOT_APPROVED",
      message: "新人入驻作品尚未审核通过，不能查看制作剧本。",
    };
  }
  if (input.creator.accountStatus === "frozen") {
    return {
      allowed: false,
      reason: "ACCOUNT_FROZEN",
      message: "账号已冻结，剧本访问权限已撤销。",
    };
  }
  if (
    input.creator.accountStatus === "orders_restricted" ||
    input.creator.accountStatus === "manual_review" ||
    input.creator.accountStatus === "closed"
  ) {
    return {
      allowed: false,
      reason: "ACCOUNT_RESTRICTED",
      message: "账号当前受限，无法访问剧本。",
    };
  }
  if (input.unit.scriptAccessRevokedAt) {
    return {
      allowed: false,
      reason: "ACCESS_REVOKED",
      message: "项目已换人或终止，原执行者的全部剧本正文权限已收回。",
    };
  }
  if (!input.unit.script.fullScript || !input.unit.script.uploadedAt) {
    return {
      allowed: false,
      reason: "SCRIPT_NOT_UPLOADED",
      message: "该批次剧本尚未上传。",
    };
  }
  if (
    !input.unit.script.releasedAt ||
    new Date(input.now).getTime() <
      new Date(input.unit.script.releasedAt).getTime()
  ) {
    return {
      allowed: false,
      reason: "SCRIPT_NOT_RELEASED",
      message: "该批次剧本尚未向执行者开放。",
    };
  }
  if (
    input.unit.script.accessExpiresAt &&
    new Date(input.now).getTime() >=
      new Date(input.unit.script.accessExpiresAt).getTime()
  ) {
    return {
      allowed: false,
      reason: "ACCESS_EXPIRED",
      message: "该批次剧本访问期限已结束。",
    };
  }

  return {
    allowed: true,
    projectId: input.unit.projectId,
    unitId: input.unit.id,
    documentVersion: input.unit.script.documentVersion,
    watermark: buildDynamicWatermark({
      userCode: input.creator.userCode,
      now: input.now,
      trackingCode: `${input.unit.script.traceSeed}-${input.trackingCode}`,
    }),
    protections: {
      download: false,
      print: false,
      conventionalCopy: false,
      screenshotProof: false,
    },
  };
}

export type OnboardingSubmissionFailure =
  | "CREATOR_MISMATCH"
  | "INVALID_WORK_COUNT"
  | "INVALID_FILE_TYPE"
  | "DUPLICATE_FILE"
  | "FILE_SCAN_NOT_CLEAN";

export type ProductionEligibilityFailure =
  | "ONBOARDING_NOT_APPROVED"
  | "ACCOUNT_RESTRICTED"
  | "KYC_NOT_PASSED"
  | "REGION_RESTRICTED";

/**
 * Legacy creators without an onboarding status are treated as already
 * admitted. Newly registered creators must explicitly reach `approved`.
 */
export function checkProductionEligibility(
  creator: Creator,
): EngineResult<Creator, ProductionEligibilityFailure> {
  if (
    creator.onboardingStatus &&
    creator.onboardingStatus !== "approved"
  ) {
    return failed(
      "ONBOARDING_NOT_APPROVED",
      "新人入驻作品尚未通过内容审核，暂不能申请或领取制作任务。",
    );
  }
  if (creator.accountStatus !== "normal") {
    return failed(
      "ACCOUNT_RESTRICTED",
      "账号当前不是正常状态，暂不能申请或领取制作任务。",
    );
  }
  if (creator.kycStatus !== "passed") {
    return failed(
      "KYC_NOT_PASSED",
      "身份验证 Mock 尚未通过，暂不能申请或领取制作任务。",
    );
  }
  if (!creator.regionEligible) {
    return failed(
      "REGION_RESTRICTED",
      "当前地区合规结果不允许申请或领取制作任务。",
    );
  }
  return successful(creator);
}

export function submitOnboardingApplication(input: {
  application: CreatorOnboardingApplication;
  creator: Creator;
  submittedAt: string;
}): EngineResult<
  {
    application: CreatorOnboardingApplication;
    creator: Creator;
  },
  OnboardingSubmissionFailure
> {
  if (input.application.creatorId !== input.creator.id) {
    return failed(
      "CREATOR_MISMATCH",
      "入驻申请与当前创作者账号不匹配。",
    );
  }
  if (
    input.application.works.length < 1 ||
    input.application.works.length > 3
  ) {
    return failed(
      "INVALID_WORK_COUNT",
      "新人入驻必须提交 1–3 个历史创作作品。",
    );
  }
  const fileHashes = new Set<string>();
  for (const work of input.application.works) {
    if (
      !/\.zip$/i.test(work.file.name) ||
      work.file.mimeType !== "application/zip"
    ) {
      return failed(
        "INVALID_FILE_TYPE",
        "每个历史作品必须分别上传一个 ZIP 压缩包。",
      );
    }
    if (work.file.scanResult !== "clean") {
      return failed(
        "FILE_SCAN_NOT_CLEAN",
        "历史作品的 Mock 文件扫描未通过。",
      );
    }
    if (fileHashes.has(work.file.sha256)) {
      return failed(
        "DUPLICATE_FILE",
        "历史作品中存在重复的 ZIP 文件。",
      );
    }
    fileHashes.add(work.file.sha256);
  }
  return successful({
    application: {
      ...input.application,
      status: "pending_review",
      submittedAt: input.submittedAt,
      reviewerId: undefined,
      reviewReason: undefined,
      reviewedAt: undefined,
      resubmitAfter: undefined,
    },
    creator: {
      ...input.creator,
      onboardingStatus: "pending_review",
    },
  });
}

export type OnboardingReviewFailure =
  | "PERMISSION_DENIED"
  | "APPLICATION_NOT_REVIEWABLE"
  | "REASON_REQUIRED";

export function reviewOnboardingApplication(input: {
  application: CreatorOnboardingApplication;
  creator: Creator;
  reviewerId: string;
  role: Role;
  decision: OnboardingReviewDecision;
  reason?: string;
  reviewedAt: string;
  resubmitAfter?: string;
}): EngineResult<
  {
    application: CreatorOnboardingApplication;
    creator: Creator;
  },
  OnboardingReviewFailure
> {
  if (!hasPermission(input.role, "review.decide")) {
    return failed(
      "PERMISSION_DENIED",
      "仅内容审核人员可以审核新人入驻作品。",
    );
  }
  if (input.application.status !== "pending_review") {
    return failed(
      "APPLICATION_NOT_REVIEWABLE",
      "当前入驻申请不处于待审核状态。",
    );
  }
  if (
    input.decision !== "approved" &&
    !input.reason?.trim()
  ) {
    return failed(
      "REASON_REQUIRED",
      "要求补充材料或拒绝入驻时必须填写可理解的原因。",
    );
  }

  return successful({
    application: {
      ...input.application,
      status: input.decision,
      reviewerId: input.reviewerId,
      reviewReason: input.reason,
      reviewedAt: input.reviewedAt,
      resubmitAfter:
        input.decision === "rejected" ? input.resubmitAfter : undefined,
    },
    creator: {
      ...input.creator,
      onboardingStatus: input.decision,
    },
  });
}

export type ScriptAccessDenial =
  | "PERMISSION_DENIED"
  | "NOT_ASSIGNED_CREATOR"
  | "ACCOUNT_FROZEN"
  | "ACCOUNT_RESTRICTED"
  | "ACCESS_NOT_STARTED"
  | "ACCESS_EXPIRED"
  | "TASK_CONTENT_UNAVAILABLE";

export interface ScriptAccessGranted {
  allowed: true;
  taskId: string;
  documentVersion: string;
  expiresAt: string;
  watermark: string;
  protections: {
    download: false;
    print: false;
    conventionalCopy: false;
    screenshotProof: false;
  };
}

export interface ScriptAccessDenied {
  allowed: false;
  reason: ScriptAccessDenial;
  message: string;
}

const scriptReadableStates = new Set<Task["status"]>([
  "assigned",
  "in_progress",
  "submitted",
  "under_review",
  "revision",
  "approved",
  "appealing",
]);

export function buildDynamicWatermark(input: {
  userCode: string;
  now: string;
  trackingCode: string;
}): string {
  return `${input.userCode} · ${input.now} · ${input.trackingCode}`;
}

/**
 * Only the assigned, non-restricted creator can receive script access metadata.
 * The caller must check `allowed` before reading `task.fullScript`.
 */
export function canAccessScript(input: {
  task: Task;
  creator: Creator;
  now: string;
  trackingCode: string;
  role?: Role;
}): ScriptAccessGranted | ScriptAccessDenied {
  const role = input.role ?? "creator";
  if (!hasPermission(role, "script.view")) {
    return {
      allowed: false,
      reason: "PERMISSION_DENIED",
      message: "当前角色没有剧本查看权限。",
    };
  }
  if (input.task.assignedCreatorId !== input.creator.id) {
    return {
      allowed: false,
      reason: "NOT_ASSIGNED_CREATOR",
      message: "仅当前任务执行者可以在线查看剧本。",
    };
  }
  if (input.creator.accountStatus === "frozen") {
    return {
      allowed: false,
      reason: "ACCOUNT_FROZEN",
      message: "账号已冻结，剧本访问权限已撤销。",
    };
  }
  const restrictedStates: readonly AccountStatus[] = [
    "orders_restricted",
    "manual_review",
    "closed",
  ];
  if (restrictedStates.includes(input.creator.accountStatus)) {
    return {
      allowed: false,
      reason: "ACCOUNT_RESTRICTED",
      message: "账号当前受限，无法访问剧本。",
    };
  }
  const now = new Date(input.now).getTime();
  if (now < new Date(input.task.scriptAccess.availableFrom).getTime()) {
    return {
      allowed: false,
      reason: "ACCESS_NOT_STARTED",
      message: "剧本访问权限尚未生效。",
    };
  }
  if (now >= new Date(input.task.scriptAccess.expiresAt).getTime()) {
    return {
      allowed: false,
      reason: "ACCESS_EXPIRED",
      message: "剧本访问权限已过期，页面不会返回正文。",
    };
  }
  if (!scriptReadableStates.has(input.task.status)) {
    return {
      allowed: false,
      reason: "TASK_CONTENT_UNAVAILABLE",
      message: "当前任务状态不允许查看剧本。",
    };
  }

  return {
    allowed: true,
    taskId: input.task.id,
    documentVersion: input.task.scriptAccess.documentVersion,
    expiresAt: input.task.scriptAccess.expiresAt,
    watermark: buildDynamicWatermark({
      userCode: input.creator.userCode,
      now: input.now,
      trackingCode: `${input.task.scriptAccess.traceSeed}-${input.trackingCode}`,
    }),
    protections: {
      download: false,
      print: false,
      conventionalCopy: false,
      screenshotProof: false,
    },
  };
}

export const checkScriptAccess = canAccessScript;

export type AppendRevisionFailure =
  | "NOT_ASSIGNED_CREATOR"
  | "TASK_NOT_IN_REVISION"
  | "REVISION_LIMIT_REACHED"
  | "INVALID_FILE_TYPE"
  | "DUPLICATE_FILE"
  | "FILE_SCAN_NOT_CLEAN";

export interface AppendRevisionInput {
  task: Task;
  versions: readonly SubmissionVersion[];
  creatorId: string;
  file: MockFile;
  note: string;
  submittedAt: string;
  versionId?: string;
}

export interface RevisionState {
  task: Task;
  versions: readonly SubmissionVersion[];
  appendedVersion: SubmissionVersion;
}

/**
 * Appends a new immutable version. Existing array entries are never replaced,
 * and a repeated file hash is rejected as a duplicate submission.
 */
export function appendRevisionVersion(
  input: AppendRevisionInput,
): EngineResult<RevisionState, AppendRevisionFailure> {
  if (input.task.assignedCreatorId !== input.creatorId) {
    return failed(
      "NOT_ASSIGNED_CREATOR",
      "仅任务执行者可以提交返修版本。",
    );
  }
  if (input.task.status !== "revision") {
    return failed("TASK_NOT_IN_REVISION", "任务当前不处于返修状态。");
  }
  if (input.task.revisionsUsed >= input.task.maxRevisions) {
    return failed(
      "REVISION_LIMIT_REACHED",
      "已达到最大返修次数，不能继续上传返修版本。",
    );
  }
  if (
    !/\.zip$/i.test(input.file.name) ||
    input.file.mimeType !== "application/zip"
  ) {
    return failed(
      "INVALID_FILE_TYPE",
      "作品必须作为单个 ZIP 压缩包提交，版本未创建。",
    );
  }
  if (input.file.scanResult !== "clean") {
    return failed(
      "FILE_SCAN_NOT_CLEAN",
      "Mock 文件扫描未通过，版本未创建。",
    );
  }
  const taskVersions = input.versions.filter(
    (version) => version.taskId === input.task.id,
  );
  if (
    taskVersions.some(
      (version) => version.file.sha256 === input.file.sha256,
    )
  ) {
    return failed(
      "DUPLICATE_FILE",
      "检测到相同文件哈希；历史版本保持不变。",
    );
  }
  const latest = taskVersions.reduce<SubmissionVersion | undefined>(
    (current, candidate) =>
      !current || candidate.version > current.version ? candidate : current,
    undefined,
  );
  const nextVersionNumber = (latest?.version ?? 0) + 1;
  const appendedVersion: SubmissionVersion = {
    id:
      input.versionId ??
      `${input.task.id}-submission-v${String(nextVersionNumber)}`,
    taskId: input.task.id,
    creatorId: input.creatorId,
    version: nextVersionNumber,
    file: { ...input.file },
    note: input.note,
    status: "submitted",
    submittedAt: input.submittedAt,
    supersedesVersionId: latest?.id,
  };

  return successful({
    task: {
      ...input.task,
      status: "submitted",
      revisionsUsed: input.task.revisionsUsed + 1,
    },
    versions: [...input.versions, appendedVersion],
    appendedVersion,
  });
}

export const addRevisionVersion = appendRevisionVersion;

/**
 * Exact `(versions, input)` facade used by small state-transition tests.
 */
export function appendSubmissionVersion(
  versions: readonly SubmissionVersion[],
  input: Omit<AppendRevisionInput, "versions">,
): EngineResult<RevisionState, AppendRevisionFailure> {
  return appendRevisionVersion({ ...input, versions });
}

export type AppealFailure =
  | "NOT_ASSIGNED_CREATOR"
  | "APPEAL_NOT_ALLOWED"
  | "APPEAL_EXPIRED"
  | "APPEAL_ALREADY_EXISTS"
  | "BILL_TASK_MISMATCH";

export interface FileAppealInput {
  task: Task;
  bill: Bill;
  appeals: readonly Appeal[];
  creatorId: string;
  reason: string;
  now: string;
  appealId?: string;
}

export interface AppealState {
  task: Task;
  bill: Bill;
  appeals: readonly Appeal[];
  appeal: Appeal;
}

/**
 * Creates the creator's single appeal and atomically freezes settlement.
 */
export function fileAppealAndFreezeSettlement(
  input: FileAppealInput,
): EngineResult<AppealState, AppealFailure> {
  if (input.task.assignedCreatorId !== input.creatorId) {
    return failed("NOT_ASSIGNED_CREATOR", "仅任务执行者可以申诉。");
  }
  if (
    input.task.status !== "failed" &&
    input.task.status !== "revision" &&
    input.task.status !== "appealing"
  ) {
    return failed("APPEAL_NOT_ALLOWED", "当前任务状态不能发起申诉。");
  }
  if (input.task.revisionsUsed < input.task.maxRevisions) {
    return failed(
      "APPEAL_NOT_ALLOWED",
      "尚未达到返修上限，当前应继续返修流程。",
    );
  }
  if (
    input.task.appealDeadline &&
    new Date(input.now).getTime() >
      new Date(input.task.appealDeadline).getTime()
  ) {
    return failed("APPEAL_EXPIRED", "申诉有效期已结束。");
  }
  if (
    input.bill.taskId !== input.task.id ||
    input.bill.creatorId !== input.creatorId
  ) {
    return failed("BILL_TASK_MISMATCH", "账单与任务或创作者不匹配。");
  }
  const existing = input.appeals.find(
    (appeal) =>
      appeal.taskId === input.task.id &&
      appeal.creatorId === input.creatorId,
  );
  if (existing) {
    if (input.task.status === "appealing") {
      return successful(
        {
          task: input.task,
          bill: input.bill,
          appeals: input.appeals,
          appeal: existing,
        },
        { idempotent: true, message: "该任务已提交过申诉。" },
      );
    }
    return failed(
      "APPEAL_ALREADY_EXISTS",
      "每个任务仅允许创作者申诉一次。",
    );
  }

  const appeal: Appeal = {
    id: input.appealId ?? `${input.task.id}-appeal-01`,
    taskId: input.task.id,
    creatorId: input.creatorId,
    billId: input.bill.id,
    status: "pending",
    reason: input.reason,
    submittedAt: input.now,
  };

  return successful({
    task: { ...input.task, status: "appealing" },
    bill: {
      ...input.bill,
      status: "risk_frozen",
      frozenReason: "申诉复核中，结算不得生效",
      updatedAt: input.now,
    },
    appeals: [...input.appeals, appeal],
    appeal,
  });
}

export const freezeSettlementForAppeal = fileAppealAndFreezeSettlement;

export type SettlementEvent =
  | { type: "review_approved"; at: string }
  | { type: "appeal_window_elapsed"; at: string }
  | { type: "appeal_filed"; at: string; reason?: string }
  | { type: "withdrawal_requested"; at: string; withdrawalId?: string }
  | { type: "risk_cleared"; at: string }
  | { type: "chain_submitted"; at: string }
  | { type: "chain_succeeded"; at: string }
  | { type: "chain_failed"; at: string; reason?: string };

const settlementTransitions: Record<
  SettlementEvent["type"],
  readonly Bill["status"][]
> = {
  review_approved: ["not_generated"],
  appeal_window_elapsed: ["pending_effective"],
  appeal_filed: ["not_generated", "pending_effective", "withdrawable"],
  withdrawal_requested: ["withdrawable"],
  risk_cleared: ["risk_frozen"],
  chain_submitted: ["withdrawal_review"],
  chain_succeeded: ["on_chain"],
  chain_failed: ["on_chain"],
};

/**
 * Pure settlement state machine. In particular, an appeal always produces
 * `risk_frozen`, so an appeal-period balance can never become withdrawable.
 */
export function transitionSettlement(
  settlement: Bill,
  event: SettlementEvent,
): EngineResult<Bill, "INVALID_SETTLEMENT_TRANSITION"> {
  if (!settlementTransitions[event.type].includes(settlement.status)) {
    return failed(
      "INVALID_SETTLEMENT_TRANSITION",
      `结算状态不能从 ${settlement.status} 执行 ${event.type}。`,
    );
  }

  const statusByEvent: Record<SettlementEvent["type"], Bill["status"]> = {
    review_approved: "pending_effective",
    appeal_window_elapsed: "withdrawable",
    appeal_filed: "risk_frozen",
    withdrawal_requested: "withdrawal_review",
    risk_cleared: "withdrawable",
    chain_submitted: "on_chain",
    chain_succeeded: "arrived",
    chain_failed: "failed_pending",
  };
  return successful({
    ...settlement,
    status: statusByEvent[event.type],
    updatedAt: event.at,
    frozenReason:
      event.type === "appeal_filed"
        ? event.reason ?? "申诉复核中，结算不得生效"
        : event.type === "risk_cleared"
          ? undefined
          : event.type === "chain_failed"
            ? event.reason ?? "模拟链上处理失败，等待人工处理"
            : settlement.frozenReason,
    withdrawalId:
      event.type === "withdrawal_requested"
        ? event.withdrawalId ?? settlement.withdrawalId
        : settlement.withdrawalId,
  });
}

export type WithdrawalRequestFailure =
  | "PERMISSION_DENIED"
  | "ACCOUNT_RESTRICTED"
  | "INVALID_AMOUNT"
  | "INSUFFICIENT_BALANCE"
  | "COMPLIANCE_BLOCKED";

export interface RequestWithdrawalInput {
  withdrawals: readonly Withdrawal[];
  balance: Balance;
  creator: Creator;
  walletId: string;
  amount: number;
  mockFee: number;
  idempotencyKey: string;
  compliance: ComplianceSnapshot;
  requestedAt: string;
  withdrawalId?: string;
  role?: Role;
}

export interface WithdrawalRequestState {
  withdrawals: readonly Withdrawal[];
  balance: Balance;
  withdrawal: Withdrawal;
}

/**
 * Idempotently reserves available balance for a withdrawal request.
 */
export function requestWithdrawalIdempotently(
  input: RequestWithdrawalInput,
): EngineResult<WithdrawalRequestState, WithdrawalRequestFailure> {
  const role = input.role ?? "creator";
  if (!hasPermission(role, "withdrawal.request")) {
    return failed("PERMISSION_DENIED", "当前角色不能发起提现。");
  }
  const existing = input.withdrawals.find(
    (withdrawal) => withdrawal.idempotencyKey === input.idempotencyKey,
  );
  if (existing) {
    return successful(
      {
        withdrawals: input.withdrawals,
        balance: input.balance,
        withdrawal: existing,
      },
      { idempotent: true, message: "重复提现请求已幂等返回原记录。" },
    );
  }
  if (
    input.creator.accountStatus === "frozen" ||
    input.creator.accountStatus === "withdrawals_restricted" ||
    input.creator.accountStatus === "manual_review" ||
    input.creator.accountStatus === "closed"
  ) {
    return failed("ACCOUNT_RESTRICTED", "账号当前不可提现。");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return failed("INVALID_AMOUNT", "提现金额必须大于零。");
  }
  if (input.balance.available < input.amount) {
    return failed("INSUFFICIENT_BALANCE", "可提现余额不足。");
  }
  if (
    input.compliance.kyc !== "passed" ||
    input.compliance.region !== "allowed" ||
    input.compliance.walletRisk === "high" ||
    input.compliance.walletRisk === "blocked"
  ) {
    return failed(
      "COMPLIANCE_BLOCKED",
      "Mock 身份、地区或钱包风险检查未通过，未预扣余额。",
    );
  }

  const withdrawal: Withdrawal = {
    id:
      input.withdrawalId ??
      `withdrawal-${input.idempotencyKey.replace(/[^a-zA-Z0-9-]/g, "-")}`,
    creatorId: input.creator.id,
    walletId: input.walletId,
    amount: { amount: input.amount, currency: "USDC" },
    mockFee: { amount: input.mockFee, currency: "USDC" },
    status: "review",
    idempotencyKey: input.idempotencyKey,
    compliance: { ...input.compliance, mock: true },
    requestedAt: input.requestedAt,
    processedCallbackIds: [],
    duplicateCallbackCount: 0,
  };

  return successful({
    withdrawals: [...input.withdrawals, withdrawal],
    balance: {
      ...input.balance,
      available: input.balance.available - input.amount,
      frozen: input.balance.frozen + input.amount,
      updatedAt: input.requestedAt,
    },
    withdrawal,
  });
}

export const createWithdrawalOnce = requestWithdrawalIdempotently;

export type WithdrawalEvent =
  | {
      type: "finance_approved";
      at: string;
      role: Role;
      eventId: string;
    }
  | {
      type: "risk_blocked";
      at: string;
      role: Role;
      eventId: string;
      reason: string;
    }
  | {
      type: "chain_submitted";
      at: string;
      role: Role;
      eventId: string;
      transactionHash?: string;
    }
  | {
      type: "chain_succeeded";
      at: string;
      eventId: string;
      transactionHash?: string;
    }
  | {
      type: "chain_failed" | "chain_timeout" | "chain_unknown";
      at: string;
      eventId: string;
      reason?: string;
    };

export type ProcessWithdrawalFailure =
  | "PERMISSION_DENIED"
  | "WITHDRAWAL_RISK_BLOCKED"
  | "INVALID_WITHDRAWAL_TRANSITION";

/**
 * Small single-record withdrawal state machine. `eventId` is persisted in the
 * callback/event ledger, making repeated UI actions idempotent as well.
 */
export function processWithdrawal(
  withdrawal: Withdrawal,
  event: WithdrawalEvent,
): EngineResult<Withdrawal, ProcessWithdrawalFailure> {
  if (withdrawal.processedCallbackIds.includes(event.eventId)) {
    return successful(withdrawal, {
      idempotent: true,
      message: "重复提现事件已忽略。",
    });
  }
  if (
    (event.type === "finance_approved" ||
      event.type === "chain_submitted") &&
    !hasPermission(event.role, "settlement.pay")
  ) {
    return failed("PERMISSION_DENIED", "当前角色不能执行付款操作。");
  }
  if (
    event.type === "finance_approved" &&
    (withdrawal.compliance.kyc !== "passed" ||
      withdrawal.compliance.region !== "allowed" ||
      withdrawal.compliance.walletRisk === "high" ||
      withdrawal.compliance.walletRisk === "blocked")
  ) {
    return failed(
      "WITHDRAWAL_RISK_BLOCKED",
      "合规结果未通过，财务不能批准提现。",
    );
  }

  const expectedStatus: Partial<
    Record<WithdrawalEvent["type"], WithdrawalStatus>
  > = {
    finance_approved: "review",
    risk_blocked: "review",
    chain_submitted: "review",
    chain_succeeded: "on_chain",
    chain_failed: "on_chain",
    chain_timeout: "on_chain",
    chain_unknown: "on_chain",
  };
  if (withdrawal.status !== expectedStatus[event.type]) {
    return failed(
      "INVALID_WITHDRAWAL_TRANSITION",
      `提现状态不能从 ${withdrawal.status} 执行 ${event.type}。`,
    );
  }

  const nextStatus: Record<WithdrawalEvent["type"], WithdrawalStatus> = {
    finance_approved: "review",
    risk_blocked: "risk_frozen",
    chain_submitted: "on_chain",
    chain_succeeded: "arrived",
    chain_failed: "failed_pending",
    chain_timeout: "failed_pending",
    chain_unknown: "failed_pending",
  };
  const isTerminal =
    event.type === "chain_succeeded" ||
    event.type === "chain_failed" ||
    event.type === "chain_timeout" ||
    event.type === "chain_unknown";
  const failureReason =
    event.type === "risk_blocked" ||
    event.type === "chain_failed" ||
    event.type === "chain_timeout" ||
    event.type === "chain_unknown"
      ? event.reason ??
        (event.type === "chain_timeout"
          ? "模拟链上处理超时，等待人工处理"
          : event.type === "chain_unknown"
            ? "模拟链上状态未知，等待人工处理"
            : "模拟链上处理失败，等待人工处理")
      : withdrawal.failureReason;

  return successful({
    ...withdrawal,
    status: nextStatus[event.type],
    reviewedAt:
      event.type === "finance_approved" ? event.at : withdrawal.reviewedAt,
    submittedAt:
      event.type === "chain_submitted" ? event.at : withdrawal.submittedAt,
    completedAt: isTerminal ? event.at : withdrawal.completedAt,
    transactionHash:
      "transactionHash" in event && event.transactionHash
        ? event.transactionHash
        : withdrawal.transactionHash,
    failureReason,
    processedCallbackIds: [
      ...withdrawal.processedCallbackIds,
      event.eventId,
    ],
  });
}

export type ChainCallbackOutcome =
  | "on_chain"
  | "arrived"
  | "failed_pending";

export type ChainCallbackFailure =
  | "WITHDRAWAL_NOT_FOUND"
  | "INVALID_TRANSITION";

export interface ApplyChainCallbackInput {
  withdrawals: readonly Withdrawal[];
  balance: Balance;
  withdrawalId: string;
  callbackId: string;
  outcome: ChainCallbackOutcome;
  receivedAt: string;
  transactionHash?: string;
  failureReason?: string;
}

export interface ChainCallbackState {
  withdrawals: readonly Withdrawal[];
  balance: Balance;
  withdrawal: Withdrawal;
}

const chainTransitions: Record<
  WithdrawalStatus,
  readonly ChainCallbackOutcome[]
> = {
  review: ["on_chain", "failed_pending"],
  risk_frozen: [],
  on_chain: ["on_chain", "arrived", "failed_pending"],
  arrived: [],
  failed_pending: [],
};

/**
 * Applies a provider callback once. Duplicate callback IDs and callbacks received
 * after a terminal result never change balances a second time.
 */
export function applyWithdrawalCallbackIdempotently(
  input: ApplyChainCallbackInput,
): EngineResult<ChainCallbackState, ChainCallbackFailure> {
  const index = input.withdrawals.findIndex(
    (withdrawal) => withdrawal.id === input.withdrawalId,
  );
  if (index < 0) {
    return failed("WITHDRAWAL_NOT_FOUND", "未找到对应提现记录。");
  }
  const withdrawal = input.withdrawals[index];
  if (withdrawal.processedCallbackIds.includes(input.callbackId)) {
    return successful(
      {
        withdrawals: input.withdrawals,
        balance: input.balance,
        withdrawal,
      },
      { idempotent: true, message: "重复回调已忽略，余额未再次变化。" },
    );
  }
  if (withdrawal.status === "arrived" || withdrawal.status === "failed_pending") {
    return successful(
      {
        withdrawals: input.withdrawals,
        balance: input.balance,
        withdrawal,
      },
      { idempotent: true, message: "提现已处于终态，迟到回调已忽略。" },
    );
  }
  if (!chainTransitions[withdrawal.status].includes(input.outcome)) {
    return failed(
      "INVALID_TRANSITION",
      `提现状态不能从 ${withdrawal.status} 变更为 ${input.outcome}。`,
    );
  }

  const nextWithdrawal: Withdrawal = {
    ...withdrawal,
    status: input.outcome,
    submittedAt:
      input.outcome === "on_chain"
        ? withdrawal.submittedAt ?? input.receivedAt
        : withdrawal.submittedAt,
    completedAt:
      input.outcome === "arrived" || input.outcome === "failed_pending"
        ? input.receivedAt
        : withdrawal.completedAt,
    transactionHash: input.transactionHash ?? withdrawal.transactionHash,
    failureReason:
      input.outcome === "failed_pending"
        ? input.failureReason ?? "模拟链上处理失败，等待人工处理"
        : withdrawal.failureReason,
    processedCallbackIds: [
      ...withdrawal.processedCallbackIds,
      input.callbackId,
    ],
  };
  const nextWithdrawals = input.withdrawals.map((candidate, candidateIndex) =>
    candidateIndex === index ? nextWithdrawal : candidate,
  );
  const nextBalance: Balance =
    input.outcome === "arrived"
      ? {
          ...input.balance,
          frozen: Math.max(0, input.balance.frozen - withdrawal.amount.amount),
          totalPaid: input.balance.totalPaid + withdrawal.amount.amount,
          updatedAt: input.receivedAt,
        }
      : { ...input.balance, updatedAt: input.receivedAt };

  return successful({
    withdrawals: nextWithdrawals,
    balance: nextBalance,
    withdrawal: nextWithdrawal,
  });
}

export const applyWithdrawalCallback =
  applyWithdrawalCallbackIdempotently;

/**
 * Exact compact callback facade. Balance-aware screens should use
 * `applyWithdrawalCallbackIdempotently`; this form verifies per-record
 * transition and duplicate-callback behaviour.
 */
export function applyChainCallback(
  withdrawal: Withdrawal,
  callbackId: string,
  status: ChainCallbackOutcome,
): EngineResult<
  Withdrawal,
  "DUPLICATE_CALLBACK" | "INVALID_TRANSITION"
> {
  if (withdrawal.processedCallbackIds.includes(callbackId)) {
    return successful(withdrawal, {
      idempotent: true,
      message: "重复回调已忽略。",
    });
  }
  if (withdrawal.status === "arrived" || withdrawal.status === "failed_pending") {
    return successful(withdrawal, {
      idempotent: true,
      message: "提现已处于终态，迟到回调已忽略。",
    });
  }
  if (!chainTransitions[withdrawal.status].includes(status)) {
    return failed(
      "INVALID_TRANSITION",
      `提现状态不能从 ${withdrawal.status} 变更为 ${status}。`,
    );
  }
  return successful({
    ...withdrawal,
    status,
    processedCallbackIds: [...withdrawal.processedCallbackIds, callbackId],
  });
}
