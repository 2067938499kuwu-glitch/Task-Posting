import assert from "node:assert/strict";
import test from "node:test";

import {
  applications,
  appeals,
  balances,
  bills,
  creators,
  invitations,
  rolePermissions,
  submissionVersions,
  tasks,
  wallets,
  withdrawals,
} from "../lib/mock-data.ts";
import {
  acceptInvitationAtomically,
  appendRevisionVersion,
  applyWithdrawalCallbackIdempotently,
  canAccessScript,
  checkRolePermission,
  expireInvitationsAndOpenPublicPool,
  fileAppealAndFreezeSettlement,
  requestWithdrawalIdempotently,
  selectPublicApplicant,
} from "../lib/mock-engine.ts";

const byId = (items, id) => {
  const item = items.find((candidate) => candidate.id === id);
  assert.ok(item, `missing fixture ${id}`);
  return item;
};

test("全权限演示账号可覆盖邀请、申请与提现，所有任务仅提交 ZIP", () => {
  const demoCreator = byId(creators, "creator-demo-all");
  const demoWallet = wallets.find(
    (wallet) => wallet.creatorId === demoCreator.id,
  );
  const demoBalance = balances.find(
    (balance) => balance.creatorId === demoCreator.id,
  );
  const demoInvitation = invitations.find(
    (invitation) =>
      invitation.creatorId === demoCreator.id &&
      invitation.taskId === "task-009" &&
      invitation.status === "pending",
  );

  assert.equal(demoCreator.rating, 5);
  assert.equal(demoCreator.kycStatus, "passed");
  assert.equal(demoCreator.accountStatus, "normal");
  assert.equal(demoCreator.regionEligible, true);
  assert.equal(demoCreator.demoAccess?.allRolesEnabled, true);
  assert.deepEqual(
    demoCreator.demoAccess?.permissions,
    rolePermissions.super_admin,
  );
  assert.equal(demoWallet?.verified, true);
  assert.equal(demoWallet?.mockVerification, true);
  assert.ok((demoBalance?.available ?? 0) > 0);
  assert.ok(demoInvitation);
  assert.equal(
    tasks.every(
      (task) =>
        task.fullScript.trim().length > 0 &&
        task.deliverableFormats.length === 1 &&
        task.deliverableFormats[0] === "ZIP" &&
        task.deliverables.some((item) => item.includes("单个 ZIP")),
    ),
    true,
  );
});

test("多人接受同一邀请时只有首位成功，后续领取不能覆盖", () => {
  const task = {
    ...byId(tasks, "task-001"),
    status: "inviting",
    assignedCreatorId: undefined,
  };
  const taskInvitations = invitations
    .filter((invitation) => invitation.taskId === task.id)
    .map((invitation) => ({
      ...invitation,
      status: "pending",
      acceptedAt: undefined,
      invalidatedAt: undefined,
    }));

  const first = acceptInvitationAtomically({
    task,
    invitations: taskInvitations,
    invitationId: "invite-001-a",
    creatorId: "creator-003",
    now: "2026-07-28T05:00:00.000Z",
  });
  assert.equal(first.ok, true);
  assert.equal(first.value.task.assignedCreatorId, "creator-003");
  assert.equal(
    first.value.invitations.filter((item) => item.status === "accepted").length,
    1,
  );
  assert.equal(
    first.value.invitations.filter((item) => item.status === "invalidated").length,
    taskInvitations.length - 1,
  );

  const second = acceptInvitationAtomically({
    ...first.value,
    invitationId: "invite-001-b",
    creatorId: "creator-004",
    now: "2026-07-28T05:00:01.000Z",
  });
  assert.equal(second.ok, false);
  assert.equal(second.code, "TASK_ALREADY_CLAIMED");
  assert.equal(first.value.task.assignedCreatorId, "creator-003");
});

test("定向邀请全部过期后任务自动进入公开申请池", () => {
  const task = byId(tasks, "task-009");
  const taskInvitations = invitations.filter(
    (invitation) => invitation.taskId === task.id,
  );
  const result = expireInvitationsAndOpenPublicPool({
    task,
    invitations: taskInvitations,
    now: "2026-08-01T00:00:00.000Z",
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.task.status, "accepting_applications");
  assert.equal(result.value.task.assignmentMode, "public");
  assert.equal(
    result.value.invitations.every((invitation) => invitation.status === "expired"),
    true,
  );
});

test("公开申请只能由运营选定一人，重复操作幂等且不可换人", () => {
  const task = byId(tasks, "task-002");
  const taskApplications = applications.filter(
    (application) => application.taskId === task.id,
  );
  const selected = selectPublicApplicant({
    task,
    applications: taskApplications,
    creatorId: "creator-004",
    operatorId: "staff-operations-001",
    role: "task_operator",
    now: "2026-07-28T05:10:00.000Z",
  });
  assert.equal(selected.ok, true);
  assert.equal(selected.value.task.assignedCreatorId, "creator-004");
  assert.equal(
    selected.value.applications.filter((item) => item.status === "selected").length,
    1,
  );
  assert.equal(
    selected.value.applications.filter((item) => item.status === "not_selected")
      .length,
    taskApplications.length - 1,
  );

  const repeated = selectPublicApplicant({
    ...selected.value,
    creatorId: "creator-004",
    operatorId: "staff-operations-001",
    role: "task_operator",
    now: "2026-07-28T05:10:01.000Z",
  });
  assert.equal(repeated.ok, true);
  assert.equal(repeated.idempotent, true);

  const replaceAttempt = selectPublicApplicant({
    ...selected.value,
    creatorId: "creator-003",
    operatorId: "staff-operations-001",
    role: "task_operator",
    now: "2026-07-28T05:10:02.000Z",
  });
  assert.equal(replaceAttempt.ok, false);
  assert.equal(replaceAttempt.code, "TASK_ALREADY_ASSIGNED");
});

test("剧本只对有效期内的已分配创作者开放，并返回动态水印", () => {
  const task = {
    ...byId(tasks, "task-003"),
    scriptAccess: {
      availableFrom: "2026-07-20T00:00:00.000Z",
      expiresAt: "2026-08-20T00:00:00.000Z",
    },
  };
  const creator = byId(creators, "creator-003");
  const access = canAccessScript({
    task,
    creator,
    now: "2026-07-28T05:15:00.000Z",
    trackingCode: "TRACE-TEST-91A",
  });
  assert.equal(access.allowed, true);
  assert.match(access.watermark, /CR-/);
  assert.match(access.watermark, /TRACE-TEST-91A/);

  const otherCreator = byId(creators, "creator-004");
  const notAssigned = canAccessScript({
    task,
    creator: otherCreator,
    now: "2026-07-28T05:15:00.000Z",
    trackingCode: "TRACE-TEST-92B",
  });
  assert.deepEqual(
    { allowed: notAssigned.allowed, reason: notAssigned.reason },
    { allowed: false, reason: "NOT_ASSIGNED_CREATOR" },
  );

  const expired = canAccessScript({
    task: {
      ...task,
      scriptAccess: {
        availableFrom: "2026-07-20T00:00:00.000Z",
        expiresAt: "2026-07-27T00:00:00.000Z",
      },
    },
    creator,
    now: "2026-07-28T05:15:00.000Z",
    trackingCode: "TRACE-TEST-93C",
  });
  assert.equal(expired.allowed, false);
  assert.equal(expired.reason, "ACCESS_EXPIRED");
  assert.equal("script" in expired, false);
});

test("返修会追加不可变版本，不覆盖历史记录并拒绝重复文件哈希", () => {
  const task = byId(tasks, "task-004");
  const history = submissionVersions.filter((version) => version.taskId === task.id);
  const originalSnapshot = structuredClone(history);
  const revision = appendRevisionVersion({
    task,
    versions: history,
    creatorId: "creator-002",
    file: {
      name: "海报动效_v3.zip",
      mimeType: "application/zip",
      sizeBytes: 18_420_123,
      sha256: "mock-new-revision-v3",
      scanResult: "clean",
    },
    note: "按审核意见收紧节奏并补充安全区。",
    submittedAt: "2026-07-28T05:20:00.000Z",
    versionId: "submission-test-v3",
  });
  assert.equal(revision.ok, true);
  assert.equal(revision.value.versions.length, history.length + 1);
  assert.deepEqual(history, originalSnapshot);
  assert.deepEqual(revision.value.versions.slice(0, history.length), history);

  const invalidType = appendRevisionVersion({
    task,
    versions: history,
    creatorId: "creator-002",
    file: {
      name: "绕过规则.mp4",
      mimeType: "video/mp4",
      sizeBytes: 18_420_123,
      sha256: "mock-invalid-non-zip",
      scanResult: "clean",
    },
    note: "尝试直接提交视频",
    submittedAt: "2026-07-28T05:20:00.500Z",
  });
  assert.equal(invalidType.ok, false);
  assert.equal(invalidType.code, "INVALID_FILE_TYPE");

  const duplicate = appendRevisionVersion({
    task,
    versions: history,
    creatorId: "creator-002",
    file: { ...history[0].file },
    note: "重复文件",
    submittedAt: "2026-07-28T05:20:01.000Z",
  });
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.code, "DUPLICATE_FILE");
});

test("达到返修上限后申诉一次并冻结结算", () => {
  const task = {
    ...byId(tasks, "task-007"),
    status: "failed",
  };
  const bill = {
    ...byId(bills, "bill-007"),
    status: "pending_effective",
    frozenReason: undefined,
  };
  const result = fileAppealAndFreezeSettlement({
    task,
    bill,
    appeals: appeals.filter((item) => item.taskId !== task.id),
    creatorId: "creator-002",
    reason: "关键质量判断与任务要求存在解释分歧，请求复核。",
    now: "2026-07-28T05:30:00.000Z",
    appealId: "appeal-test-007",
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.task.status, "appealing");
  assert.equal(result.value.bill.status, "risk_frozen");
  assert.equal(result.value.appeals.length, 1);
});

test("高风险钱包阻止提现且不预扣余额", () => {
  const creator = byId(creators, "creator-004");
  const wallet = wallets.find((item) => item.creatorId === creator.id);
  assert.ok(wallet);
  const balance = balances.find((item) => item.creatorId === creator.id);
  assert.ok(balance);

  const result = requestWithdrawalIdempotently({
    withdrawals,
    balance,
    creator,
    walletId: wallet.id,
    amount: 100,
    mockFee: 1,
    idempotencyKey: "test-high-risk-wallet",
    compliance: {
      kyc: "passed",
      region: "allowed",
      walletRisk: "high",
      checkedAt: "2026-07-28T05:40:00.000Z",
      mock: true,
    },
    requestedAt: "2026-07-28T05:40:00.000Z",
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, "COMPLIANCE_BLOCKED");
  assert.equal(balance.available, 2340);
  assert.equal(balance.frozen, 0);
});

test("同一提现请求与链上回调均幂等，不会重复扣款或付款", () => {
  const creator = byId(creators, "creator-004");
  const wallet = wallets.find((item) => item.creatorId === creator.id);
  const balance = balances.find((item) => item.creatorId === creator.id);
  assert.ok(wallet && balance);

  const requested = requestWithdrawalIdempotently({
    withdrawals,
    balance,
    creator,
    walletId: wallet.id,
    amount: 100,
    mockFee: 1,
    idempotencyKey: "test-idempotency-001",
    compliance: {
      kyc: "passed",
      region: "allowed",
      walletRisk: "low",
      checkedAt: "2026-07-28T05:45:00.000Z",
      mock: true,
    },
    requestedAt: "2026-07-28T05:45:00.000Z",
    withdrawalId: "withdrawal-test-001",
  });
  assert.equal(requested.ok, true);

  const repeatedRequest = requestWithdrawalIdempotently({
    withdrawals: requested.value.withdrawals,
    balance: requested.value.balance,
    creator,
    walletId: wallet.id,
    amount: 100,
    mockFee: 1,
    idempotencyKey: "test-idempotency-001",
    compliance: {
      kyc: "passed",
      region: "allowed",
      walletRisk: "low",
      checkedAt: "2026-07-28T05:45:01.000Z",
      mock: true,
    },
    requestedAt: "2026-07-28T05:45:01.000Z",
  });
  assert.equal(repeatedRequest.ok, true);
  assert.equal(repeatedRequest.idempotent, true);
  assert.deepEqual(repeatedRequest.value.balance, requested.value.balance);

  const onChainWithdrawal = {
    ...requested.value.withdrawal,
    status: "on_chain",
    processedCallbackIds: [],
  };
  const state = {
    withdrawals: requested.value.withdrawals.map((item) =>
      item.id === onChainWithdrawal.id ? onChainWithdrawal : item,
    ),
    balance: requested.value.balance,
  };
  const callback = applyWithdrawalCallbackIdempotently({
    ...state,
    withdrawalId: onChainWithdrawal.id,
    callbackId: "cb-test-arrived-001",
    outcome: "arrived",
    receivedAt: "2026-07-28T05:46:00.000Z",
    transactionHash: "0xmock_test_arrived_001",
  });
  assert.equal(callback.ok, true);

  const duplicateCallback = applyWithdrawalCallbackIdempotently({
    withdrawals: callback.value.withdrawals,
    balance: callback.value.balance,
    withdrawalId: onChainWithdrawal.id,
    callbackId: "cb-test-arrived-001",
    outcome: "arrived",
    receivedAt: "2026-07-28T05:46:01.000Z",
    transactionHash: "0xmock_test_arrived_001",
  });
  assert.equal(duplicateCallback.ok, true);
  assert.equal(duplicateCallback.idempotent, true);
  assert.deepEqual(duplicateCallback.value.balance, callback.value.balance);
});

test("审核与财务权限互斥，越权操作被明确拒绝", () => {
  const reviewerPay = checkRolePermission("content_reviewer", "settlement.pay");
  const financeReview = checkRolePermission("finance", "review.decide");
  assert.equal(reviewerPay.ok, false);
  assert.equal(reviewerPay.code, "PERMISSION_DENIED");
  assert.equal(financeReview.ok, false);
  assert.equal(financeReview.code, "PERMISSION_DENIED");
  assert.equal(checkRolePermission("finance", "settlement.pay").ok, true);
  assert.equal(checkRolePermission("content_reviewer", "review.decide").ok, true);
});
