"use client";

import { useSyncExternalStore } from "react";

/** 审核驳回 / 返修时管理端填写的附件 */
export interface ReviewAttachment {
  name: string;
  size: number;
  /** 本地演示上传文件的临时预览地址 */
  url?: string;
}

/** 一条驳回 / 返修反馈，供客户端工作台展示 */
export interface ReviewFeedback {
  projectId: string;
  unitLabel: string;
  action: "revise" | "reject";
  reason: string;
  category?: string;
  deadline?: string;
  attachments: ReviewAttachment[];
  decidedAt: string;
}

const feedbackMap = new Map<string, ReviewFeedback>();
const listeners = new Set<() => void>();

const keyOf = (projectId: string, unitLabel: string) => `${projectId}::${unitLabel}`;

export function subscribeReviewFeedbacks(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => listeners.delete(onStoreChange);
}

export function getReviewFeedback(
  projectId: string,
  unitLabel: string,
): ReviewFeedback | undefined {
  return feedbackMap.get(keyOf(projectId, unitLabel));
}

export function setReviewFeedback(feedback: ReviewFeedback) {
  feedbackMap.set(keyOf(feedback.projectId, feedback.unitLabel), feedback);
  listeners.forEach((listener) => listener());
}

/** 客户端 Hook：监听指定项目的指定阶段是否被驳回 / 返修 */
export function useReviewFeedback(projectId: string, unitLabel: string) {
  return useSyncExternalStore(
    subscribeReviewFeedbacks,
    () => getReviewFeedback(projectId, unitLabel),
    () => getReviewFeedback(projectId, unitLabel),
  );
}
