"use client";

/* User-selected chat previews intentionally use data URLs. */
/* eslint-disable @next/next/no-img-element */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type ComponentType,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  Compass,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Globe2,
  History,
  ImagePlus,
  KeyRound,
  Laptop,
  LockKeyhole,
  LogIn,
  Mail,
  MapPin,
  Menu,
  MessageSquareWarning,
  MoreHorizontal,
  Paperclip,
  RefreshCw,
  QrCode,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Star,
  Upload,
  UploadCloud,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import {
  applications,
  balances,
  creationProjects,
  creators,
  getTaskDisplayStatus,
  invitations,
  productionSubmissionVersions,
  productionUnitBills,
  productionUnitReviews,
  productionUnits,
  submissionVersions as submissions,
  tasks,
  wallets,
  withdrawals,
} from "@/lib/mock-data";
import { formatUtcTime, formatZonedTime } from "@/lib/i18n";
import { useReviewFeedback } from "@/lib/review-feedbacks";
import {
  clientNotifications,
  type BusinessNotification,
  type ClientNotificationTarget,
  type NotificationKind,
} from "@/lib/notifications";
import type {
  SendTaskMessageInput,
  TaskMessage,
  TaskMessageImage,
} from "@/lib/task-messages";

// Keep the first SSR/client render deterministic. The live watermark starts updating after mount.
const INITIAL_WATERMARK_TIME = new Date("2026-08-03T03:55:00.000Z");
const INITIAL_TRACE = "HEPBWZ";

export type ClientPortalRole = string;

export interface ClientPortalMockFlags {
  currentCreatorId?: string;
  invitationRace?: "success" | "lost";
  inviteOutcome?: "success" | "claimed";
  scriptAccessExpired?: boolean;
  scriptAccess?: "active" | "expired" | "frozen";
  uploadResult?: "success" | "failed" | "duplicate";
  withdrawalResult?: "success" | "timeout" | "failed" | "unknown";
  chainResult?: "success" | "timeout" | "failed" | "unknown";
  onboardingReview?: "pending" | "supplement" | "approved" | "rejected";
  duplicateCallback?: boolean;
  permissionDenied?: boolean;
  [key: string]: unknown;
}

export interface ClientPortalProps {
  role: ClientPortalRole;
  mockFlags?: ClientPortalMockFlags;
  onAudit?: (title: string, detail?: string, tone?: "success" | "warn") => void;
  taskMessages?: readonly TaskMessage[];
  onSendTaskMessage?: (input: SendTaskMessageInput) => void;
  topbarAction?: ReactNode;
  demoScene?: ClientDemoScene;
  externalTasks?: unknown;
}

export type ClientView =
  | "market"
  | "invitations"
  | "workbench"
  | "messages"
  | "rating"
  | "account";

export type ClientDemoScene = {
  view: ClientView;
  accountTab?: PersonalCenterTab;
  focusTaskId?: string | null;
  overlay?: "login" | "onboarding" | "growth" | "account-menu";
};

type IconType = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

interface CreatorView {
  id: string;
  name: string;
  stars: number;
  completed: number;
  onTimeRate: number;
  firstPassRate: number;
  revisionRate: number;
  abandonmentRate: number;
  qualityScore: number;
}

interface TaskView {
  id: string;
  title: string;
  summary: string;
  type: string;
  status: string;
  reward: number;
  deadline: string;
  deliveryAt: string;
  publishedAt: string;
  applicants: number;
  minStars: number;
  assignedTo: string;
  maxRevisions: number;
  revisionsUsed: number;
  appealDeadline: string;
  deliveryFormats: string[];
  rightsVersion: string;
  ndaVersion: string;
  script: string;
  visibility: "public" | "qualified";
  scriptFileName: string;
  taskTags: string[];
}

interface InvitationView {
  id: string;
  taskId: string;
  creatorId: string;
  status: string;
  expiresAt: string;
  kind: "invitation" | "application";
}

interface SubmissionView {
  id: string;
  taskId: string;
  creatorId: string;
  version: number;
  fileName: string;
  fileHash: string;
  submittedAt: string;
  status: string;
  note: string;
}

interface WithdrawalView {
  id: string;
  creatorId: string;
  amount: number;
  network: string;
  currency: string;
  walletAddress: string;
  status: string;
  requestedAt: string;
  txHash: string;
}

interface SharedPageProps {
  role: ClientPortalRole;
  user: CreatorView;
  taskItems: TaskView[];
  flags: ClientPortalMockFlags;
  timeZone: string;
  audit: (event: string, detail?: Record<string, unknown>) => void;
  notify: (message: string, tone?: "success" | "warning" | "danger") => void;
}

const NAV_ITEMS: Array<{
  id: ClientView;
  label: string;
  helper: string;
  icon: IconType;
}> = [
  { id: "market", label: "接单广场", helper: "发现公开任务", icon: Compass },
  { id: "invitations", label: "邀请列表", helper: "仅查看定向邀请", icon: Mail },
  { id: "workbench", label: "任务中心", helper: "任务、提交与审核", icon: ClipboardCheck },
  { id: "messages", label: "消息通知", helper: "任务与业务提醒", icon: Bell },
  { id: "rating", label: "星级履约", helper: "评分与记录", icon: Star },
  { id: "account", label: "个人中心", helper: "账户、安全与提现", icon: UserRound },
];

const PRIMARY_NAV_ITEMS = NAV_ITEMS.filter(
  (item) =>
    item.id !== "rating" &&
    item.id !== "account" &&
    item.id !== "messages",
);

const ACTIVE_TASK_STATUSES = ["制作", "审核", "延期"];
const DEMO_NOW_MS = Date.parse("2026-07-28T00:00:00.000Z");

const INVITATION_STATUS_LABELS: Record<string, string> = {
  pending: "待接受",
  accepted: "已接受",
  declined: "已拒绝",
  expired: "已过期",
  invalidated: "他人领取，邀请失效",
};

const APPLICATION_STATUS_LABELS: Record<string, string> = {
  pending: "申请中",
  selected: "已入选",
  not_selected: "未入选",
  withdrawn: "已撤回",
};

const SUBMISSION_STATUS_LABELS: Record<string, string> = {
  uploaded: "已上传",
  submitted: "已提交",
  under_review: "审核中",
  revision_requested: "需要返修",
  approved: "已通过",
  rejected: "已拒绝",
};

const WITHDRAWAL_STATUS_LABELS: Record<string, string> = {
  review: "提现审核中",
  on_chain: "链上处理中",
  arrived: "已到账",
  failed_pending: "失败待处理",
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readString(source: Record<string, unknown>, keys: string[], fallback = "") {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return fallback;
}

function readNumber(source: Record<string, unknown>, keys: string[], fallback = 0) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return fallback;
}

function readStringArray(source: Record<string, unknown>, keys: string[], fallback: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (Array.isArray(value)) {
      const result = value.filter((item): item is string => typeof item === "string");
      if (result.length) return result;
    }
    if (typeof value === "string" && value.trim()) {
      return value.split(/[,，/]/).map((item) => item.trim()).filter(Boolean);
    }
  }
  return fallback;
}

function normalizeCreators(values: unknown): CreatorView[] {
  return asArray(values).map((value, index) => {
    const item = asRecord(value);
    const performance = asRecord(item.performance);
    const qualityRaw = readNumber(
      performance,
      ["qualityScore", "averageQuality"],
      readNumber(item, ["qualityScore", "averageQuality"], 0),
    );
    return {
      id: readString(item, ["id", "creatorId", "userId"], `creator-${index + 1}`),
      name: readString(item, ["name", "displayName", "nickname"], `创作者 ${index + 1}`),
      stars: readNumber(item, ["stars", "rating", "starLevel"], 0),
      completed: readNumber(
        performance,
        ["completed", "completedCount", "jobsCompleted"],
        readNumber(item, ["completed", "completedCount", "jobsCompleted"], 0),
      ),
      onTimeRate: readNumber(
        performance,
        ["onTimeRate", "onTime"],
        readNumber(item, ["onTimeRate", "onTime"], 0),
      ),
      firstPassRate: readNumber(
        performance,
        ["firstPassRate", "firstPass"],
        readNumber(item, ["firstPassRate", "firstPass"], 0),
      ),
      revisionRate: readNumber(
        performance,
        ["revisionRate"],
        readNumber(item, ["revisionRate"], 0),
      ),
      abandonmentRate: readNumber(
        performance,
        ["abandonmentRate", "dropRate"],
        readNumber(item, ["abandonmentRate", "dropRate"], 0),
      ),
      qualityScore: qualityRaw <= 5 ? qualityRaw * 20 : qualityRaw,
    };
  });
}

function normalizeTasks(values: unknown): TaskView[] {
  return asArray(values).map((value, index) => {
    const item = asRecord(value);
    const reward = asRecord(item.reward);
    const terms = asRecord(item.terms);
    const rawCategory = readString(item, ["category", "type", "creationType"], index % 2 ? "adaptation" : "original");
    const rawStatus = readString(item, ["status"], "accepting_applications");
    return {
      id: readString(item, ["id", "taskId"], `task-${index + 1}`),
      title: readString(item, ["title", "name"], `设计任务 ${index + 1}`),
      summary: readString(
        item,
        ["summary", "publicSummary", "description"],
        "面向海外华人创作者的内容设计任务，完整要求将在领取后按权限开放。",
      ),
      type:
        rawCategory === "original"
          ? "原创题材"
          : rawCategory === "adaptation"
            ? "剧本二创"
            : rawCategory,
      status: getTaskDisplayStatus(rawStatus),
      reward: readNumber(reward, ["amount"], readNumber(item, ["reward", "rewardAmount", "amount"], 0)),
      deadline: readString(item, ["deadline", "applicationDeadline", "applyBy"], "2026-08-20T12:00:00Z"),
      deliveryAt: readString(item, ["deliveryAt", "deliveryDeadline", "dueAt"], "2026-08-28T12:00:00Z"),
      publishedAt: readString(item, ["publishedAt", "createdAt"], "2026-07-28T00:00:00.000Z"),
      applicants: readNumber(item, ["applicants", "applicantCount", "applicationCount"], 0),
      minStars: readNumber(item, ["minStars", "minimumStars", "minimumRating"], 0),
      assignedTo: readString(item, ["assignedTo", "assignedCreatorId", "creatorId"], ""),
      maxRevisions: readNumber(item, ["maxRevisions", "revisionLimit"], 2),
      revisionsUsed: readNumber(item, ["revisionsUsed", "revisionCount"], 0),
      appealDeadline: readString(item, ["appealDeadline"], ""),
      deliveryFormats: readStringArray(item, ["deliveryFormats", "deliverableFormats", "formats"], ["MP4", "MOV", "ZIP"]),
      rightsVersion: readString(
        terms,
        ["rightsTransferVersion"],
        readString(item, ["rightsVersion", "rightsTermsVersion"], "RT-2026.2"),
      ),
      ndaVersion: readString(
        terms,
        ["confidentialityVersion"],
        readString(item, ["ndaVersion", "confidentialityVersion"], "NDA-2026.3"),
      ),
      script: readString(
        item,
        ["script", "fullScript", "requirements"],
        "镜头一：城市清晨，人物从街角进入画面。\n\n镜头二：以克制、可信的视觉语言呈现产品核心价值，避免夸张承诺。\n\n交付需包含主版本、无字幕版本及素材清单。所有未公开信息均受保密条款约束。",
      ),
      visibility:
        readString(item, ["visibility", "taskVisibility"], "public") === "qualified"
          ? "qualified"
          : "public",
      scriptFileName: readString(item, ["scriptFileName"], "完整剧本.pdf"),
      taskTags: readStringArray(item, ["taskTags", "tags"], []),
    };
  });
}

function normalizeInvitations(values: unknown): InvitationView[] {
  return asArray(values).map((value, index) => {
    const item = asRecord(value);
    const rawStatus = readString(item, ["status"], "pending");
    return {
      id: readString(item, ["id", "invitationId"], `invitation-${index + 1}`),
      taskId: readString(item, ["taskId"], ""),
      creatorId: readString(item, ["creatorId", "userId"], ""),
      status: INVITATION_STATUS_LABELS[rawStatus] ?? rawStatus,
      expiresAt: readString(item, ["expiresAt", "expiration"], "2026-08-12T12:00:00Z"),
      kind: "invitation",
    };
  });
}

function normalizeApplications(values: unknown): InvitationView[] {
  return asArray(values).map((value, index) => {
    const item = asRecord(value);
    const rawStatus = readString(item, ["status"], "pending");
    return {
      id: readString(item, ["id", "applicationId"], `application-${index + 1}`),
      taskId: readString(item, ["taskId"], ""),
      creatorId: readString(item, ["creatorId", "userId"], ""),
      status: APPLICATION_STATUS_LABELS[rawStatus] ?? rawStatus,
      expiresAt: readString(item, ["appliedAt", "createdAt"], "2026-07-28T08:00:00Z"),
      kind: "application",
    };
  });
}

function normalizeSubmissions(values: unknown): SubmissionView[] {
  return asArray(values).map((value, index) => {
    const item = asRecord(value);
    const file = asRecord(item.file);
    const rawStatus = readString(item, ["status", "reviewStatus"], "submitted");
    return {
      id: readString(item, ["id", "submissionId"], `submission-${index + 1}`),
      taskId: readString(item, ["taskId"], ""),
      creatorId: readString(item, ["creatorId", "userId"], ""),
      version: readNumber(item, ["version", "versionNumber"], index + 1),
      fileName: readString(file, ["name"], readString(item, ["fileName", "name"], `作品版本-${index + 1}.zip`)),
      fileHash: readString(file, ["sha256", "hash"], readString(item, ["fileHash", "hash"], "sha256: mock-only")),
      submittedAt: readString(item, ["submittedAt", "createdAt"], "2026-07-28T08:00:00Z"),
      status: SUBMISSION_STATUS_LABELS[rawStatus] ?? rawStatus,
      note: readString(item, ["note", "description"], "按任务要求提交本轮作品。"),
    };
  });
}

function normalizeWithdrawals(values: unknown, walletValues: unknown): WithdrawalView[] {
  const walletById = new Map(
    asArray(walletValues).map((value) => {
      const wallet = asRecord(value);
      return [readString(wallet, ["id"], ""), wallet] as const;
    }),
  );
  return asArray(values).map((value, index) => {
    const item = asRecord(value);
    const amount = asRecord(item.amount);
    const wallet = walletById.get(readString(item, ["walletId"], "")) ?? {};
    const rawStatus = readString(item, ["status"], "review");
    return {
      id: readString(item, ["id", "withdrawalId"], `withdrawal-${index + 1}`),
      creatorId: readString(item, ["creatorId", "userId"], ""),
      amount: readNumber(amount, ["amount"], readNumber(item, ["amount"], 0)),
      network: "TRC20",
      currency: "USDT",
      walletAddress: readString(
        wallet,
        ["address", "maskedAddress"],
        readString(item, ["walletAddress", "address"], "0x91A8…0F2C"),
      ),
      status: WITHDRAWAL_STATUS_LABELS[rawStatus] ?? rawStatus,
      requestedAt: readString(item, ["requestedAt", "createdAt"], "2026-07-24T08:00:00Z"),
      txHash: readString(item, ["txHash", "transactionHash"], ""),
    };
  });
}

function normalizedRate(value: number) {
  if (value <= 1) return Math.round(value * 100);
  return Math.round(value);
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value)} USDT`;
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string, timeZone: string, utc = false) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value || "待确认";
  return utc
    ? formatUtcTime(parsed)
    : formatZonedTime(parsed, {
        locale: "zh-CN",
        timeZone,
        includeZone: false,
      });
}

const MAX_MESSAGE_IMAGE_SIZE = 8 * 1024 * 1024;

function readTaskMessageImage(file: File): Promise<TaskMessageImage> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("请选择 PNG、JPG、WEBP 或 GIF 图片。"));
      return;
    }
    if (file.size > MAX_MESSAGE_IMAGE_SIZE) {
      reject(new Error("单张图片不能超过 8 MB。"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      resolve({ kind: "image", name: file.name, url: String(reader.result) });
    reader.onerror = () => reject(new Error("图片读取失败，请重新选择。"));
    reader.readAsDataURL(file);
  });
}

function flagIsTrue(flags: ClientPortalMockFlags, ...keys: string[]) {
  return keys.some((key) => flags[key] === true);
}

function roleLabel(role: string) {
  const labels: Record<string, string> = {
    creator: "创作者",
    operator: "任务运营",
    operations: "任务运营",
    task_operator: "任务运营",
    reviewer: "内容审核",
    content_reviewer: "内容审核",
    finance: "财务结算",
    risk: "账号风控",
    risk_officer: "账号风控",
    superadmin: "超级管理员",
    super_admin: "超级管理员",
  };
  return labels[role] ?? role ?? "创作者";
}

function eligibilityReasons(
  task: TaskView,
  user: CreatorView,
  flags: ClientPortalMockFlags,
  role: ClientPortalRole = "creator",
) {
  const reasons: string[] = [];
  if (task.status !== "招募") {
    reasons.push("任务当前不接受公开报名");
  }
  if (flags.permissionDenied) {
    reasons.push("开发者面板已模拟权限策略拒绝");
  }
  if (role !== "creator" && role !== "super_admin") {
    reasons.push("当前演示角色没有创作者报名权限");
  }
  if (user.stars < task.minStars) {
    reasons.push(`需要 ${task.minStars} 星，当前为 ${user.stars || "未评级"} 星`);
  }
  return reasons;
}

function onboardingReviewMessage(
  flags: ClientPortalMockFlags,
  pending: boolean,
) {
  if (flags.onboardingReview === "supplement") {
    return "入驻审核要求补充历史作品材料";
  }
  if (flags.onboardingReview === "rejected") {
    return "入驻审核未通过，可修改材料后重新提交";
  }
  return pending
    ? "历史作品已提交，正在审核中"
    : "请先提交历史作品完成入驻审核";
}

function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}) {
  const variants = {
    primary:
      "border border-[#174f43] bg-[#174f43] text-white hover:border-[#103e35] hover:bg-[#103e35]",
    secondary:
      "border border-[#cbd7d3] bg-white text-[#193b34] hover:border-[#8ea8a1] hover:bg-[#f7faf9]",
    ghost:
      "border border-transparent bg-transparent text-[#48635d] hover:bg-[#edf3f1] hover:text-[#173f36]",
    danger:
      "border border-[#b83b3b] bg-[#b83b3b] text-white hover:border-[#962e2e] hover:bg-[#962e2e]",
  };
  const sizes = size === "sm" ? "min-h-9 px-3 text-xs" : "min-h-11 px-4 text-sm";
  return (
    <button
      type={type}
      className={`client-button client-button--${variant} inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45 ${variants[variant]} ${sizes} ${className}`}
      {...props}
    />
  );
}

function StatusBadge({ status }: { status: string }) {
  let style = "border-[#cbd7d3] bg-[#f2f6f5] text-[#47625c]";
  if (status === "已完成" || /通过|到账|成功|正常|已入选|已接受/.test(status)) {
    style = "border-[#acd6c7] bg-[#e9f7f1] text-[#176147]";
  } else if (status === "制作") {
    style = "border-[#b9d8ea] bg-[#edf7fc] text-[#176383]";
  } else if (status === "审核") {
    style = "border-[#bbbde4] bg-[#f1f1fb] text-[#4e5193]";
  } else if (status === "招募" || status === "延期") {
    style = "border-[#d9c895] bg-[#fbf7e9] text-[#725b17]";
  } else if (status === "已拒绝" || status === "已终止") {
    style = "border-[#e5b7b7] bg-[#fff0f0] text-[#943939]";
  } else if (/返修|待|申请|邀请|招募|审核中|处理中|创作中|提交/.test(status)) {
    style = "border-[#d9c895] bg-[#fbf7e9] text-[#725b17]";
  } else if (/拒绝|失败|冻结|未入选|失效|取消/.test(status)) {
    style = "border-[#e5b7b7] bg-[#fff0f0] text-[#943939]";
  } else if (/申诉/.test(status)) {
    style = "border-[#bbbde4] bg-[#f1f1fb] text-[#4e5193]";
  }
  return (
    <span className={`client-status-badge inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${style}`}>
      {status}
    </span>
  );
}

function Surface({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "article" | "div";
}) {
  return (
    <Tag className={`client-surface rounded-2xl border border-[#dce5e2] bg-white shadow-[0_1px_2px_rgba(16,54,45,.04)] ${className}`}>
      {children}
    </Tag>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="client-page-header mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#5f7b74]">{eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#132e28] sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#62736f]">{description}</p>
      </div>
      {action}
    </header>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="client-section-header mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-[#173a31]">{title}</h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#687974]">{description}</p>
      </div>
      {action}
    </header>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: IconType;
  title: string;
  description: string;
}) {
  return (
    <div className="client-empty-state flex min-h-64 flex-col items-center justify-center px-6 text-center">
      <span className="mb-4 rounded-2xl bg-[#edf3f1] p-3 text-[#41675f]">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <h3 className="font-semibold text-[#183a32]">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-[#6b7b77]">{description}</p>
    </div>
  );
}

function Metric({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper?: string;
}) {
  return (
    <div className="client-metric min-w-0 rounded-xl border border-[#e1e9e7] bg-[#fbfcfc] p-4">
      <p className="text-xs font-medium text-[#6a7c77]">{label}</p>
      <p className="mt-2 truncate text-xl font-bold tracking-[-0.02em] text-[#173c33]">{value}</p>
      {helper ? <p className="mt-1 text-xs text-[#81908c]">{helper}</p> : null}
    </div>
  );
}

function Dialog({
  open,
  title,
  description,
  children,
  onClose,
  footer,
  danger = false,
  width = "max-w-lg",
}: {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  danger?: boolean;
  width?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#10251f]/45 p-3 backdrop-blur-[1px] sm:items-center"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-dialog-title"
        className={`client-dialog max-h-[90vh] w-full ${width} overflow-y-auto rounded-2xl border border-[#d5e0dc] bg-white p-5 shadow-[0_20px_60px_rgba(15,42,35,.24)] sm:p-6`}
      >
        <div className="flex items-start gap-4">
          <span
            className={`rounded-xl p-2.5 ${
              danger ? "bg-[#fff0f0] text-[#a53e3e]" : "bg-[#eaf3f0] text-[#235d50]"
            }`}
          >
            {danger ? <AlertTriangle className="h-5 w-5" aria-hidden /> : <ShieldCheck className="h-5 w-5" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="client-dialog-title" className="text-lg font-bold text-[#17352e]">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm leading-6 text-[#6c7d78]">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="rounded-lg p-2 text-[#657973] transition hover:bg-[#eef3f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {children ? <div className="mt-5">{children}</div> : null}
        {footer ? <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div> : null}
      </div>
    </div>
  );
}

function TaskDetailPage({
  task,
  timeZone,
  backLabel,
  onBack,
  action,
  alert,
  isLoggedIn = true,
  onRequireLogin,
}: {
  task: TaskView;
  timeZone: string;
  backLabel: string;
  onBack: () => void;
  action?: ReactNode;
  alert?: ReactNode;
  isLoggedIn?: boolean;
  onRequireLogin?: () => void;
}) {
  const referenceFileName = `${task.id}_任务需求说明.docx`;
  const [referencePreviewOpen, setReferencePreviewOpen] = useState(false);
  const downloadReference = () => {
    if (!isLoggedIn) {
      onRequireLogin?.();
      return;
    }
    const blob = new Blob(
      [`${task.title}\n\n${task.summary}\n\n项目预算：${formatMoney(task.reward)}`],
      { type: "text/plain;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = referenceFileName.replace(/\.docx$/i, ".txt");
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const remainingDays = Math.max(
    0,
    Math.ceil((Date.parse(task.deadline) - DEMO_NOW_MS) / 86_400_000),
  );
  const remainingText =
    task.status === "招募" ? `报名剩余 ${remainingDays} 天` : "任务状态已更新";
  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#48645e] transition hover:bg-white hover:text-[#153e35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {backLabel}
      </button>

      <Surface className="overflow-hidden">
        <div className="p-6 sm:p-8">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#183b32]">{task.title}</h2>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#74837f]">
            <span>{task.applicants} 人报名</span>
            <span>{formatDate(task.publishedAt, timeZone)} 发布</span>
            <span>商单编号：{task.id}</span>
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#e8f1ee] px-3 py-1.5 text-xs font-bold text-[#285c50]">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            {task.status} · {remainingText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#e2e9e7] bg-[#f8faf9] px-6 py-5 sm:px-8">
          <div className="grid gap-1">
            <span className="text-xs text-[#74837f]">报名截止日期</span>
            <strong className="text-base font-bold text-[#1d4037]">
              {formatDate(task.deadline, timeZone)}
            </strong>
          </div>
          <div className="grid gap-1 border-l border-[#d8e3df] pl-8">
            <span className="text-xs text-[#74837f]">交付日期</span>
            <strong className="text-base font-bold text-[#1d4037]">
              {formatDate(task.deliveryAt, timeZone)}
            </strong>
          </div>
          <div className="grid gap-1 border-l border-[#d8e3df] pl-8">
            <span className="text-xs text-[#74837f]">预算</span>
            <strong className="text-base font-bold text-[#174d40]">{formatMoney(task.reward)}</strong>
          </div>
          <div className="ml-auto flex flex-col items-end gap-2">{action}</div>
        </div>
      </Surface>

      {alert}

      <Surface className="mt-5 overflow-hidden">
        <div className="divide-y divide-[#e5ebe9] p-6 sm:p-8">
          <section className="pb-6">
            <h3 className="text-base font-bold text-[#173b32]">商单详情</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#566a65]">
              <li>项目名称：{task.title}。{task.summary}</li>
              <li>试稿要求：按照任务说明提交指定试稿内容，展示对题材的理解与执行思路。</li>
              <li>计费方式：公开预算 {formatMoney(task.reward)}，完成验收后按约结算。</li>
              <li>
                任务阶段：报名后按要求完成内容交付，交付截止{" "}
                {formatDate(task.deliveryAt, timeZone)}。
              </li>
            </ol>
          </section>
          <section className="py-6">
            <h3 className="text-base font-bold text-[#173b32]">交付要求</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#566a65]">
              <li>
                在 {formatDate(task.deliveryAt, timeZone)} 前完成任务要求的全部内容并提交可审核文件。
              </li>
              <li>
                交付物格式：{task.deliveryFormats.join("、")}；每次提交应保持文件结构完整，并按照运营反馈进行修改。
              </li>
              <li>需保留源文件与素材授权证明，历史版本不可覆盖。</li>
            </ol>
          </section>
          <section className="py-6">
            <h3 className="text-base font-bold text-[#173b32]">平台要求</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#566a65]">
              <li>所有产出内容需遵守法律法规、平台运营规则及版权要求。</li>
              <li>不得提交第三方侵权素材、违法违规内容或未经授权的个人信息。</li>
              <li>试稿通过后进入制作阶段；运营上传完整剧本后开放在线只读权限。</li>
            </ol>
          </section>
          <section className="pt-6">
            <h3 className="text-base font-bold text-[#173b32]">参考</h3>
            <div className="group relative mt-3 inline-flex items-center gap-3 rounded-xl border border-[#d8e3df] bg-[#f5f8f7] p-3 pr-5 transition hover:border-[#9fc1b6] hover:bg-[#eef7f3]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#2b7667] text-white">
                <FileText className="h-5 w-5" aria-hidden />
              </span>
              <span className="grid gap-0.5 pr-2">
                <strong className="text-sm font-bold text-[#2b4b43]">
                  {task.id}_任务需求说明.docx
                </strong>
                <small className="text-xs text-[#7b8a85]">32.02 KB · 公开摘要版</small>
              </span>
              <div className="absolute inset-y-0 right-2 flex items-center gap-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => setReferencePreviewOpen(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-white px-2.5 text-xs font-semibold text-[#285c50] shadow-sm ring-1 ring-[#c8dcd5] transition hover:bg-[#e8f4ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                  预览
                </button>
                <button
                  type="button"
                  onClick={downloadReference}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#2b7667] px-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#205d52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  下载
                </button>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#7b8a85]">
              此页仅展示报名所需的公开摘要；完整剧本仅向最终领取人开放。
            </p>
          </section>
        </div>
      </Surface>

      <Dialog
        open={referencePreviewOpen}
        title="参考文件预览"
        description={`${referenceFileName} · 公开任务摘要`}
        onClose={() => setReferencePreviewOpen(false)}
        footer={
          <button
            type="button"
            onClick={() => setReferencePreviewOpen(false)}
            className="client-button client-button--secondary inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-semibold"
          >
            关闭
          </button>
        }
      >
        <div className="rounded-xl border border-[#d8e3df] bg-[#f8faf9] p-4 text-sm leading-7 text-[#536a63]">
          <p className="font-bold text-[#204b40]">{task.title}</p>
          <p className="mt-3">{task.summary}</p>
          <p className="mt-3">项目预算：{formatMoney(task.reward)}</p>
          <p className="mt-3 text-xs text-[#7b8a85]">此处为参考文件 Mock 预览内容。</p>
        </div>
      </Dialog>
    </div>
  );
}

function LoginModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog
      open={open}
      title="登录后开始接单"
      description="登录后即可报名任务并管理创作进度。"
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!email.trim() || !email.includes("@") || !password.trim()) {
            setError("请输入有效邮箱和密码");
            return;
          }
          setError("");
          onSuccess(email.trim());
        }}
      >
        <label className="block text-sm font-semibold text-[#274a40]">
          邮箱
          <span className="relative mt-2 block">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a9a95]" aria-hidden />
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              className="h-11 w-full rounded-xl border border-[#cbd8d4] pl-10 pr-3 text-sm outline-none transition focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
              autoFocus
            />
          </span>
        </label>
        <label className="block text-sm font-semibold text-[#274a40]">
          密码
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="请输入密码"
            className="mt-2 h-11 w-full rounded-xl border border-[#cbd8d4] px-3 text-sm outline-none transition focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
          />
        </label>
        {error ? <p className="rounded-lg bg-[#fff1ef] px-3 py-2 text-xs text-[#963f35]">{error}</p> : null}
        <Button type="submit" className="w-full">邮箱登录</Button>
        <p className="text-center text-xs leading-5 text-[#7b8a85]">登录即表示你同意平台服务协议与隐私政策</p>
      </form>
    </Dialog>
  );
}

interface HistoryWorkDraft {
  id: string;
  title: string;
  description: string;
  file: File | null;
}

type OnboardingApplicationStatus =
  | "not_submitted"
  | "pending"
  | "supplement"
  | "approved"
  | "rejected";

interface OnboardingHistoryRecord {
  id: string;
  attempt: number;
  submittedAt: string;
  status: string;
  reviewNote: string;
  materials: Array<{
    name: string;
    size: string;
    category: string;
  }>;
}

const MAX_ONBOARDING_ATTEMPTS = 3;

function getOnboardingStatus(
  review: ClientPortalMockFlags["onboardingReview"],
): OnboardingApplicationStatus {
  return review ?? "not_submitted";
}

function OnboardingModal({
  open,
  onClose,
  onSubmitted,
  submissionKind = "initial",
  attemptNumber = 1,
}: {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
  submissionKind?: "initial" | "supplement" | "resubmit";
  attemptNumber?: number;
}) {
  const [works, setWorks] = useState<HistoryWorkDraft[]>([
    { id: "work-1", title: "", description: "", file: null },
  ]);
  const [error, setError] = useState("");

  const updateWork = (id: string, patch: Partial<HistoryWorkDraft>) => {
    setWorks((current) => current.map((work) => work.id === id ? { ...work, ...patch } : work));
  };

  const copy = {
    initial: {
      title: "提交历史作品入驻审核",
      description: "首次接单前需要提交至少 1 个历史作品，审核通过后才能报名和领取任务。",
      action: "提交入驻审核",
    },
    supplement: {
      title: "补充入驻申请材料",
      description: "请根据审核意见补充完整材料，重新提交后将进入新一轮审核。",
      action: "补充并重新提交",
    },
    resubmit: {
      title: "重新提交入驻申请",
      description: "请修改未通过的申请材料并重新提交，每个账号最多可提交 3 次。",
      action: "修改后重新提交",
    },
  }[submissionKind];

  return (
    <Dialog
      open={open}
      title={copy.title}
      description={copy.description}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (works.some((work) => !work.title.trim() || !work.description.trim() || !work.file)) {
            setError("请补全每个作品的名称、说明并上传作品文件");
            return;
          }
          setError("");
          onSubmitted();
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-[#274a40]">作品资料</p>
            <p className="mt-1 text-xs text-[#7b8a85]">最多提交 3 个，可上传图片、视频或压缩包</p>
          </div>
          <button
            type="button"
            disabled={works.length >= 3}
            onClick={() => setWorks((current) => [...current, { id: `work-${current.length + 1}`, title: "", description: "", file: null }])}
            className="min-h-9 rounded-lg border border-[#cbd8d4] px-3 text-xs font-semibold text-[#2b7667] transition hover:bg-[#f1f7f4] disabled:opacity-40"
          >
            添加作品
          </button>
        </div>
        <div className="max-h-[42vh] space-y-3 overflow-y-auto pr-1">
          {works.map((work, index) => (
            <div key={work.id} className="rounded-xl border border-[#dce7e3] bg-[#fbfdfc] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-[#55736a]">作品 {index + 1}</span>
                {works.length > 1 ? (
                  <button type="button" onClick={() => setWorks((current) => current.filter((item) => item.id !== work.id))} className="text-xs font-semibold text-[#a04c42] hover:underline">移除</button>
                ) : null}
              </div>
              <input value={work.title} onChange={(event) => updateWork(work.id, { title: event.target.value })} placeholder="作品名称" className="h-10 w-full rounded-lg border border-[#cbd8d4] px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15" />
              <textarea value={work.description} onChange={(event) => updateWork(work.id, { description: event.target.value })} placeholder="简要说明作品类型、你的职责和完成时间" rows={2} className="mt-2 w-full resize-none rounded-lg border border-[#cbd8d4] px-3 py-2 text-sm leading-5 outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15" />
              <label className="mt-2 flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#b8ccc5] px-3 text-xs text-[#55736a] hover:border-[#2b7667] hover:bg-[#f1f8f5]">
                <Upload className="h-4 w-4 text-[#2b7667]" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{work.file?.name ?? "上传作品文件"}</span>
                <input type="file" className="sr-only" accept="image/*,video/*,.zip,.pdf" onChange={(event) => updateWork(work.id, { file: event.target.files?.[0] ?? null })} />
              </label>
            </div>
          ))}
        </div>
        {error ? <p className="rounded-lg bg-[#fff1ef] px-3 py-2 text-xs text-[#963f35]">{error}</p> : null}
        <Button type="submit" className="w-full"><FileCheck2 className="h-4 w-4" aria-hidden />{copy.action}</Button>
        <p className="text-center text-xs leading-5 text-[#7b8a85]">第 {attemptNumber} / {MAX_ONBOARDING_ATTEMPTS} 次提交 · 审核期间可继续预览任务，但暂不可报名接单</p>
      </form>
    </Dialog>
  );
}

function TaskMarket({
  role,
  user,
  taskItems,
  flags,
  timeZone,
  audit,
  notify,
  applicationItems,
  invitationItems,
  onApplicationCreated,
  onRequireLogin,
  onRequireOnboarding,
  isLoggedIn,
  onboardingApproved,
  onboardingPending,
  focusTaskId,
  onOpenWorkbench,
}: SharedPageProps & {
  applicationItems: InvitationView[];
  invitationItems: InvitationView[];
  onApplicationCreated: (taskId: string) => void;
  onRequireLogin: () => void;
  onRequireOnboarding: () => void;
  isLoggedIn: boolean;
  onboardingApproved: boolean;
  onboardingPending: boolean;
  focusTaskId?: string | null;
  onOpenWorkbench?: (taskId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("全部状态");
  const [reward, setReward] = useState("全部报酬");
  const [taskTag, setTaskTag] = useState("全部标签");
  const [deliveryWindow, setDeliveryWindow] = useState("全部期限");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    () => focusTaskId ?? null,
  );
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const existingApplicationTaskIds = useMemo(
    () =>
      new Set(
        applicationItems
          .filter(
            (application) =>
              application.creatorId === user.id &&
              (application.status === "申请中" || application.status === "已入选"),
          )
          .map((application) => application.taskId),
      ),
    [applicationItems, user.id],
  );

  const selectedTask =
    taskItems.find(
      (task) =>
        task.id === selectedTaskId &&
        (task.visibility === "public" || user.stars >= task.minStars),
    ) ?? null;
  const invitedTaskIds = useMemo(
    () => new Set(invitationItems.map((invitation) => invitation.taskId)),
    [invitationItems],
  );
  const publicTasks = useMemo(
    () =>
      taskItems.filter(
        (task) =>
          task.status === "招募" &&
          !invitedTaskIds.has(task.id) &&
          (task.visibility === "public" || user.stars >= task.minStars),
      ),
    [invitedTaskIds, taskItems, user.stars],
  );
  const filtered = useMemo(() => {
    return publicTasks.filter((task) => {
      const matchesQuery = `${task.title} ${task.summary}`.toLowerCase().includes(query.toLowerCase());
      const hasPendingApplication =
        existingApplicationTaskIds.has(task.id) || Boolean(applied[task.id]);
      const matchesStatus =
        status === "全部状态" ||
        (status === "申请中" && hasPendingApplication) ||
        (status === "招募中" && task.status === "招募");
      const matchesReward =
        reward === "全部报酬" ||
        (reward === "500 USDT 以下" && task.reward < 500) ||
        (reward === "500–1000 USDT" && task.reward >= 500 && task.reward <= 1000) ||
        (reward === "1000 USDT 以上" && task.reward > 1000);
      const matchesTag = taskTag === "全部标签" || task.taskTags.includes(taskTag);
      const remainingDays = (Date.parse(task.deliveryAt) - DEMO_NOW_MS) / 86_400_000;
      const matchesWindow =
        deliveryWindow === "全部期限" ||
        (deliveryWindow === "7 天内交付" && remainingDays >= 0 && remainingDays <= 7) ||
        (deliveryWindow === "14 天内交付" && remainingDays >= 0 && remainingDays <= 14);
      return (
        matchesQuery &&
        matchesStatus &&
        matchesReward &&
        matchesTag &&
        matchesWindow
      );
    });
  }, [applied, deliveryWindow, existingApplicationTaskIds, publicTasks, query, reward, status, taskTag]);

  if (selectedTask) {
    const reasons = eligibilityReasons(selectedTask, user, flags, role);
    const alreadyApplied =
      Boolean(applied[selectedTask.id]) || existingApplicationTaskIds.has(selectedTask.id);
    const canApply = reasons.length === 0 && !alreadyApplied;
    return (
      <TaskDetailPage
        task={selectedTask}
        timeZone={timeZone}
        backLabel="返回接单广场"
        onBack={() => setSelectedTaskId(null)}
        isLoggedIn={isLoggedIn}
        onRequireLogin={onRequireLogin}
        alert={
          reasons.length || (isLoggedIn && !onboardingApproved) ? (
            <div className="mt-5 rounded-2xl border border-[#e6c1b8] bg-[#fff5f2] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#8e4336]">
                <ShieldAlert className="h-4 w-4" aria-hidden />
                当前不可报名
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-[#8d5a50]">
                {isLoggedIn && !onboardingApproved ? (
                  <li>{onboardingReviewMessage(flags, onboardingPending)}</li>
                ) : null}
                {reasons.map((reason) => (
                  <li key={reason}>· {reason}</li>
                ))}
              </ul>
            </div>
          ) : null
        }
        action={
          <>
            <Button
              disabled={!canApply && !alreadyApplied}
              onClick={() => {
                if (alreadyApplied) {
                  onOpenWorkbench?.(selectedTask.id);
                  return;
                }
                if (!canApply) return;
                if (!isLoggedIn) {
                  onRequireLogin();
                  return;
                }
                if (!onboardingApproved) {
                  onRequireOnboarding();
                  return;
                }
                setApplied((current) => ({ ...current, [selectedTask.id]: true }));
                audit("client.task.applied", {
                  taskId: selectedTask.id,
                  rightsVersion: selectedTask.rightsVersion,
                  ndaVersion: selectedTask.ndaVersion,
                });
                onApplicationCreated(selectedTask.id);
                notify(
                  `报名已提交；入选后请在 ${formatDate(selectedTask.deliveryAt, timeZone)} 前提交试稿。`,
                );
              }}
            >
              {alreadyApplied ? (
                <>
                  <Upload className="h-4 w-4" aria-hidden />
                  上传
                </>
              ) : (
                "立即报名"
              )}
            </Button>
            {alreadyApplied ? (
              <div className="mt-3 rounded-xl border border-[#f0d78c] bg-[#fffae6] px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-bold text-[#8a6d20]">
                  <Clock3 className="h-4 w-4" aria-hidden />
                  试稿截止时间：{formatDate(selectedTask.deliveryAt, timeZone)}
                </p>
                <p className="mt-1 text-xs text-[#8a7728]">
                  入选后请务必在截止时间前提交试稿内容，逾期视为自动放弃
                </p>
              </div>
            ) : null}
          </>
        }
      />
    );
  }

  const taskStatuses = ["招募中", "申请中"];
  return (
    <div>
      <PageHeader
        eyebrow="Discover work"
        title="接单广场"
        description="浏览公开任务的名称、价格与报名截止时间，进入详情后即可报名。"
        action={
          <div className="flex items-center gap-2 rounded-xl border border-[#d8e3df] bg-white px-3 py-2 text-xs text-[#536e67]">
            <BadgeCheck className="h-4 w-4 text-[#2a6f5f]" aria-hidden />
            当前 {user.stars || "未评级"} 星
          </div>
        }
      />

      <Surface className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_repeat(4,minmax(132px,auto))]">
          <label className="relative block">
            <span className="sr-only">搜索任务</span>
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#71837e]" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索标题或公开摘要"
              className="min-h-11 w-full rounded-lg border border-[#ccd9d5] bg-white pl-10 pr-3 text-sm text-[#1d3c35] outline-none transition placeholder:text-[#8a9894] focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
          {[
            {
              label: "报酬",
              value: reward,
              onChange: setReward,
              options: ["全部报酬", "500 USDT 以下", "500–1000 USDT", "1000 USDT 以上"],
            },
            {
              label: "项目标签",
              value: taskTag,
              onChange: setTaskTag,
              options: ["全部标签", "急单", "精品"],
            },
            {
              label: "交付期限",
              value: deliveryWindow,
              onChange: setDeliveryWindow,
              options: ["全部期限", "7 天内交付", "14 天内交付"],
            },
            {
              label: "状态",
              value: status,
              onChange: setStatus,
              options: ["全部状态", ...taskStatuses],
            },
          ].map((filter) => (
            <label key={filter.label} className="relative">
              <span className="sr-only">{filter.label}</span>
              <select
                value={filter.value}
                onChange={(event) => filter.onChange(event.target.value)}
                className="min-h-11 w-full appearance-none rounded-lg border border-[#ccd9d5] bg-white px-3 pr-9 text-sm font-medium text-[#405b55] outline-none transition focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
              >
                {filter.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[#71837e]" aria-hidden />
            </label>
          ))}
        </div>
      </Surface>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-[#647772]">
          找到 <strong className="font-bold text-[#274b42]">{filtered.length}</strong> 个任务
        </p>
        <p className="hidden text-xs text-[#7d8b87] sm:block">时间按 {timeZone} 显示</p>
      </div>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((task) => {
            const reasons = eligibilityReasons(task, user, flags, role);
            const cardReasons = reasons.filter((reason) => reason !== "任务当前不接受公开报名");
            const hasPendingApplication =
              existingApplicationTaskIds.has(task.id) || Boolean(applied[task.id]);
            const displayStatus = hasPendingApplication
              ? "申请中"
              : task.status === "招募"
                ? "招募中"
                : task.status;
            return (
              <article
                key={task.id}
                role="button"
                tabIndex={0}
                aria-label={`查看任务详情：${task.title}`}
                onClick={() => {
                  setSelectedTaskId(task.id);
                  audit("client.task.viewed", { taskId: task.id });
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedTaskId(task.id);
                    audit("client.task.viewed", { taskId: task.id });
                  }
                }}
                className="client-task-card group flex min-h-[286px] cursor-pointer flex-col rounded-2xl border border-[#dbe5e2] bg-white p-5 shadow-[0_1px_2px_rgba(16,54,45,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#aac1bb] hover:shadow-[0_10px_28px_rgba(31,72,62,.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={displayStatus} />
                    {task.visibility === "qualified" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#b9d8ce] bg-[#eef8f3] px-2.5 py-1 text-xs font-semibold text-[#176548]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                        资格可见
                      </span>
                    ) : null}
                    {task.taskTags.includes("急单") ? (
                      <span className="inline-flex items-center rounded-full border border-[#f0c58d] bg-[#fff6e8] px-2.5 py-1 text-xs font-semibold text-[#9a5a10]">
                        急单
                      </span>
                    ) : null}
                    {task.taskTags.includes("精品") ? (
                      <span className="inline-flex items-center rounded-full border border-[#b9d8ce] bg-[#eef8f3] px-2.5 py-1 text-xs font-semibold text-[#176548]">
                        精品
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#6d7e79]">{task.minStars} 星起</span>
                </div>
                <h2 className="mt-5 text-lg font-bold leading-7 tracking-[-0.02em] text-[#183b32]">{task.title}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#677873]">{task.summary}</p>
                <div className="mt-auto border-t border-[#e5ebe9] pt-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#7a8985]">任务报酬</p>
                      <p className="mt-1 text-lg font-bold text-[#174d40]">{formatMoney(task.reward)}</p>
                    </div>
                    <div className="text-right text-xs leading-5 text-[#74837f]">
                      <p>{task.applicants} 人报名</p>
                      <p>{formatDate(task.deadline, timeZone)} 报名截止</p>
                      <p>{formatDate(task.deliveryAt, timeZone)} 交付</p>
                    </div>
                  </div>
                  {cardReasons.length ? (
                    <p
                      className="mt-3 flex items-center justify-center gap-1 truncate text-xs text-[#9b574b]"
                      title={cardReasons.join("；")}
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      {cardReasons[0]}
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Surface>
          <EmptyState icon={Search} title="没有匹配的任务" description="尝试放宽题材、报酬或状态筛选条件。" />
        </Surface>
      )}
    </div>
  );
}

function InvitationCenter({
  role,
  user,
  taskItems,
  flags,
  timeZone,
  audit,
  notify,
  invitationItems,
  onInvitationAccepted,
  onInvitationRaceLost,
  isLoggedIn = true,
  onboardingApproved = true,
  onboardingPending = false,
}: SharedPageProps & {
  invitationItems: InvitationView[];
  onInvitationAccepted: (
    invitationId: string,
    taskId: string,
    creatorId: string,
  ) => void;
  onInvitationRaceLost: (taskId: string) => void;
  isLoggedIn?: boolean;
  onboardingApproved?: boolean;
  onboardingPending?: boolean;
}) {
  const [tab, setTab] = useState("待接受");
  const [viewing, setViewing] = useState<InvitationView | null>(null);
  const [localStatus, setLocalStatus] = useState<Record<string, string>>({});
  const [raceLost, setRaceLost] = useState(false);
  const tabs = ["待接受", "已接受", "已拒绝", "已过期"];
  const scoped = invitationItems.filter(
    (item) =>
      item.kind === "invitation" &&
      (!item.creatorId || item.creatorId === user.id),
  );

  const isPendingInvitation = (status: string) => /待|邀请中|未接受/.test(status);
  const matchesTab = (item: InvitationView) => {
    const currentStatus = localStatus[item.id] ?? item.status;
    if (tab === "待接受") return isPendingInvitation(currentStatus);
    if (tab === "已接受") return /已接受|领取成功/.test(currentStatus);
    if (tab === "已拒绝") return /他人领取|失效|已拒绝/.test(currentStatus);
    return /过期/.test(currentStatus);
  };
  const visible = scoped.filter(matchesTab);

  function computeBlockReasons(invitation: InvitationView) {
    const task = taskItems.find((item) => item.id === invitation.taskId);
    const blockReasons: string[] = [];
    if (role !== "creator" && role !== "super_admin") {
      blockReasons.push("当前演示角色没有接受创作者邀请的权限");
    }
    if (flags.permissionDenied) {
      blockReasons.push("开发者面板已模拟权限策略拒绝");
    }
    if (
      invitation.kind !== "invitation" ||
      !/待|邀请中|未接受/.test(localStatus[invitation.id] ?? invitation.status)
    ) {
      blockReasons.push("该记录不是可接受的有效邀请");
    }
    if (!task || task.status !== "招募") {
      blockReasons.push("任务当前不在邀请领取阶段");
    }
    if (task && user.stars < task.minStars) {
      blockReasons.push(`需要 ${task.minStars} 星，当前为 ${user.stars || "未评级"} 星`);
    }
    if (Date.parse(invitation.expiresAt) < DEMO_NOW_MS) blockReasons.push("邀请已过期");
    return { task, blockReasons };
  }

  function confirmAccept() {
    if (!viewing) return;
    const { blockReasons } = computeBlockReasons(viewing);
    if (blockReasons.length) {
      audit("client.invitation.permission_denied", {
        invitationId: viewing.id,
        role,
        reasons: blockReasons.join("|"),
      });
      notify(blockReasons[0], "danger");
      setViewing(null);
      return;
    }
    const lost =
      flags.invitationRace === "lost" ||
      flags.inviteOutcome === "claimed" ||
      flags.invitationRaceResult === "lost" ||
      flagIsTrue(flags, "invitationAlreadyClaimed");
    if (lost) {
      setLocalStatus((current) => {
        const next = { ...current };
        invitationItems
          .filter((item) => item.taskId === viewing.taskId)
          .forEach((item) => {
            next[item.id] = "他人领取，邀请失效";
          });
        return next;
      });
      setRaceLost(true);
      onInvitationRaceLost(viewing.taskId);
      audit("client.invitation.accept_denied", {
        invitationId: viewing.id,
        reason: "atomic_lock_lost",
      });
      notify("任务刚刚被其他创作者领取，本次邀请已失效。", "warning");
    } else {
      setLocalStatus((current) => {
        const next = { ...current };
        invitationItems
          .filter((item) => item.taskId === viewing.taskId)
          .forEach((item) => {
            next[item.id] =
              item.id === viewing.id
                ? "已接受，领取成功"
                : "他人领取，邀请失效";
          });
        return next;
      });
      audit("client.invitation.accepted", {
        invitationId: viewing.id,
        taskId: viewing.taskId,
        lock: "mock_atomic_lock",
      });
      onInvitationAccepted(viewing.id, viewing.taskId, user.id);
      notify("领取成功，任务已进入制作状态。");
      setTab("已接受");
    }
    setViewing(null);
  }

  function confirmReject() {
    if (!viewing) return;
    setLocalStatus((current) => ({ ...current, [viewing.id]: "已拒绝" }));
    audit("client.invitation.rejected", {
      invitationId: viewing.id,
      taskId: viewing.taskId,
    });
    notify("已拒绝该定向邀请。");
    setViewing(null);
  }

  if (viewing) {
    const { task, blockReasons } = computeBlockReasons(viewing);
    const itemStatus = localStatus[viewing.id] ?? viewing.status;
    const stillPending = isPendingInvitation(itemStatus);
    const canAccept = stillPending && blockReasons.length === 0;
    const visibleBlockReasons = stillPending ? blockReasons : [];
    if (!task) return null;
    return (
      <TaskDetailPage
        task={task}
        timeZone={timeZone}
        backLabel="返回邀请列表"
        onBack={() => setViewing(null)}
        isLoggedIn={isLoggedIn}
        onRequireLogin={() => notify("请先登录后下载资料", "warning")}
        alert={
          visibleBlockReasons.length ? (
            <div className="mt-5 rounded-2xl border border-[#e6c1b8] bg-[#fff5f2] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#8e4336]">
                <ShieldAlert className="h-4 w-4" aria-hidden />
                当前不可接收
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-[#8d5a50]">
                {false ? (
                  <li>{onboardingReviewMessage(flags, onboardingPending)}</li>
                ) : null}
                {isLoggedIn && !onboardingApproved ? (
                  <li>{onboardingReviewMessage(flags, onboardingPending)}</li>
                ) : null}
                {visibleBlockReasons.map((reason) => (
                  <li key={reason}>· {reason}</li>
                ))}
              </ul>
            </div>
          ) : null
        }
        action={
          stillPending ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={confirmReject}>
                拒绝
              </Button>
              <Button disabled={!canAccept} onClick={confirmAccept}>
                <LockKeyhole className="h-4 w-4" aria-hidden />
                接收邀请
              </Button>
            </div>
          ) : (
            <span className="rounded-lg bg-[#f2f5f4] px-3 py-2 text-xs font-semibold text-[#768681]">
              仅支持查看
            </span>
          )
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Direct invitations"
        title="邀请列表"
        description="这里只展示运营定向发来的任务；接受后会自动进入任务中心。"
      />
      {raceLost ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#e3c2b9] bg-[#fff4f1] p-4 text-sm text-[#83483d]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">任务已被其他用户领取</p>
            <p className="mt-1 leading-5">系统在同一原子锁内只允许一人成功，其他邀请已立即失效。</p>
          </div>
          <button
            type="button"
            aria-label="关闭提醒"
            onClick={() => setRaceLost(false)}
            className="ml-auto rounded-md p-1 hover:bg-[#f4e3de] focus-visible:outline-none focus-visible:ring-2"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}

      <Surface className="overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-[#e1e9e7] px-3 pt-3 sm:px-5">
          {tabs.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setTab(item)}
              className={`min-h-11 shrink-0 rounded-t-lg border-b-2 px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                tab === item
                  ? "border-[#1f6657] bg-[#f5f9f8] text-[#174d40]"
                  : "border-transparent text-[#71817d] hover:bg-[#f7faf9] hover:text-[#36594f]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="p-4 sm:p-5">
          {visible.length ? (
            <div className="space-y-3">
              {visible.map((invitation) => {
                const task = taskItems.find((item) => item.id === invitation.taskId) ?? taskItems[0];
                const itemStatus = localStatus[invitation.id] ?? invitation.status;
                if (!task) return null;
                return (
                  <article
                    key={invitation.id}
                    className="rounded-xl border border-[#dfe7e5] p-4 transition hover:border-[#b5c9c3] sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={itemStatus} />
                          <span className="text-xs text-[#71827d]">{task.type}</span>
                        </div>
                        <h2 className="mt-3 font-bold text-[#1b4137]">{task.title}</h2>
                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#667873]">{task.summary}</p>
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#667a74]">
                          <span className="inline-flex items-center gap-1.5">
                            <CircleDollarSign className="h-4 w-4" aria-hidden />
                            {formatMoney(task.reward)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-4 w-4" aria-hidden />
                            {invitation.kind === "invitation"
                              ? `${formatDate(invitation.expiresAt, timeZone)} 过期`
                              : `${formatDate(invitation.expiresAt, timeZone)} 申请`}
                          </span>
                        </div>
                      </div>
                      <Button
                        className="shrink-0"
                        variant={isPendingInvitation(itemStatus) ? "primary" : "secondary"}
                        onClick={() => setViewing(invitation)}
                      >
                        查看详情
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Mail} title={`暂无${tab}记录`} description="当任务状态更新后，结果会清晰保留在对应分类中。" />
          )}
        </div>
      </Surface>
    </div>
  );
}

const ACCOUNT_LEVEL_RULES = [
  ["1 星", "注册即获得", "—", "—"],
  ["2 星", "完成 ≥ 1 个任务", "≥ 3.5 分", "满足任一审核记录"],
  ["3 星", "完成 ≥ 4 个任务", "≥ 3.8 分", "满足任一审核记录"],
  ["4 星", "完成 ≥ 10 个任务", "≥ 4.2 分", "最近 3 次平均分达标"],
  ["5 星", "完成 ≥ 20 个任务", "≥ 4.5 分", "最近 5 次平均分达标"],
] as const;

const ACCOUNT_DOWNGRADE_RULES = [
  ["按时提交不足 7 个", "最近 10 个任务中按时提交少于 7 个，降 1 星。"],
  ["正式驳回达到 3 次", "最近 10 个任务中被正式驳回达到 3 次，降 1 星。"],
  ["创作者原因终止 1 次", "因创作者原因导致项目终止 1 次，立即降 1 星。"],
] as const;

function RatingPage({ user, timeZone }: SharedPageProps) {
  const [showRules, setShowRules] = useState(false);
  const reviewScores = productionUnitReviews
    .map((review) => {
      const unit = productionUnits.find((item) => item.id === review.unitId);
      const project = creationProjects.find((item) => item.id === review.projectId);
      return {
        ...review,
        title: `${project?.title ?? "任务"} · ${unit?.label ?? "审核批次"}`,
        creatorId: unit?.assignedCreatorId,
      };
    })
    .filter((review) => review.creatorId === user.id)
    .sort((a, b) => Date.parse(b.decidedAt) - Date.parse(a.decidedAt));
  const averageReviewScore = reviewScores.length
    ? reviewScores.reduce((total, review) => total + (review.qualityScore ?? 0), 0) / reviewScores.length
    : user.qualityScore > 5
      ? user.qualityScore / 20
      : user.qualityScore;
  const metrics = [
    {
      label: "按时率",
      value: normalizedRate(user.onTimeRate),
      weight: "30%",
      icon: Clock3,
      description: "统计约定时间内完成交付的任务比例，是星级计算中权重最高的履约指标。",
    },
    {
      label: "一次通过率",
      value: normalizedRate(user.firstPassRate),
      weight: "25%",
      icon: CheckCircle2,
      description: "统计首次提交后无需返修即可通过审核的任务比例，体现交付准确度。",
    },
    {
      label: "返修控制",
      value: Math.max(0, 100 - normalizedRate(user.revisionRate)),
      weight: "15%",
      icon: RefreshCw,
      description: "返修次数越少，稳定性得分越高；申诉改判后会自动回滚相应影响。",
    },
    {
      label: "低放弃率",
      value: Math.max(0, 100 - normalizedRate(user.abandonmentRate)),
      weight: "10%",
      icon: ShieldCheck,
      description: "统计已接受任务中未主动放弃的比例，用于衡量长期合作可靠性。",
    },
    {
      label: "审核平均分",
      value: normalizedRate(user.qualityScore),
      weight: "20%",
      icon: Star,
      description: `当前审核平均分为 ${averageReviewScore.toFixed(1)} / 5，每次审核结果都会同步计入等级参考。`,
    },
  ];
  const [selectedMetric, setSelectedMetric] = useState(metrics[0].label);
  const activeMetric =
    metrics.find((metric) => metric.label === selectedMetric) ?? metrics[0];
  const nextStar = Math.min(5, Math.max(1, user.stars + 1));
  const progressToNext =
    user.stars >= 5 ? 100 : Math.min(92, 58 + (user.completed % 31));

  return (
    <div className="rating-center">
      <PageHeader
        eyebrow="Performance"
        title="星级与履约记录"
        description="查看当前创作者等级、履约表现与星级变化，了解每一项指标如何影响任务申请权限。"
        action={
          <Button variant="secondary" onClick={() => setShowRules((value) => !value)}>
            <FileText className="h-4 w-4" aria-hidden />
            {showRules ? "收起规则" : "查看等级规则"}
          </Button>
        }
      />

      <Surface className="rating-hero overflow-hidden">
        <div className="rating-hero__main">
          <div className="rating-hero__badge" aria-hidden>
            <Star className="h-7 w-7 fill-current" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#71827d]">当前创作者等级</p>
            <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1">
              <span className="text-5xl font-bold tracking-[-0.07em] text-[#174d40]">{user.stars || "—"}</span>
              <span className="pb-1.5 text-sm font-semibold text-[#60746e]">星创作者</span>
            </div>
            <div className="mt-3 flex gap-1" aria-label={`当前 ${user.stars} 星`}>
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  className={`h-[18px] w-[18px] ${
                    index < user.stars
                      ? "fill-[#f3b63e] text-[#f3b63e]"
                      : "fill-[#e3e8e6] text-[#d4ddda]"
                  }`}
                  aria-hidden
                />
              ))}
            </div>
          </div>
          <div className="rating-hero__stats">
            <div><strong>{user.completed}</strong><span>完成任务</span></div>
            <div><strong>{normalizedRate(user.onTimeRate)}%</strong><span>按时交付</span></div>
            <div><strong>{nextStar} 星</strong><span>最高可申请</span></div>
          </div>
        </div>
        <div className="rating-hero__progress">
          <div className="flex items-center justify-between gap-4 text-xs">
            <span className="font-semibold text-[#405d56]">
              {user.stars >= 5
                ? "已达到最高等级"
                : `距离 ${nextStar} 星还差少量稳定履约表现`}
            </span>
            <span className="font-bold text-[#2b7667]">{progressToNext}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/80">
            <div
              className="h-full rounded-full bg-[#0867f5]"
              style={{ width: `${progressToNext}%` }}
            />
          </div>
        </div>
      </Surface>

      <section className="mt-5" aria-labelledby="rating-metrics-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 id="rating-metrics-title" className="text-lg font-bold text-[#1b4037]">履约表现</h2>
            <p className="mt-1 text-sm text-[#71817d]">点击指标卡查看计算含义与当前权重。</p>
          </div>
          <span className="hidden text-xs text-[#71817d] sm:block">Rating-2026.4</span>
        </div>
        <div className="rating-metric-grid">
          {metrics.map(({ icon: Icon, ...metric }) => (
            <button
              key={metric.label}
              type="button"
              aria-pressed={selectedMetric === metric.label}
              onClick={() => setSelectedMetric(metric.label)}
              className={`rating-metric-card ${
                selectedMetric === metric.label ? "is-active" : ""
              }`}
            >
              <span className="rating-metric-card__icon">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[#34574e]">{metric.label}</span>
                  <span className="text-lg font-bold text-[#1e5c4e]">{metric.value}%</span>
                </span>
                <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[#e4ebe9]">
                  <span
                    className="block h-full rounded-full bg-[#2b7667]"
                    style={{ width: `${Math.max(4, Math.min(100, metric.value))}%` }}
                  />
                </span>
                <span className="mt-2 block text-[11px] text-[#82908c]">
                  规则权重 {metric.weight}
                </span>
              </span>
            </button>
          ))}
        </div>
        <div className="rating-metric-detail" role="status" aria-live="polite">
          <span className="rating-metric-detail__score">{activeMetric.value}</span>
          <div>
            <p className="font-bold text-[#1b4037]">
              {activeMetric.label} · 当前权重 {activeMetric.weight}
            </p>
            <p className="mt-1 text-sm leading-6 text-[#687a75]">
              {activeMetric.description}
            </p>
          </div>
        </div>
      </section>

      {showRules ? (
        <Surface className="rating-rules mt-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-bold text-[#1b4037]">账号等级规则</h2>
              <p className="mt-1 text-sm leading-6 text-[#71817d]">
                升级只看完成任务数和审核平均分；达到下一等级条件后自动升级，无需同时满足额外履约门槛。
              </p>
            </div>
            <StatusBadge status="当前规则" />
          </div>

          <div className="rating-rule-table-wrap mt-5">
            <table className="rating-rule-table">
              <thead>
                <tr>
                  <th>星级</th>
                  <th>完成任务</th>
                  <th>审核平均分</th>
                  <th>评分要求</th>
                </tr>
              </thead>
              <tbody>
                {ACCOUNT_LEVEL_RULES.map((rule) => (
                  <tr key={rule[0]} className={rule[0] === `${user.stars} 星` ? "is-current" : ""}>
                    <th scope="row">
                      <span className="rating-rule-star"><Star className="h-4 w-4 fill-current" aria-hidden />{rule[0]}</span>
                      {rule[0] === `${user.stars} 星` ? <small>当前等级</small> : null}
                    </th>
                    {rule.slice(1).map((value, index) => <td key={`${rule[0]}-${index}`}>{value}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rating-rule-note mt-3">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            <p>未满 10 个任务时，驳回和终止次数按全部历史任务计算。</p>
          </div>

          <div className="mt-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#a45b21]" aria-hidden />
              <div>
                <h3 className="text-sm font-bold text-[#1b4037]">降级规则</h3>
                <p className="mt-0.5 text-xs text-[#71817d]">每次任务完成、驳回或项目终止后，重新判断最近 10 个任务。</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
            {ACCOUNT_DOWNGRADE_RULES.map(([title, description], index) => (
              <div key={title} className="rating-rule-card">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p className="text-sm font-bold text-[#35574e]">{title}</p>
                <p className="mt-2 text-xs leading-5 text-[#70817c]">{description}</p>
              </div>
            ))}
            </div>
          </div>
        </Surface>
      ) : null}

      <Surface className="mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e1e9e7] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#1b4037]">每次审核评分</h2>
            <p className="mt-1 text-xs text-[#71817d]">审核完成后会记录评分，并纳入账号等级的平均分计算。</p>
          </div>
          <span className="rounded-full bg-[#edf7f3] px-3 py-1 text-xs font-bold text-[#176147]">
            当前平均 {averageReviewScore.toFixed(1)} / 5
          </span>
        </div>
        {reviewScores.length ? (
          <div className="divide-y divide-[#e6ecea]">
            {reviewScores.map((review) => (
              <div key={review.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#274b42]">{review.title}</p>
                  <p className="mt-1 text-xs text-[#7b8b86]">{formatDate(review.decidedAt, timeZone)}</p>
                </div>
                <StatusBadge status={review.decision === "approved" ? "已通过" : "未通过"} />
                <strong className="text-base text-[#1d6352]">{(review.qualityScore ?? 0).toFixed(1)} / 5</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-[#73827e]">完成首次审核后，评分记录会显示在这里。</p>
        )}
      </Surface>

      <Surface className="rating-history mt-5 overflow-hidden">
        <div className="border-b border-[#e1e9e7] px-5 py-4">
          <h2 className="font-bold text-[#1b4037]">星级变化记录</h2>
          <p className="mt-1 text-xs text-[#71817d]">只展示会影响等级或申请权限的关键节点。</p>
        </div>
        <div className="divide-y divide-[#e6ecea]">
          {[
            {
              date: "2026-07-18 10:24",
              change: `${Math.max(0, user.stars - 1)} → ${user.stars} 星`,
              reason: "连续 5 个任务按时交付，质量评分稳定",
              version: "Rating-2026.4",
              promoted: true,
            },
            {
              date: "2026-05-02 08:16",
              change: `保持 ${Math.max(1, user.stars - 1)} 星`,
              reason: "一次返修已完成，未触发等级变化",
              version: "Rating-2026.3",
              promoted: false,
            },
          ].map((record) => (
            <div key={record.date} className="rating-history__item">
              <span className={`rating-history__dot ${record.promoted ? "is-promoted" : ""}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`font-bold ${record.promoted ? "text-[#276251]" : "text-[#405d56]"}`}>
                    {record.change}
                  </p>
                  <span className="text-xs text-[#82908c]">{record.date}</span>
                </div>
                <p className="mt-1 text-sm text-[#687a75]">{record.reason}</p>
                <p className="mt-2 text-[11px] font-semibold text-[#82908c]">{record.version}</p>
              </div>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}

function WalletPage({
  role,
  user,
  flags,
  timeZone,
  audit,
  notify,
  withdrawalItems,
  embedded = false,
}: SharedPageProps & { withdrawalItems: WithdrawalView[]; embedded?: boolean }) {
  const isFullAccessDemo = role === "super_admin";
  const records = withdrawalItems.filter(
    (item) => isFullAccessDemo || !item.creatorId || item.creatorId === user.id,
  );
  const balanceRecord = balances.find((item) => item.creatorId === user.id);
  const paid =
    balanceRecord?.totalPaid ??
    (isFullAccessDemo ? 12800 : undefined) ??
    records
      .filter((item) => /到账|成功/.test(item.status))
      .reduce((sum, item) => sum + item.amount, 0);
  const earningRecords = [
    { id: "EARN-2026-081", title: "海外中文书店短视频", date: "2026/08/01 16:20", amount: 720, status: "已入账" },
    { id: "EARN-2026-074", title: "非遗漆器工艺纪录片", date: "2026/07/28 11:05", amount: 1500, status: "已入账" },
    { id: "EARN-2026-069", title: "华人美食铺短视频", date: "2026/07/22 09:48", amount: 860, status: "已入账" },
  ];
  const earningTotal = earningRecords.reduce((sum, item) => sum + item.amount, 0);
  const monthlyEarning = earningRecords
    .filter((item) => item.status === "已入账" && item.date.startsWith("2026/08"))
    .reduce((sum, item) => sum + item.amount, 0);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletDetailsOpen, setWalletDetailsOpen] = useState(false);
  const [earningDetailsOpen, setEarningDetailsOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const network = "TRC20";
  const walletCurrency = "USDT";
  const [address, setAddress] = useState("TYMwiDu22VDSx9Q2juZPq1h4XK8Ww8x1rP");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [walletBound, setWalletBound] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [amount, setAmount] = useState("320");
  const [withdrawPhase, setWithdrawPhase] = useState<"idle" | "review" | "processing" | "paid" | "failed" | "unknown">("idle");
  const [requestId, setRequestId] = useState("");
  const availableBalance = balanceRecord?.available ?? (isFullAccessDemo ? 4280 : 0);
  const recordedWithdrawingBalance =
    balanceRecord?.frozen ??
    records
      .filter((item) => /审核|处理|未知/.test(item.status))
      .reduce((sum, item) => sum + item.amount, 0);
  const withdrawingBalance =
    withdrawPhase === "review" || withdrawPhase === "processing" || withdrawPhase === "unknown"
      ? recordedWithdrawingBalance + (Number(amount) || 0)
      : recordedWithdrawingBalance;
  const roleBlocked = role !== "creator" && role !== "super_admin";
  const withdrawalBlockReasons = [
    ...(flags.permissionDenied ? ["开发者面板已模拟权限策略拒绝"] : []),
    ...(roleBlocked ? ["当前演示角色没有创作者提现权限"] : []),
    ...(availableBalance <= 0 ? ["当前无可提现余额"] : []),
  ];
  const withdrawalBlocked = withdrawalBlockReasons.length > 0;

  function saveWallet(event: FormEvent) {
    event.preventDefault();
    const words = address.trim().split(/\s+/);
    const normalizedAddress = address.trim();
    const secretLike =
      words.length >= 8 ||
      /private|seed|mnemonic|助记词|私钥/i.test(address) ||
      address.includes("\n") ||
      /^(0x)?[0-9a-f]{64}$/i.test(normalizedAddress) ||
      /^(xprv|yprv|zprv|tprv)/i.test(normalizedAddress) ||
      /^[5KL][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(normalizedAddress);
    if (secretLike) {
      setWalletError("禁止输入私钥或助记词。请只填写公开钱包地址。");
      audit("client.wallet.secret_input_blocked", { network });
      return;
    }
    const addressValid = /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(normalizedAddress);
    if (!addressValid) {
      setWalletError("钱包地址格式校验未通过（Mock）。");
      return;
    }
    setWalletError("");
    setWalletBound(true);
    setWalletOpen(false);
    audit("client.wallet.verified", { network, currency: walletCurrency, addressSuffix: address.slice(-4) });
    notify("钱包地址已通过 Mock 验证。");
  }

  async function copyWalletAddress() {
    try {
      await navigator.clipboard.writeText(address);
      audit("client.wallet.address_copied", { network, currency: walletCurrency });
      notify("钱包地址已复制。", "success");
    } catch {
      notify("复制失败，请手动选择钱包地址。", "warning");
    }
  }

  function confirmWithdrawal() {
    if (withdrawPhase !== "idle" && withdrawPhase !== "failed") return;
    const nextRequestId = requestId || `WD-${Date.now().toString().slice(-8)}`;
    setRequestId(nextRequestId);
    if (withdrawalBlocked) {
      setWithdrawPhase("failed");
      audit("client.withdrawal.blocked", {
        requestId: nextRequestId,
        reason: withdrawalBlockReasons.join(";"),
      });
      notify(`提现已阻止：${withdrawalBlockReasons[0]}。`, "danger");
      setWithdrawOpen(false);
      return;
    }
    setWithdrawPhase("processing");
    audit("client.withdrawal.requested", {
      requestId: nextRequestId,
      network,
      amount: Number(amount),
      idempotencyKey: nextRequestId,
    });
    setWithdrawOpen(false);
    notify("提现申请已进入财务复核与 Mock 链上处理。");
    window.setTimeout(() => {
      const result = flags.withdrawalResult ?? flags.chainResult;
      if (result === "failed") setWithdrawPhase("failed");
      else if (result === "unknown" || result === "timeout") setWithdrawPhase("unknown");
      else if (result === "success") setWithdrawPhase("paid");
    }, 900);
  }

  const phaseLabels = {
    idle: "",
    review: "提现审核中",
    processing: "链上处理中",
    paid: "已到账",
    failed: "失败待处理",
    unknown: "状态未知",
  };
  const walletAction = (
    <Button variant="secondary" onClick={() => setWalletOpen(true)}>
      <Wallet className="h-4 w-4" aria-hidden />
      {walletBound ? "管理钱包" : "添加钱包"}
    </Button>
  );

  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="钱包、余额与提现"
          description="审核通过的报酬在申诉期后进入可提现余额；提现需核对链名称、币种、公开钱包地址与金额。"
          action={walletAction}
        />
      ) : (
        <PageHeader
          eyebrow="Balance & payout"
          title="钱包、余额与提现"
          description="审核通过的报酬在申诉期后进入可提现余额；提现需核对链名称、币种、公开钱包地址与金额。"
          action={walletAction}
        />
      )}

      {withdrawalBlockReasons.length ? (
        <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-[#e3c2b9] bg-[#fff4f1] p-4 text-sm text-[#83483d]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">当前不可提现</p>
            <ul className="mt-1 space-y-1">
              {withdrawalBlockReasons.map((reason) => (
                <li key={reason}>· {reason}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="可提现" value={formatMoney(availableBalance)} helper="可发起 Mock 提现" />
        <Metric label="提现中的余额" value={formatMoney(withdrawingBalance)} helper="正在等待打款到账" />
        <Metric label="已提现金额" value={formatMoney(paid || 2840)} helper="历史累计到账" />
        <Metric label="本月收入" value={formatMoney(monthlyEarning)} helper="本月已入账任务收入" />
      </div>

      <Surface className="mt-5 overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#e1e9e7] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#1b4037]">金额获取记录</h2>
            <p className="mt-1 text-xs text-[#75847f]">任务完成并通过审核后产生的收入明细</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setEarningDetailsOpen(true)}>
            <Eye className="h-4 w-4" aria-hidden />
            查看详情
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          {earningRecords.map((item) => (
            <article key={item.id} className="wallet-earning-record">
              <div className="wallet-earning-record__header">
                <div className="wallet-earning-record__identity">
                  <span className="wallet-earning-record__dot"><CheckCircle2 size={14} /></span>
                  <div className="wallet-earning-record__project">
                    <span>项目名称</span>
                    <strong title={item.title}>{item.title}</strong>
                  </div>
                </div>
                <span className="wallet-earning-record__status">{item.status}</span>
              </div>
              <div className="wallet-earning-record__details">
                <p className="wallet-earning-record__time">
                  <CalendarDays size={13} aria-hidden />
                  入账时间 {item.date}
                </p>
                <div className="wallet-earning-record__amount">
                  <span>入账金额</span>
                  <b>+{formatMoney(item.amount)}</b>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Surface>

      <Dialog
        open={earningDetailsOpen}
        title="金额获取记录"
        description={`共 ${earningRecords.length} 笔收入，累计 ${formatMoney(earningTotal)}`}
        onClose={() => setEarningDetailsOpen(false)}
        width="max-w-3xl"
        footer={<Button onClick={() => setEarningDetailsOpen(false)}>关闭</Button>}
      >
        <div className="overflow-hidden rounded-xl border border-[#dce5e2]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-xs text-[#71817d]">
                <tr>
                  <th className="px-4 py-3 font-semibold">项目名称</th>
                  <th className="px-4 py-3 font-semibold">入账时间</th>
                  <th className="px-4 py-3 font-semibold">金额</th>
                  <th className="px-4 py-3 font-semibold">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6ecea] text-[#405d56]">
                {earningRecords.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-4 font-semibold text-[#2e5148]">{item.title}</td>
                    <td className="whitespace-nowrap px-4 py-4">{item.date}</td>
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-[#16765b]">+{formatMoney(item.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-4"><StatusBadge status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Dialog>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Surface className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-[#e1e9e7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-[#1b4037]">提现记录</h2>
              <p className="mt-1 text-xs text-[#75847f]">同一请求与重复回调使用幂等键，不能重复扣款或付款。</p>
            </div>
            <Button
              disabled={
                !walletBound ||
                withdrawalBlocked ||
                withdrawPhase === "processing"
              }
              onClick={() => setWithdrawOpen(true)}
            >
              <CircleDollarSign className="h-4 w-4" aria-hidden />
              申请提现
            </Button>
          </div>

          {withdrawPhase !== "idle" ? (
            <div className="m-5 rounded-xl border border-[#dbe4e1] bg-[#f7faf9] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#71817d]">本地演示请求 {requestId}</p>
                  <p className="mt-1 text-sm font-bold text-[#2e5148]">{formatMoney(Number(amount))} · {network}</p>
                  <p className="mt-1 font-mono text-[11px] text-[#81908c]">
                    {withdrawPhase === "paid" ? "0x8e7a…mock-success" : "交易哈希将在链上提交后生成"}
                  </p>
                </div>
                <StatusBadge status={phaseLabels[withdrawPhase]} />
              </div>
              {withdrawPhase === "unknown" ? (
                <p className="mt-3 text-xs leading-5 text-[#755f24]">节点返回超时。系统将按请求 ID 查询，重复点击不会创建第二笔交易。</p>
              ) : null}
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-xs text-[#71817d]">
                <tr>
                  <th className="px-5 py-3 font-semibold">申请时间</th>
                  <th className="px-4 py-3 font-semibold">链名称</th>
                  <th className="px-4 py-3 font-semibold">币种</th>
                  <th className="px-4 py-3 font-semibold">公开钱包地址</th>
                  <th className="px-5 py-3 font-semibold">金额</th>
                  <th className="px-5 py-3 font-semibold">状态</th>
                  <th className="px-5 py-3 font-semibold">打款备注</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6ecea] text-[#405d56]">
                {records.map((item) => (
                  <tr key={item.id}>
                    <td className="whitespace-nowrap px-5 py-4">{formatDate(item.requestedAt, timeZone)}</td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold">{item.network}</td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold">{item.currency}</td>
                    <td className="max-w-72 break-all px-4 py-4 font-mono text-[11px] leading-5 text-[#63766f]">{item.walletAddress}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-bold">{formatMoney(item.amount)}</td>
                    <td className="px-5 py-4"><StatusBadge status={item.status} /></td>
                    <td className="max-w-44 px-5 py-4 text-xs leading-5 text-[#63766f]">
                      {/失败/.test(item.status)
                        ? "打款失败，待重新处理"
                        : /审核|处理|未知/.test(item.status)
                          ? "等待完成打款"
                          : "任务报酬提现"}
                    </td>
                  </tr>
                ))}
                {!records.length ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-[#74847f]">暂无提现记录</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Surface>

        <aside className="space-y-4">
          <div
            className="wallet-summary-trigger rounded-2xl"
            role="button"
            tabIndex={0}
            aria-label="查看收款钱包详情"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("button, label, input, select, a")) return;
              setWalletDetailsOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setWalletDetailsOpen(true);
              }
            }}
          >
          <Surface className="p-5">
            <h2 className="font-bold text-[#1b4037]">收款钱包</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#f5f8f7] p-3"><p className="text-xs text-[#71817d]">链名称</p><p className="mt-1 font-semibold text-[#35574e]">{network}</p></div>
              <div className="rounded-xl bg-[#f5f8f7] p-3"><p className="text-xs text-[#71817d]">币种</p><p className="mt-1 font-semibold text-[#35574e]">{walletCurrency}</p></div>
            </div>
            <p className="mt-4 text-xs text-[#71817d]">公开钱包地址</p>
            <p className="mt-1 break-all font-mono text-xs font-semibold leading-5 text-[#35574e]">{address}</p>
            <div className="mt-4 rounded-xl border border-dashed border-[#b9d4ca] bg-[#f7fbf9] p-3">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-xs font-bold text-[#35574e]">链地址二维码</p><p className="mt-1 text-[10px] text-[#82908c]">上传后用于快速核对绑定地址</p></div>
                <label className="wallet-qr-upload">{qrCodeUrl ? "更换二维码" : "上传二维码"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) setQrCodeUrl(URL.createObjectURL(file)); }} /></label>
              </div>
              {qrCodeUrl ? <img src={qrCodeUrl} alt="链地址二维码预览" className="wallet-qr-preview" /> : <div className="wallet-qr-placeholder"><UploadCloud className="h-5 w-5" aria-hidden /><span>支持 JPG、PNG</span></div>}
            </div>
            <div className="mt-4 rounded-xl bg-[#fff5f1] p-3 text-xs leading-5 text-[#865247]">
              平台永远不会要求私钥或助记词。钱包地址变更会生成安全与审计记录。
            </div>
          </Surface>
          </div>
        </aside>
      </div>

      <Dialog
        open={walletDetailsOpen}
        title="收款钱包详情"
        description="查看当前绑定的钱包信息，可复制完整公开地址。"
        onClose={() => setWalletDetailsOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWalletDetailsOpen(false)}>关闭</Button>
            <Button onClick={copyWalletAddress}><Copy className="h-4 w-4" aria-hidden />复制地址</Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#dce5e2] bg-[#f7faf9] p-4">
            <p className="text-xs text-[#71817d]">链名称</p>
            <p className="mt-1.5 font-bold text-[#28564a]">{network}</p>
          </div>
          <div className="rounded-xl border border-[#dce5e2] bg-[#f7faf9] p-4">
            <p className="text-xs text-[#71817d]">币种</p>
            <p className="mt-1.5 font-bold text-[#28564a]">{walletCurrency}</p>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-[#cfe0da] bg-[#f2f8f5] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-[#607870]">公开钱包地址</p>
            <StatusBadge status={walletBound ? "已验证" : "未验证"} />
          </div>
          <p className="mt-3 break-all font-mono text-sm font-semibold leading-6 text-[#274f45]">{address}</p>
        </div>
      </Dialog>

      <Dialog
        open={walletOpen}
        title="添加或验证钱包"
        description="仅填写公开钱包地址。此处只做 Mock 格式与链名称校验。"
        onClose={() => setWalletOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWalletOpen(false)}>取消</Button>
            <Button type="submit" form="wallet-form">保存并验证</Button>
          </>
        }
      >
        <form id="wallet-form" onSubmit={saveWallet} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-[#35574e]">链名称</span>
              <span className="mt-2 flex min-h-11 w-full items-center rounded-lg border border-[#d8e3df] bg-[#f4f8f6] px-3 text-sm font-bold text-[#245a4c]">
                {network}
              </span>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-[#35574e]">币种</span>
              <span className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-lg border border-[#d8e3df] bg-[#f4f8f6] px-3 text-sm font-bold text-[#245a4c]">
                <CircleDollarSign className="h-4 w-4" aria-hidden />
                {walletCurrency}
              </span>
            </label>
          </div>
          <label className="block">
            <span className="text-sm font-semibold text-[#35574e]">公开钱包地址</span>
            <input
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                setWalletError("");
              }}
              placeholder="仅输入公开地址"
              autoComplete="off"
              className="mt-2 min-h-11 w-full rounded-lg border border-[#cbd8d4] px-3 font-mono text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
          {walletError ? (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-[#fff0ee] p-3 text-xs leading-5 text-[#973e34]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {walletError}
            </p>
          ) : (
            <p className="flex items-start gap-2 text-xs leading-5 text-[#7b8985]">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              禁止输入私钥、助记词、Seed Phrase 或生产凭据。
            </p>
          )}
        </form>
      </Dialog>

      <Dialog
        open={withdrawOpen}
        title="确认模拟提现"
        description="提交后进入地区与财务复核。本操作不会发起真实链上交易。"
        onClose={() => setWithdrawOpen(false)}
        danger
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawOpen(false)}>返回检查</Button>
            <Button
              onClick={confirmWithdrawal}
              disabled={!walletBound || Number(amount) <= 0 || Number(amount) > availableBalance}
            >
              确认提交 Mock 提现
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-[#35574e]">提现金额（USDT）</span>
            <input
              type="number"
              min="1"
              max={availableBalance}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-lg border border-[#cbd8d4] px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
          <dl className="space-y-3 rounded-xl bg-[#f6f8f7] p-4 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">链名称</dt><dd className="font-semibold text-[#35574e]">{network}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">币种</dt><dd className="font-semibold text-[#35574e]">{walletCurrency}</dd></div>
            <div className="flex items-start justify-between gap-4"><dt className="shrink-0 text-[#71817d]">公开钱包地址</dt><dd className="max-w-[70%] break-all text-right font-mono text-xs font-semibold leading-5 text-[#35574e]">{address}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">金额</dt><dd className="font-semibold text-[#35574e]">{formatMoney(Number(amount) || 0)}</dd></div>
          </dl>
          <p className="flex items-start gap-2 text-xs leading-5 text-[#8a554a]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            请再次确认链名称、币种和公开钱包地址。
          </p>
        </div>
      </Dialog>
    </div>
  );
}

function SecurityPage({
  timeZone,
  embedded = false,
}: SharedPageProps & { embedded?: boolean }) {
  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="安全中心"
          description="检查登录设备、访问记录与协议版本。敏感变更会保留 Mock 审计证据。"
        />
      ) : (
        <PageHeader
          eyebrow="Account security"
          title="安全中心"
          description="检查登录设备、访问记录与协议版本。敏感变更会保留 Mock 审计证据。"
        />
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <Surface className="overflow-hidden">
          <div className="border-b border-[#e1e9e7] px-5 py-4">
            <h2 className="flex items-center gap-2 font-bold text-[#1b4037]">
              <Laptop className="h-4 w-4" aria-hidden />
              登录设备
            </h2>
          </div>
          <div className="divide-y divide-[#e6ecea]">
            {[
              { icon: Laptop, name: "Chrome · Windows", location: "上海，中国", time: "当前设备", current: true },
              { icon: Smartphone, name: "Safari · iPhone", location: "温哥华，加拿大", time: "2026-07-24 08:12", current: false },
            ].map(({ icon: Icon, ...device }) => (
              <div key={device.name} className="flex items-center gap-4 p-5">
                <span className="rounded-xl bg-[#edf4f2] p-2.5 text-[#35685c]"><Icon className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#34564e]">{device.name}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#798883]">
                    <MapPin className="h-3 w-3" aria-hidden />{device.location} · {device.time}
                  </p>
                </div>
                {device.current ? <StatusBadge status="当前设备" /> : <Button size="sm" variant="ghost">移除</Button>}
              </div>
            ))}
          </div>
        </Surface>

        <Surface className="overflow-hidden">
          <div className="border-b border-[#e1e9e7] px-5 py-4">
            <h2 className="flex items-center gap-2 font-bold text-[#1b4037]">
              <History className="h-4 w-4" aria-hidden />
              最近访问记录
            </h2>
          </div>
          <div className="divide-y divide-[#e6ecea]">
            {[
              { title: "在线查看剧本", detail: "访问已授权任务 · Trace A82KQ1", time: "2026-07-28T09:24:00Z", tone: "正常" },
              { title: "新地点登录", detail: "温哥华 · Safari iOS", time: "2026-07-24T00:12:00Z", tone: "已确认" },
              { title: "剧本访问被拒绝", detail: "授权已过期，未返回内容", time: "2026-07-20T04:30:00Z", tone: "已拦截" },
            ].map((event) => (
              <div key={event.title} className="flex items-start justify-between gap-4 p-5">
                <div>
                  <p className="text-sm font-bold text-[#34564e]">{event.title}</p>
                  <p className="mt-1 text-xs text-[#75847f]">{event.detail}</p>
                  <p className="mt-1 text-[11px] text-[#929e9a]">{formatDate(event.time, timeZone)}</p>
                </div>
                <StatusBadge status={event.tone} />
              </div>
            ))}
          </div>
        </Surface>
      </div>

      <Surface className="mt-5 overflow-hidden">
        <div className="border-b border-[#e1e9e7] px-5 py-4">
          <h2 className="flex items-center gap-2 font-bold text-[#1b4037]">
            <FileCheck2 className="h-4 w-4" aria-hidden />
            已签署协议
          </h2>
        </div>
        <div className="grid gap-px bg-[#e4ebe9] md:grid-cols-2">
          <div className="bg-white p-5">
            <p className="text-sm font-bold text-[#34564e]">平台保密协议</p>
            <p className="mt-2 text-xs text-[#75847f]">NDA-2026.3 · 2026-06-12 同意</p>
            <Button size="sm" variant="ghost" className="mt-3 px-0">查看协议摘要 <ChevronRight className="h-4 w-4" aria-hidden /></Button>
          </div>
          <div className="bg-white p-5">
            <p className="text-sm font-bold text-[#34564e]">作品权利转让框架协议</p>
            <p className="mt-2 text-xs text-[#75847f]">RT-2026.2 · 2026-06-12 同意</p>
            <Button size="sm" variant="ghost" className="mt-3 px-0">查看协议摘要 <ChevronRight className="h-4 w-4" aria-hidden /></Button>
          </div>
        </div>
      </Surface>

    </div>
  );
}

type PersonalCenterTab = "account" | "security" | "wallet";

type BatchAccess = "active" | "locked" | "revoked";

interface CreativeBatchView {
  id: string;
  sourceUnitId?: string;
  label: string;
  scope: string;
  status: string;
  normalPrice: number;
  rejectedPrice: number;
  delayedPrice: number;
  deadline: string;
  settlement: string;
  access: BatchAccess;
  script: string;
  deliverables?: string;
  maxRevisions: number;
  revisionsUsed: number;
  reviewReasons?: readonly string[];
  qualityScore?: number;
}

interface CreativeProjectView {
  id: string;
  title: string;
  source: "定向邀请" | "公开报名" | "平台分配";
  task: TaskView;
  batches: CreativeBatchView[];
  fullScript: string;
}

function ClientNotificationIcon({ kind }: { kind: NotificationKind }) {
  const Icon =
    kind === "new_task"
      ? Compass
      : kind === "onboarding"
        ? BadgeCheck
        : kind === "deadline"
          ? Clock3
          : kind === "overdue"
            ? AlertTriangle
            : kind === "terminated"
              ? ShieldAlert
              : kind === "review"
                ? ClipboardCheck
                : Wallet;
  return <Icon className="h-5 w-5" aria-hidden />;
}

function ClientBusinessNotificationCenter({
  notifications,
  onOpen,
}: {
  notifications: readonly BusinessNotification<ClientNotificationTarget>[];
  onOpen: (notification: BusinessNotification<ClientNotificationTarget>) => void;
}) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [readIds, setReadIds] = useState<Set<string>>(
    () => new Set(notifications.filter((item) => item.isRead).map((item) => item.id)),
  );

  const visibleNotifications = notifications.filter(
    (item) => filter === "all" || !readIds.has(item.id),
  );
  const unreadCount = notifications.filter((item) => !readIds.has(item.id)).length;
  const toneClasses = {
    info: "bg-[#e8f1ee] text-[#1f6655]",
    success: "bg-[#e8f5ef] text-[#207052]",
    warning: "bg-[#fff4d8] text-[#8a6212]",
    danger: "bg-[#fff0ed] text-[#a44238]",
  } as const;

  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="消息通知"
        description="任务进度、入驻审核与提现状态将在这里及时提醒。"
        action={
          <span className="rounded-full bg-[#e8f1ee] px-3 py-2 text-xs font-bold text-[#285c50]">
            {unreadCount} 条未读
          </span>
        }
      />
      <Surface className="overflow-hidden">
        <div className="flex flex-col border-b border-[#e1e8e6] bg-[#f8faf9] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#244a40]">全部通知</h2>
            <p className="mt-1 text-xs text-[#74837f]">点击通知即可进入对应任务或业务页面</p>
          </div>
          <div className="mt-3 flex rounded-xl border border-[#dbe5e2] bg-white p-1 sm:mt-0">
            {(["all", "unread"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`min-h-9 rounded-lg px-3 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                  filter === item
                    ? "bg-[#174f43] text-white"
                    : "text-[#63756f] hover:bg-[#f0f5f3]"
                }`}
              >
                {item === "all" ? "全部" : `未读 ${unreadCount}`}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-[#e7ecea]">
          {visibleNotifications.map((notification) => {
            const unread = !readIds.has(notification.id);
            return (
              <button
                key={notification.id}
                type="button"
                onClick={() => {
                  setReadIds((current) => new Set(current).add(notification.id));
                  onOpen(notification);
                }}
                className={`group flex w-full items-start gap-4 px-5 py-5 text-left outline-none transition hover:bg-[#f7faf9] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b7667] sm:px-6 ${
                  unread ? "bg-[#fbfdfc]" : "bg-white"
                }`}
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${toneClasses[notification.tone]}`}>
                  <ClientNotificationIcon kind={notification.kind} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-[#23483f] sm:text-[15px]">{notification.title}</strong>
                    {unread ? <span className="h-2 w-2 rounded-full bg-[#b64b3e]" aria-label="未读" /> : null}
                  </span>
                  <span className="mt-1.5 block text-sm leading-6 text-[#61736d]">{notification.body}</span>
                  <span className="mt-2 block text-xs text-[#8a9692]">{notification.time}</span>
                </span>
                <span className="hidden shrink-0 items-center gap-1 self-center text-xs font-bold text-[#2a6b5b] group-hover:text-[#174f43] sm:flex">
                  {notification.actionLabel}
                  <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>
      </Surface>
    </div>
  );
}

function CreativeWorkspace({
  shared,
  submissionItems,
  appealedTaskIds,
  onAppeal,
  invitationItems,
  applicationItems,
  taskMessages,
  onSendTaskMessage,
  focusTaskId,
}: {
  shared: SharedPageProps;
  submissionItems: SubmissionView[];
  appealedTaskIds: ReadonlySet<string>;
  onAppeal: (taskId: string) => void;
  invitationItems: InvitationView[];
  applicationItems: InvitationView[];
  taskMessages: readonly TaskMessage[];
  onSendTaskMessage?: (input: SendTaskMessageInput) => void;
  focusTaskId?: string | null;
}) {
  const { role, user, taskItems, flags, timeZone, audit, notify } = shared;
  const projects = useMemo<CreativeProjectView[]>(() => {
    const statusPriority = (status: string) => {
      const order = ["制作", "审核", "延期", "招募", "已拒绝", "已完成", "已终止"];
      const index = order.indexOf(status);
      return index === -1 ? order.length : index;
    };
    const settlementLabels: Record<string, string> = {
      pending_effective: "待生效",
      withdrawable: "可提现",
      withdrawal_review: "提现审核中",
      on_chain: "链上处理中",
      arrived: "已到账",
      failed_pending: "失败待处理",
    };
    const centralizedProjects = creationProjects
      .filter((project) => {
        const units = productionUnits.filter(
          (unit) => unit.projectId === project.id,
        );
        return (
          role === "super_admin" ||
          units.some((unit) => unit.assignedCreatorId === user.id)
        );
      })
      .map((project) => {
        const units = productionUnits
          .filter((unit) => unit.projectId === project.id)
          .sort((a, b) => a.sequence - b.sequence);
        const currentUnit =
          units.find((unit) => unit.id === project.currentUnitId) ?? units[0];
        const source: CreativeProjectView["source"] =
          currentUnit?.assignmentMode === "invite"
            ? "定向邀请"
            : "公开报名";
        const syntheticTask: TaskView = {
          id: project.id,
          title: project.title,
          summary: project.publicSummary,
          type: "剧本创作",
          status: getTaskDisplayStatus(currentUnit?.status ?? "planned"),
          reward: currentUnit?.pricing.normal.amount ?? 0,
          deadline:
            currentUnit?.deliveryDeadline ?? "2026-08-20T12:00:00Z",
          deliveryAt:
            currentUnit?.deliveryDeadline ?? "2026-08-28T12:00:00Z",
          publishedAt: "2026-07-28T00:00:00.000Z",
          applicants: 0,
          minStars: 0,
          assignedTo: currentUnit?.assignedCreatorId ?? "",
          maxRevisions: currentUnit?.maxRevisions ?? 2,
          revisionsUsed: currentUnit?.revisionsUsed ?? 0,
          appealDeadline: "",
          deliveryFormats: ["ZIP"],
          rightsVersion: "IP-TRANSFER-2026.03",
          ndaVersion: "NDA-2026.07",
          script: currentUnit?.script.fullScript ?? "",
          visibility: "qualified",
          scriptFileName: "完整剧本.pdf",
          taskTags: [],
        };
        return {
          id: project.id,
          title: project.title,
          source,
          task: syntheticTask,
          fullScript: project.fullScript,
          batches: units.map((unit) => {
            const bill = productionUnitBills.find(
              (item) => item.unitId === unit.id,
            );
            const review = productionUnitReviews.find(
              (item) => item.unitId === unit.id,
            );
            const revoked = Boolean(
              unit.scriptAccessRevokedAt ||
                unit.scriptAccessRevocationReason ||
                project.status === "terminated" ||
                unit.status === "cancelled",
            );
            const assignedToCurrent = units.some(
              (candidate) =>
                candidate.assignedCreatorId === user.id ||
                (role === "super_admin" &&
                  candidate.assignedCreatorId === "creator-demo-all"),
            );
            const trialUnit = units.find((candidate) => candidate.kind === "trial");
            const trialCompleted =
              !trialUnit || /approved|completed/.test(trialUnit.status);
            const access: BatchAccess = revoked
              ? "revoked"
              : assignedToCurrent && (unit.kind === "trial" || trialCompleted)
                ? "active"
                : "locked";
            return {
              id: unit.id,
              sourceUnitId: unit.id,
              label: unit.label,
              scope:
                unit.kind === "trial"
                  ? unit.trialScope ?? "运营配置试稿范围"
                  : `第 ${unit.episodeRange?.start ?? "—"}–${unit.episodeRange?.end ?? "—"} 集`,
              status: getTaskDisplayStatus(unit.status),
              normalPrice: unit.pricing.normal.amount,
              rejectedPrice: unit.pricing.rejected.amount,
              delayedPrice: unit.pricing.delayed.amount,
              deadline:
                unit.deliveryDeadline ?? "2026-08-28T12:00:00Z",
              settlement: bill
                ? settlementLabels[bill.status] ?? bill.status
                : "未生成",
              access,
              script: unit.script.fullScript,
              deliverables: unit.deliverables,
              maxRevisions: unit.maxRevisions,
              revisionsUsed: unit.revisionsUsed,
              reviewReasons: review?.structuredReasons,
              qualityScore: review?.qualityScore,
            };
          }),
        };
      });
    if (centralizedProjects.length) return centralizedProjects;

    return taskItems
      .filter(
        (task) =>
          role === "super_admin" ||
          task.assignedTo === user.id,
      )
      .sort((a, b) => statusPriority(a.status) - statusPriority(b.status))
      .slice(0, 4)
      .map((task, projectIndex) => {
        const basePrice = Math.max(1200, task.reward || 1800);
        const trialPrice = Math.round(basePrice * 0.2);
        const nextDeadline = (() => {
          const parsed = new Date(task.deliveryAt);
          if (Number.isNaN(parsed.getTime())) return task.deliveryAt;
          parsed.setUTCDate(parsed.getUTCDate() + 14);
          return parsed.toISOString();
        })();
        const taskClosed = /已拒绝|已终止/.test(task.status);
        const trialFinished = /审核|已完成|已拒绝|延期/.test(task.status);
        const currentSettlement = task.status === "审核"
          ? "申诉冻结"
          : task.status === "已完成"
            ? "待生效"
            : task.status === "已拒绝"
              ? "未过审结算待生效"
              : "未生成";
        return {
          id: `project-${task.id}`,
          title: task.title,
          source: invitationItems.some(
            (item) => item.taskId === task.id && item.creatorId === user.id,
          )
            ? "定向邀请"
            : applicationItems.some(
                  (item) => item.taskId === task.id && item.creatorId === user.id,
                )
              ? "公开报名"
              : "平台分配",
          task,
          fullScript: "",
          batches: [
            {
              id: "trial",
              label: "试稿",
              scope: "运营配置范围 · 1 集片段",
              status: trialFinished ? "已完成" : "制作",
              normalPrice: trialPrice,
              rejectedPrice: Math.round(trialPrice * 0.25),
              delayedPrice: Math.round(trialPrice * 0.8),
              deadline: task.deadline,
              settlement: trialFinished ? "可提现" : "未生成",
              access: taskClosed ? "revoked" : "active",
              script: `【试稿范围】\n本次试稿用于确认人物语气、叙事节奏与格式规范。请按运营指定片段完成，并将全部交付内容整理为一个 ZIP 压缩包。\n\n${task.script}`,
              maxRevisions: 1,
              revisionsUsed: 0,
            },
            {
              id: "batch-1",
              label: "第一阶段",
              scope: "第 1–10 集",
              status: taskClosed
                ? "已终止"
                : trialFinished
                  ? task.status
                  : "招募",
              normalPrice: basePrice,
              rejectedPrice: Math.round(basePrice * 0.3),
              delayedPrice: Math.round(basePrice * 0.82),
              deadline: task.deliveryAt,
              settlement: currentSettlement,
              access: taskClosed ? "revoked" : trialFinished ? "active" : "locked",
              script: `【第一阶段 · 第 1–10 集】\n本批次包含第 1 集至第 10 集，十集作为一个整体提交、审核与结算。ZIP 内请按集数建立清晰目录。\n\n${task.script}`,
              maxRevisions: task.maxRevisions,
              revisionsUsed: task.revisionsUsed,
            },
            {
              id: "batch-2",
              label: "第二阶段",
              scope: "第 11–20 集",
              status: projectIndex === 1
                ? "已终止"
                : trialFinished
                  ? "制作"
                  : "招募",
              normalPrice: Math.round(basePrice * 1.08),
              rejectedPrice: Math.round(basePrice * 0.32),
              delayedPrice: Math.round(basePrice * 0.85),
              deadline: nextDeadline,
              settlement: "未生成",
              access: projectIndex === 1
                ? "revoked"
                : trialFinished
                  ? "active"
                  : "locked",
              script: `【第二阶段 · 第 11–20 集】\n本批次包含第 11 集至第 20 集。只有运营确认原作者续作并正式放行后，剧本正文才会开放。\n\n${task.script}`,
              maxRevisions: 2,
              revisionsUsed: 0,
            },
          ],
        };
      });
  }, [applicationItems, invitationItems, role, taskItems, user.id]);
  const [, setSignedProjectIds] = useState<Set<string>>(
    () =>
      new Set(
        projects
          .filter((project) =>
            project.batches.some(
              (batch) =>
                batch.id !== "trial" &&
                /制作|审核|延期|已完成/.test(batch.status),
            ),
          )
          .map((project) => project.id),
      ),
  );
  const [selectionKey, setSelectionKey] = useState(() => {
    const focusedProject = projects.find(
      (project) => project.id === focusTaskId || project.task.id === focusTaskId,
    );
    const firstBatch = focusedProject?.batches[0];
    return focusedProject && firstBatch
      ? `${focusedProject.id}::${firstBatch.id}`
      : "";
  });
  const [taskCenterStatus, setTaskCenterStatus] = useState<
    "全部" | "制作中" | "审核中" | "已完成" | "已终止" | "未通过"
  >("全部");
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageImage, setMessageImage] = useState<TaskMessageImage | null>(null);
  const telegramManagerHandle = "@yuantu_task_manager";
  const telegramManagerUrl = "https://t.me/yuantu_task_manager";
  const [showUtc, setShowUtc] = useState(false);
  const [watermarkTime, setWatermarkTime] = useState(INITIAL_WATERMARK_TIME);
  const [trace, setTrace] = useState(INITIAL_TRACE);
  const [file, setFile] = useState<{ name: string; size: number } | null>(
    null,
  );
  const [uploadPhase, setUploadPhase] = useState<
    "idle" | "validating" | "ready" | "uploading" | "failed" | "success" | "duplicate"
  >("idle");
  const [validationError, setValidationError] = useState("");
  const [submissionNote, setSubmissionNote] = useState("");
  const [localVersions, setLocalVersions] = useState<
    Record<string, SubmissionView[]>
  >({});
  const [appealOpen, setAppealOpen] = useState(false);
  const [appealText, setAppealText] = useState("");
  const [contractDialogOpen, setContractDialogOpen] = useState(false);
  const [contractChecked, setContractChecked] = useState(false);
  const [contractSigningStep, setContractSigningStep] = useState<"terms" | "qr" | "signed">("terms");
  const [scriptDialogOpen, setScriptDialogOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedProjectId, selectedBatchId] = selectionKey.split("::");
  const selectedProject =
    projects.find((project) => project.id === selectedProjectId);
  const selectedBatch =
    selectedProject?.batches.find((batch) => batch.id === selectedBatchId);
  const reviewFeedback = useReviewFeedback(
    selectedProjectId,
    selectedBatch?.label ?? "",
  );
  const displayedReviewFeedback =
    reviewFeedback ??
    (selectedProject?.title.includes("逆光而行") && selectedBatch?.label === "第一阶段"
      ? {
          projectId: selectedProject.id,
          unitLabel: selectedBatch.label,
          action: "reject" as const,
          reason: "人物动机铺垫不足，第二幕转折缺少递进，请补充关键情节并统一对白格式后重新提交。",
          deadline: "2026-08-06T10:00:00.000Z",
          attachments: [
            {
              name: "逆光而行_驳回修改说明.pdf",
              size: 248 * 1024,
              url: "data:application/pdf;charset=utf-8," + encodeURIComponent("逆光而行\n驳回修改说明\n\n人物动机铺垫不足，第二幕转折缺少递进。"),
            },
          ],
          decidedAt: "2026-08-03T10:30:00.000Z",
        }
      : undefined);
  const batchKey =
    selectedProject && selectedBatch
      ? `${selectedProject.id}::${selectedBatch.id}`
      : "";
  const isTrialBatch =
    selectedBatch?.id === "trial" || selectedBatch?.label === "试稿";
  const scriptResourceLabel = isTrialBatch ? "试稿资料" : "完整剧本";
  const scriptFileName = isTrialBatch
    ? `${selectedProject?.title ?? "项目"}_试稿文件.docx`
    : `${selectedProject?.title ?? "项目"}_完整剧本.docx`;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWatermarkTime(new Date());
      setTrace(Math.random().toString(36).slice(2, 8).toUpperCase());
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  const accountBlocked =
    flags.scriptAccess === "frozen";
  const roleBlocked = role !== "creator" && role !== "super_admin";
  const notAssigned =
    Boolean(selectedProject) &&
    role !== "super_admin" &&
    selectedProject?.task.assignedTo !== user.id;
  const forcedExpired =
    Boolean(flags.scriptAccessExpired) ||
    flags.scriptAccess === "expired" ||
    Boolean(flags.permissionDenied);
  const effectiveAccess: BatchAccess =
    accountBlocked || roleBlocked || notAssigned || forcedExpired
      ? "revoked"
      : selectedBatch?.access ?? "locked";
  const deadlinePassed = selectedBatch
    ? DEMO_NOW_MS > new Date(selectedBatch.deadline).getTime()
    : false;
  const accessReason =
    effectiveAccess === "active"
      ? deadlinePassed
        ? "当前阶段已超过截止时间，可在线查看但不再接受提交"
        : "各阶段按自有截止时间独立提交，可在截止前随时提交"
      : effectiveAccess === "locked"
        ? "该阶段尚未分配给您"
        : accountBlocked
          ? "剧本访问被限制，权限已立即收回"
          : notAssigned
            ? "批次已转交其他创作者，剧本权限已立即收回"
            : forcedExpired
              ? "授权到期或 Mock 权限策略已收回"
              : "项目换人或终止，剧本权限已立即收回";
  const canSubmit = Boolean(
    selectedBatch &&
      effectiveAccess === "active" &&
      !deadlinePassed &&
      (/制作|延期/.test(selectedBatch.status) ||
        role === "super_admin"),
  );
  const centralizedVersions = selectedBatch?.sourceUnitId
    ? productionSubmissionVersions
        .filter(
          (item) =>
            item.unitId === selectedBatch.sourceUnitId &&
            (role === "super_admin" || item.creatorId === user.id),
        )
        .map<SubmissionView>((item) => ({
          id: item.id,
          taskId: item.projectId,
          creatorId: item.creatorId,
          version: item.version,
          fileName: item.file.name,
          fileHash: item.file.sha256,
          submittedAt: item.submittedAt,
          status: SUBMISSION_STATUS_LABELS[item.status] ?? item.status,
          note: item.note,
        }))
        .sort((a, b) => b.version - a.version)
    : [];
  const persistedVersions = centralizedVersions.length
    ? centralizedVersions
    : selectedProject && selectedBatch?.id === "batch-1"
      ? submissionItems
          .filter(
            (item) =>
              item.taskId === selectedProject.task.id &&
              (role === "super_admin" ||
                !item.creatorId ||
                item.creatorId === user.id),
          )
          .sort((a, b) => b.version - a.version)
      : [];
  const trialExample: SubmissionView[] =
    selectedProject &&
    selectedBatch?.id === "trial" &&
    centralizedVersions.length === 0
      ? [
          {
            id: `${selectedProject.id}-trial-v1`,
            taskId: selectedProject.task.id,
            creatorId: user.id,
            version: 1,
            fileName: "试稿_叙事节奏与人物设定_V1.zip",
            fileHash: "sha256:84af91c2…mock",
            submittedAt: "2026-07-21T08:40:00Z",
            status: "已通过",
            note: "按试稿范围提交指定片段。",
          },
        ]
      : [];
  const versionHistory = [
    ...(localVersions[batchKey] ?? []),
    ...persistedVersions,
    ...trialExample,
  ];
  const nextVersion =
    Math.max(0, ...versionHistory.map((item) => item.version)) + 1;
  const appealed = Boolean(
    selectedProject && appealedTaskIds.has(selectedProject.task.id),
  );
  const canAppeal = Boolean(
    selectedProject &&
      selectedBatch &&
      effectiveAccess !== "locked" &&
      !appealed &&
      /已拒绝|已终止/.test(selectedBatch.status),
  );
  const selectedProjectAuditId = selectedProject?.id ?? "";
  const selectedBatchAuditId = selectedBatch?.id ?? "";

  useEffect(() => {
    if (!selectedProjectAuditId || !selectedBatchAuditId) return;
    audit(
      effectiveAccess === "active"
        ? "client.script.accessed"
      : "client.script.access_denied",
      {
        projectId: selectedProjectAuditId,
        batchId: selectedBatchAuditId,
        reason: accessReason,
      },
    );
  }, [
    accessReason,
    audit,
    effectiveAccess,
    selectedBatchAuditId,
    selectedProjectAuditId,
  ]);

  function receiveBatchFile(nextFile?: File) {
    if (!nextFile || !selectedProject || !selectedBatch || !canSubmit) {
      if (nextFile) {
        audit("client.submission.denied", {
          projectId: selectedProject?.id,
          batchId: selectedBatch?.id,
          reason: "batch_not_open_or_not_assigned",
        });
        notify("当前批次不可提交，请检查放行与剧本权限状态。", "danger");
      }
      return;
    }
    setFile({ name: nextFile.name, size: nextFile.size });
    setUploadPhase("validating");
    setValidationError("");
    window.setTimeout(() => {
      const unsupported = !/\.zip$/i.test(nextFile.name);
      const tooLarge = nextFile.size > 500 * 1024 * 1024;
      const forcedFailure =
        flags.uploadResult === "failed" ||
        flagIsTrue(flags, "maliciousFile");
      if (unsupported || tooLarge || forcedFailure) {
        setValidationError(
          unsupported
            ? "格式不符合要求：十集批次必须提交为一个 .zip 压缩包。"
            : tooLarge
              ? "文件超过 500 MB，请压缩后重新选择。"
              : "Mock 恶意文件扫描未通过，请更换压缩包。",
        );
        setUploadPhase("failed");
      } else {
        setUploadPhase("ready");
      }
    }, 650);
  }

  function selectBatch(projectId: string, batchId: string) {
    setSelectionKey(`${projectId}::${batchId}`);
    setFile(null);
    setUploadPhase("idle");
    setValidationError("");
    setSubmissionNote("");
    setAppealText("");
    if (inputRef.current) inputRef.current.value = "";
  }

  function submitBatchWork() {
    if (!file || !selectedProject || !selectedBatch || !canSubmit) return;
    setUploadPhase("uploading");
    window.setTimeout(() => {
      if (
        flags.uploadResult === "duplicate" ||
        flagIsTrue(flags, "duplicateSubmission")
      ) {
        setUploadPhase("duplicate");
        audit("client.submission.duplicate_blocked", {
          projectId: selectedProject.id,
          batchId: selectedBatch.id,
          fileName: file.name,
        });
        notify("重复 ZIP 已拦截，没有生成第二个版本。", "warning");
        return;
      }
      if (flags.uploadResult === "failed") {
        setUploadPhase("failed");
        notify("Mock 上传失败，请重试。", "danger");
        return;
      }
      const version: SubmissionView = {
        id: `local-${Date.now()}`,
        taskId: selectedProject.task.id,
        creatorId: user.id,
        version: nextVersion,
        fileName: file.name,
        fileHash: `sha256:${Math.random().toString(16).slice(2, 14)}…mock`,
        submittedAt: new Date().toISOString(),
        status: "已提交",
        note: submissionNote || `${selectedBatch.label}完整批次作品已提交。`,
      };
      setLocalVersions((current) => ({
        ...current,
        [batchKey]: [version, ...(current[batchKey] ?? [])],
      }));
      setUploadPhase("success");
      audit("client.submission.created", {
        projectId: selectedProject.id,
        batchId: selectedBatch.id,
        version: nextVersion,
        fileHash: version.fileHash,
      });
      notify(
        `${selectedBatch.label} V${nextVersion} 已提交；历史版本保持不变。`,
      );
    }, 800);
  }

  function preventReaderShortcut(event: KeyboardEvent<HTMLDivElement>) {
    if (
      (event.ctrlKey || event.metaKey) &&
      ["c", "s", "p"].includes(event.key.toLowerCase())
    ) {
      event.preventDefault();
    }
  }

  function submitAppeal(event: FormEvent) {
    event.preventDefault();
    if (
      !selectedProject ||
      !selectedBatch ||
      !canAppeal ||
      appealText.trim().length < 10
    ) {
      return;
    }
    onAppeal(selectedProject.task.id);
    setAppealOpen(false);
    audit("client.appeal.submitted", {
      projectId: selectedProject.id,
      batchId: selectedBatch.id,
      reasonLength: appealText.trim().length,
    });
    notify("批次申诉已提交，相关结算已冻结。", "warning");
  }

  const applicationQueue = applicationItems
      .filter(
        (item) =>
          item.creatorId === user.id &&
          /申请中|已入选|申请未通过|未入选/.test(item.status),
      )
      .map((item) => {
        const task = taskItems.find((candidate) => candidate.id === item.taskId);
        return {
          id: item.id,
          taskId: item.taskId,
          title: task?.title ?? "公开报名任务",
          source: "公开报名" as const,
          status:
            /申请未通过|未入选/.test(item.status)
              ? "申请未通过"
              : item.status === "申请中"
                ? "申请中"
                : task?.status === "审核"
                  ? "审核中"
                  : task?.status === "已完成"
                    ? "已完成"
                    : "制作中",
          deadline: task?.deliveryAt ?? item.expiresAt,
          projectId: "",
          actionable: false,
        };
      });
  const projectQueue = projects.map((project) => ({
    id: project.id,
    taskId: project.task.id,
    title: project.title,
    source: project.source,
    status:
      project.task.status === "审核"
        ? "审核中"
        : project.task.status === "已完成"
          ? "已完成"
          : project.task.status === "已终止"
            ? "已终止"
            : project.task.status === "已拒绝"
              ? "未通过"
          : "制作中",
    deadline: project.task.deliveryAt,
    projectId: project.id,
    actionable: true,
  }));
  const taskQueue = Array.from(
    new Map(
      [...applicationQueue, ...projectQueue].map((item) => [item.taskId, item]),
    ).values(),
  );
  const taskCenterStatuses = ["全部", "制作中", "审核中", "已完成", "已终止", "未通过"] as const;
  const filteredTaskQueue = taskQueue.filter(
    (item) => taskCenterStatus === "全部" || item.status === taskCenterStatus,
  );

  if (!selectedProject || !selectedBatch) {
    return (
      <div>
        <PageHeader
          eyebrow="Task center"
          title="任务中心"
          description="只展示已报名与已接收任务卡片；点击任务后进入对应操作页面。"
        />
        <Surface className="overflow-hidden">
          {taskQueue.length ? (
            <div className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 border-b border-[#e3ebe8] pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-bold text-[#1b4037]">我的任务卡片</h2>
                  <p className="mt-1 text-xs text-[#74837f]">
                    点击已接收任务进入操作页；报名任务会在运营选定后开放。
                  </p>
                </div>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="任务状态筛选">
                  {taskCenterStatuses.map((status) => {
                    const selected = taskCenterStatus === status;
                    const count = status === "全部"
                      ? taskQueue.length
                      : taskQueue.filter((item) => item.status === status).length;
                    return (
                      <button
                        key={status}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setTaskCenterStatus(status)}
                        className={`min-h-9 rounded-lg border px-3 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                          selected
                            ? "border-[#2b7667] bg-[#e8f4ef] text-[#176147]"
                            : "border-[#d8e3df] bg-white text-[#62746f] hover:border-[#aac5bc] hover:bg-[#f6faf8]"
                        }`}
                      >
                        {status} <span className="ml-1 opacity-70">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {filteredTaskQueue.length ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredTaskQueue.map((item) => {
                  const project = projects.find(
                    (candidate) => candidate.id === item.projectId,
                  );
                  const batch =
                    project?.batches.find((candidate) => candidate.access === "active") ??
                    project?.batches[0];
                  const remainingDays = Math.ceil(
                    (Date.parse(item.deadline) - DEMO_NOW_MS) / 86_400_000,
                  );
                  const urgency =
                    remainingDays <= 3
                      ? "urgent"
                      : remainingDays <= 7
                        ? "warning"
                        : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.actionable}
                      onClick={() => {
                        if (project && batch) {
                          setSelectionKey(`${project.id}::${batch.id}`);
                        }
                      }}
                      className="group min-h-[184px] rounded-2xl border border-[#dfe7e5] bg-[#fbfcfc] p-4 text-left outline-none transition hover:-translate-y-px hover:border-[#b7ccc5] hover:bg-white focus-visible:ring-2 focus-visible:ring-[#2b7667] disabled:cursor-not-allowed disabled:opacity-80"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-full bg-[#e7f2ee] px-2.5 py-1 text-[11px] font-bold text-[#24604f]">
                          {item.source}
                        </span>
                        <div className="flex items-center gap-2">
                          {urgency && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                urgency === "urgent"
                                  ? "bg-[#ffeae8] text-[#a8443a]"
                                  : "bg-[#fff3dc] text-[#8a6d20]"
                              }`}
                            >
                              {urgency === "urgent"
                                ? `⚠ 仅剩 ${remainingDays} 天`
                                : `⏳ 剩余 ${remainingDays} 天`}
                            </span>
                          )}
                          <StatusBadge status={item.status} />
                        </div>
                      </div>
                      <h3 className="mt-4 line-clamp-2 min-h-10 text-base font-bold leading-5 text-[#264a41]">
                        {item.title}
                      </h3>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-[#70807b]">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden />
                        {item.actionable ? "当前阶段截止" : "入选后试稿截止"}：
                        {formatDate(item.deadline, timeZone)}
                      </p>
                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#e2ebe7] pt-3">
                        <span className="text-[11px] font-semibold text-[#72827d]">
                          {item.actionable ? "提交任务 / 查看剧本" : "等待运营选定"}
                        </span>
                        <span className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#2c6255] ring-1 ring-[#cad9d4] group-hover:ring-[#91b4aa]">
                          {item.actionable ? "进入操作页" : "未开放"}
                        </span>
                      </div>
                    </button>
                  );
                })}
                </div>
              ) : (
                <EmptyState
                  icon={ClipboardCheck}
                  title={`暂无${taskCenterStatus}任务`}
                  description="切换其他状态查看任务，或等待任务状态更新。"
                />
              )}
            </div>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title="暂无本人任务"
              description="报名、接受邀请或被运营选定后，任务会显示在这里。"
            />
          )}
        </Surface>
      </div>
    );
  }

  const uploadPhaseContent = {
    idle: {
      label: "等待选择单个 ZIP",
      tone: "text-[#667a74]",
      icon: UploadCloud,
    },
    validating: {
      label: "正在执行格式、大小与恶意文件 Mock 扫描…",
      tone: "text-[#785e20]",
      icon: RefreshCw,
    },
    ready: {
      label: "校验通过，可以提交",
      tone: "text-[#23634e]",
      icon: CheckCircle2,
    },
    uploading: {
      label: "上传中，请保持页面打开…",
      tone: "text-[#785e20]",
      icon: RefreshCw,
    },
    failed: {
      label: "校验或上传失败",
      tone: "text-[#9b4238]",
      icon: AlertTriangle,
    },
    success: {
      label: `V${Math.max(1, nextVersion - 1)} 提交成功`,
      tone: "text-[#23634e]",
      icon: CheckCircle2,
    },
    duplicate: {
      label: "重复提交已拦截",
      tone: "text-[#9b4238]",
      icon: ShieldAlert,
    },
  }[uploadPhase];
  const UploadPhaseIcon = uploadPhaseContent.icon;
  const watermark = `${user.id} · ${
    showUtc
      ? `${watermarkTime.toISOString().replace("T", " ").slice(0, 19)} UTC`
      : new Intl.DateTimeFormat("zh-CN", {
          timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(watermarkTime)
  } · ${trace}`;
  const activeTaskMessages = selectedProject
    ? taskMessages.filter((message) => message.taskId === selectedProject.task.id)
    : [];
  const trialBatch = selectedProject.batches.find(
    (batch) => batch.id === "trial",
  );
  const trialReviewTime = trialBatch?.sourceUnitId
    ? productionUnitReviews.find((review) => review.unitId === trialBatch.sourceUnitId)
        ?.decidedAt
    : undefined;
  const selectedReviewTime =
    displayedReviewFeedback?.decidedAt ??
    (selectedBatch?.sourceUnitId
      ? productionUnitReviews.find((review) => review.unitId === selectedBatch.sourceUnitId)
          ?.decidedAt
      : undefined);
  const trialComplete = !trialBatch || /通过|完成/.test(trialBatch.status);
  const projectScriptAccess: BatchAccess =
    accountBlocked || roleBlocked || notAssigned || forcedExpired
      ? "revoked"
      : trialComplete
        ? "active"
        : "locked";
  const projectScriptReason =
    projectScriptAccess === "active"
      ? "试稿通过后，完整剧本已开放，可直接预览全部内容"
      : projectScriptAccess === "locked"
        ? "试稿通过后，运营将一次性上传完整剧本文件，您即可直接预览全部内容"
        : accessReason;

  function sendCreatorTaskMessage() {
    if (
      !selectedProject ||
      (!messageDraft.trim() && !messageImage) ||
      !onSendTaskMessage
    ) {
      return;
    }
    onSendTaskMessage({
      taskId: selectedProject.task.id,
      sender: "creator",
      senderName: user.name,
      body: messageDraft,
      attachment: messageImage ?? undefined,
    });
    audit("client.task_message.sent", {
      taskId: selectedProject.task.id,
      messageLength: messageDraft.trim().length,
    });
    setMessageDraft("");
    setMessageImage(null);
  }

  async function copyTelegramContact() {
    if (!selectedProject) return;
    try {
      await navigator.clipboard.writeText(telegramManagerHandle);
      audit("client.telegram_contact.copied", {
        taskId: selectedProject.task.id,
        contact: telegramManagerHandle,
      });
      notify("负责人 Telegram 联系方式已复制", "success");
    } catch {
      notify("复制失败，请手动复制联系方式", "warning");
    }
  }

  return (
    <div className="creation-workbench">
      <PageHeader
        eyebrow="Task center"
        title={selectedProject.title}
        description="查看剧本、切换阶段并提交当前任务作品。"
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectionKey("")}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#cbd8d4] bg-white px-4 text-sm font-bold text-[#2d6255] transition hover:border-[#9eb8af] hover:bg-[#f4f8f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
            >
              返回任务中心
            </button>
          </div>
        }
      />

      <Surface className="mb-5 overflow-hidden">
        <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedProject.task.status} />
              <span className="text-xs text-[#76837d]">
                共 {selectedProject.batches.length} 阶段 · 当前 {selectedBatch.label}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold tracking-[-0.02em] text-[#203129]">
              {selectedProject.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setMessageOpen(true)}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#cbd8d4] bg-white px-4 text-sm font-bold text-[#2d6255] transition hover:border-[#9eb8af] hover:bg-[#f4f8f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
          >
            <Mail className="h-4 w-4" aria-hidden />
            任务私信
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto border-t border-[#e7ebe9] bg-[#f8faf9] px-4 py-3">
          {selectedProject.batches.map((batch, index) => (
            <button
              key={batch.id}
              type="button"
              onClick={() => selectBatch(selectedProject.id, batch.id)}
              className={`flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                selectedBatch.id === batch.id
                  ? "border-[#7fb09e] bg-white text-[#175a45] shadow-[0_1px_2px_rgba(15,23,42,.06)]"
                  : "border-transparent text-[#69766f] hover:border-[#dce3df] hover:bg-white"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                  selectedBatch.id === batch.id
                    ? "bg-[#17634d] text-white"
                    : "bg-[#e4eae7] text-[#6d7a73]"
                }`}
              >
                {index + 1}
              </span>
              {batch.label}
              <span className="text-[10px] font-medium opacity-60">{batch.status}</span>
            </button>
          ))}
        </div>
      </Surface>

      <div
        className="workbench-scroll overflow-visible pb-3"
        role="region"
        aria-label="任务操作内容"
      >
        <div className="workbench-layout grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-label="当前批次工作区" className="workbench-main min-w-0 space-y-5">
            <Surface className="workbench-card workbench-script-card overflow-hidden">
              <div className="workbench-card__header flex items-start justify-between gap-4 border-b border-[#e0e8e6] px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 font-bold text-[#193d34]">
                    <Eye className="h-4 w-4" aria-hidden />
                    {scriptResourceLabel}
                  </h2>
                  <p className="mt-1 text-xs text-[#74837f]">
                    {isTrialBatch
                      ? "仅展示本次试稿对应资料 · 在线预览 · 动态水印 · 禁止下载、复制与打印"
                      : "试稿通过后开放 · 在线预览全部内容 · 动态水印 · 禁止下载、复制与打印"}
                  </p>
                </div>
                <StatusBadge
                  status={
                    projectScriptAccess === "active"
                      ? "权限有效"
                      : projectScriptAccess === "locked"
                        ? "试稿通过后开放"
                        : "权限已收回"
                  }
                />
              </div>

              {projectScriptAccess === "active" ? (
                <div className="grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_220px]">
                  <div className="rounded-xl border border-[#e1e8e5] bg-[#fffdf8] p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7b7465]">
                      {isTrialBatch ? "试稿资料文件" : "剧本文件"}
                    </p>
                    <h3 className="mt-2 break-all text-lg font-bold text-[#332f28]">
                      {scriptFileName}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#726b5e]">
                      {isTrialBatch
                        ? "试稿阶段使用对应试稿文件，完成后提交试稿作品。"
                        : "试稿通过后可查看完整剧本，并按阶段提交任务作品。"}
                    </p>
                  </div>
                  <div className="flex flex-col justify-between rounded-xl border border-[#d8e2df] bg-[#f8faf9] p-4">
                    <div>
                      <p className="text-xs font-bold text-[#36574f]">
                        {isTrialBatch ? "试稿资料查看" : "剧本查看"}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#74837f]">
                        支持弹窗全屏阅读，关闭后返回当前任务操作页。
                      </p>
                    </div>
                    <Button className="mt-4 w-full" onClick={() => setScriptDialogOpen(true)}>
                      <Eye className="h-4 w-4" aria-hidden />
                      {isTrialBatch ? "查看试稿资料" : "查看剧本"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-56 flex-col items-center justify-center px-8 py-8 text-center">
                  <span
                    className={`rounded-2xl p-4 ${
                      projectScriptAccess === "locked"
                        ? "bg-[#faf5e7] text-[#806821]"
                        : "bg-[#fff1ee] text-[#a0483a]"
                    }`}
                  >
                    <LockKeyhole className="h-7 w-7" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-[#563f36]">
                    {projectScriptAccess === "locked"
                      ? isTrialBatch
                        ? "试稿资料暂未开放"
                        : "试稿通过后可预览完整剧本"
                      : "剧本权限已收回"}
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#796b65]">
                    {projectScriptAccess === "locked"
                      ? isTrialBatch
                        ? "试稿资料开放后，您可查看本次试稿对应内容并完成试稿作品。任务、提交版本、审核及结算记录不受影响。"
                        : "试稿通过后，运营将一次性上传完整剧本文件，您即可直接预览全部内容。任务、提交版本、审核及结算记录不受影响。"
                      : `${projectScriptReason}。任务、提交版本、审核、申诉及结算记录仍会保留，但页面不会加载任何剧本正文。`}
                  </p>
                  <div className="mt-5 rounded-xl border border-[#e1d6ca] bg-[#fffaf6] px-4 py-3 text-xs text-[#826d5c]">
                    权限变化已写入 Mock 剧本访问审计
                  </div>
                </div>
              )}

            </Surface>

            <Surface className="workbench-card workbench-upload-card overflow-hidden">
              <div className="workbench-card__header border-b border-[#e0e8e6] px-5 py-4">
                <h2 className="flex items-center gap-2 font-bold text-[#1c4138]">
                  <UploadCloud className="h-4 w-4" aria-hidden />
                  {selectedBatch.label}作品提交
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-[#e8f1ee] px-3 py-1 text-xs font-bold text-[#285c50]">
                    {selectedBatch.scope}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-[#687570]">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden />
                    截止：{formatDate(selectedBatch.deadline, timeZone)}
                  </span>
                  {(() => {
                    const remaining = Math.ceil(
                      (Date.parse(selectedBatch.deadline) - DEMO_NOW_MS) / 86_400_000,
                    );
                    return (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          remaining <= 3
                            ? "bg-[#ffeae8] text-[#a8443a]"
                            : remaining <= 7
                              ? "bg-[#fff3dc] text-[#8a6d20]"
                              : "bg-[#d0ece2] text-[#1b6b52]"
                        }`}
                      >
                        {remaining <= 0
                          ? "已逾期"
                          : remaining <= 3
                            ? `⚠ 仅剩 ${remaining} 天`
                            : remaining <= 7
                              ? `⏳ 剩余 ${remaining} 天`
                              : `剩余 ${remaining} 天`}
                      </span>
                    );
                  })()}
                </div>
                <p className="mt-2 text-xs text-[#778681]">
                  整理为一个 ZIP；返修会新增版本，历史提交保留。
                </p>
              </div>

              <div className="workbench-section-grid grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_300px]">
                <div>
                  {!canSubmit ? (
                    <div
                      role="alert"
                      className="mb-4 flex items-start gap-3 rounded-xl border border-[#e1d2a6] bg-[#fff9e9] p-4 text-sm text-[#765e21]"
                    >
                      <LockKeyhole
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden
                      />
                      当前状态为“{selectedBatch.status}”，不能新建提交；历史版本仍可查看。
                    </div>
                  ) : null}
                  <div
                    aria-disabled={!canSubmit}
                    aria-busy={
                      uploadPhase === "validating" ||
                      uploadPhase === "uploading"
                    }
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event: DragEvent<HTMLDivElement>) => {
                      event.preventDefault();
                      receiveBatchFile(event.dataTransfer.files[0]);
                    }}
                    className={`workbench-dropzone ${file ? "has-file" : ""} ${!canSubmit ? "is-disabled" : ""} flex min-h-44 flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 text-center transition ${
                      file
                        ? "border-[#7fa99f] bg-[#f6faf9]"
                        : "border-[#c6d4d0] bg-[#fbfcfc]"
                    }`}
                  >
                    <Upload className="h-6 w-6 text-[#2e695c]" aria-hidden />
                    <p className="mt-3 max-w-md truncate text-sm font-bold text-[#2b5148]">
                      {file
                        ? file.name
                        : `拖拽${selectedBatch.label}的单个 ZIP，或选择本地文件`}
                    </p>
                    <p className="mt-1.5 text-xs text-[#758580]">
                      仅 .ZIP · 不超过 500 MB · 本地 Mock 校验
                      {file
                        ? ` · ${(file.size / 1024 / 1024).toFixed(1)} MB`
                        : ""}
                    </p>
                    <input
                      ref={inputRef}
                      type="file"
                      disabled={!canSubmit}
                      accept=".zip,application/zip"
                      className="sr-only"
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        receiveBatchFile(event.target.files?.[0])
                      }
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      className="mt-3"
                      disabled={!canSubmit}
                      onClick={() => inputRef.current?.click()}
                    >
                      选择 ZIP
                    </Button>
                  </div>
                  <div
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                    className={`workbench-upload-status mt-3 flex items-center gap-2 rounded-xl bg-[#f4f7f6] px-4 py-3 text-xs font-semibold ${uploadPhaseContent.tone}`}
                  >
                    <UploadPhaseIcon
                      className={`h-4 w-4 ${
                        uploadPhase === "validating" ||
                        uploadPhase === "uploading"
                          ? "animate-spin"
                          : ""
                      }`}
                      aria-hidden
                    />
                    {uploadPhaseContent.label}
                  </div>
                  {validationError ? (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-semibold text-[#98463b]"
                    >
                      {validationError}
                    </p>
                  ) : null}
                  <label className="mt-4 block">
                    <span className="text-xs font-semibold text-[#45645c]">
                      提交说明
                    </span>
                    <textarea
                      value={submissionNote}
                      onChange={(event) =>
                        setSubmissionNote(event.target.value)
                      }
                      rows={3}
                      disabled={!canSubmit}
                      placeholder="说明本批次十集内容、修改点与需要审核关注的集数"
                      className="mt-1.5 w-full resize-none rounded-xl border border-[#cbd8d4] p-3 text-sm leading-5 outline-none disabled:bg-[#f4f6f5] focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
                    />
                  </label>
                  <div className="mt-4 flex justify-end gap-2">
                    {uploadPhase === "failed" ||
                    uploadPhase === "duplicate" ? (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setFile(null);
                          setUploadPhase("idle");
                          setValidationError("");
                          if (inputRef.current) inputRef.current.value = "";
                        }}
                      >
                        <RefreshCw className="h-4 w-4" aria-hidden />
                        重试
                      </Button>
                    ) : null}
                    <Button
                      disabled={uploadPhase !== "ready" || !canSubmit}
                      onClick={submitBatchWork}
                    >
                      <Send className="h-4 w-4" aria-hidden />
                      提交 V{nextVersion}
                    </Button>
                  </div>
                </div>

                <div className="workbench-subpanel workbench-history rounded-xl border border-[#e0e7e5] bg-[#fbfcfc]">
                  <div className="workbench-subpanel__header border-b border-[#e3e9e7] px-4 py-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-[#36574f]">
                      <History className="h-4 w-4" aria-hidden />
                      版本历史
                    </h3>
                  </div>
                  {versionHistory.length ? (
                  <ol className="max-h-[360px] divide-y divide-[#e5ebe9] overflow-y-auto">
                      {versionHistory.map((version, index) => (
                        <li key={version.id} className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e8f1ee] text-xs font-bold text-[#285c50]">
                              V{version.version}
                            </span>
                            <StatusBadge
                              status={
                                index === 0 &&
                                (localVersions[batchKey]?.length ?? 0) > 0
                                  ? "最新提交"
                                  : version.status
                              }
                            />
                          </div>
                          <p className="mt-3 truncate text-xs font-semibold text-[#36574f]">
                            {version.fileName}
                          </p>
                          <p className="mt-1 text-[11px] text-[#687570]">
                            {formatDate(version.submittedAt, timeZone)}
                          </p>
                          <p className="mt-2 truncate font-mono text-[11px] text-[#687570]">
                            {version.fileHash}
                          </p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="px-5 py-10 text-center">
                      <FileText
                        className="mx-auto h-6 w-6 text-[#9ba8a4]"
                        aria-hidden
                      />
                      <p className="mt-3 text-xs font-semibold text-[#71817d]">
                        暂无提交版本
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </Surface>

            <Surface className="workbench-card workbench-review-card overflow-hidden">
              <div className="workbench-card__header flex items-start justify-between gap-4 border-b border-[#e0e8e6] px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 font-bold text-[#1c4138]">
                    <MessageSquareWarning
                      className="h-4 w-4"
                      aria-hidden
                    />
                    处理记录
                  </h2>
                </div>
                <StatusBadge status={selectedBatch.status} />
              </div>
              <div className="workbench-section-grid grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_270px]">
                <div>
                  <ol
                    aria-label="任务操作记录"
                    className="mt-5 space-y-0"
                  >
                    {[
                      {
                        title: "试稿提交",
                        detail: trialComplete
                          ? "试稿文件已提交并通过审核"
                          : "等待试稿文件提交",
                        time: trialReviewTime ? formatDate(trialReviewTime, timeZone) : undefined,
                        done: trialComplete,
                      },
                      {
                        title: `${selectedBatch.label}提交`,
                        detail: versionHistory.length
                          ? `已提交作品 V${versionHistory[0].version}，提交记录已保留`
                          : `等待${selectedBatch.label}作品提交`,
                        time: versionHistory[0]?.submittedAt
                          ? formatDate(versionHistory[0].submittedAt, timeZone)
                          : undefined,
                        done: versionHistory.length > 0,
                      },
                      {
                        title: /返修|未通过/.test(selectedBatch.status)
                          ? `${selectedBatch.label}驳回`
                          : `${selectedBatch.label}审核`,
                        detail: /返修/.test(selectedBatch.status)
                          ? "审核未通过，等待重新提交修订版本"
                          : /未通过/.test(selectedBatch.status)
                            ? "本阶段审核未通过"
                            : /通过|完成/.test(selectedBatch.status)
                              ? "本阶段审核已通过"
                              : "等待本阶段审核处理",
                        time: selectedReviewTime
                          ? formatDate(selectedReviewTime, timeZone)
                          : undefined,
                        done: /通过|返修|未通过|完成/.test(selectedBatch.status),
                      },
                    ].filter((item) => item.done && item.time).map((item, index, items) => (
                      <li key={`${item.title}-${index}`} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={`mt-1 h-3 w-3 rounded-full border-2 ${
                              item.done
                                ? "border-[#2b7667] bg-[#2b7667]"
                                : "border-[#c3b36e] bg-white"
                            }`}
                          />
                          {index < items.length - 1 ? (
                            <span className="h-14 w-px bg-[#dbe4e1]" />
                          ) : null}
                        </div>
                        <div className="pb-5">
                          <p className="text-xs font-bold text-[#34564e]">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[11px] text-[#687570]">
                            {item.detail}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-[#8a9894]">
                            {item.time}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

              </div>
            </Surface>
          </section>

          <aside
            aria-label="批次价格与履约摘要"
            className="workbench-aside sticky top-24 space-y-4"
          >
            <Surface className="workbench-card workbench-price-card overflow-hidden">
              <div className="workbench-card__header border-b border-[#e0e8e6] px-5 py-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#71827d]">
                  任务报酬
                </p>
                <h2 className="mt-1 font-bold text-[#1b4037]">
                  {selectedBatch.label} · {selectedBatch.scope}
                </h2>
              </div>
              <dl className="divide-y divide-[#e5ebe9]">
                <div className="workbench-price-row workbench-price-row--primary px-5 py-4">
                  <dt className="flex items-center gap-2 text-xs font-semibold text-[#667a74]">
                    <CheckCircle2
                      className="h-4 w-4 text-[#2d6b5b]"
                      aria-hidden
                    />
                    正常报酬
                  </dt>
                  <dd className="mt-2 text-xl font-bold tracking-[-0.03em] text-[#174d40]">
                    {formatMoney(selectedProject.task.reward)}
                  </dd>
                </div>
                <div className="workbench-price-row px-5 py-4">
                  <dt className="flex items-center gap-2 text-xs font-semibold text-[#667a74]">
                    <ShieldAlert
                      className="h-4 w-4 text-[#a24b40]"
                      aria-hidden
                    />
                    未过审价格
                  </dt>
                  <dd className="mt-2 text-lg font-bold text-[#8b453b]">
                    {formatMoney(selectedProject.task.reward)}
                  </dd>
                </div>
                <div className="workbench-price-row px-5 py-4">
                  <dt className="flex items-center gap-2 text-xs font-semibold text-[#667a74]">
                    <Clock3
                      className="h-4 w-4 text-[#8a6d24]"
                      aria-hidden
                    />
                    延期交付价格
                  </dt>
                  <dd className="mt-2 text-lg font-bold text-[#755b20]">
                    {formatMoney(selectedProject.task.reward)}
                  </dd>
                </div>
              </dl>
            </Surface>

            <Surface className="workbench-card workbench-summary-side p-5">
              <h2 className="font-bold text-[#1b4037]">履约摘要</h2>
              <dl className="mt-4 space-y-4 text-xs">
                <div>
                  <dt className="text-[#788783]">交付截止</dt>
                  <dd className="mt-1 font-bold leading-5 text-[#36574f]">
                    {formatDate(selectedBatch.deadline, timeZone)}
                  </dd>
                  <button
                    type="button"
                    onClick={() => setShowUtc((value) => !value)}
                    className="mt-1 font-semibold text-[#267060] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
                  >
                    {showUtc
                      ? "返回本地时间"
                      : `UTC：${formatDate(selectedBatch.deadline, timeZone, true)}`}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#788783]">剧本权限</dt>
                  <dd>
                    <StatusBadge
                      status={
                        effectiveAccess === "active"
                          ? "有效"
                          : effectiveAccess === "locked"
                            ? "未开放"
                            : "已收回"
                      }
                    />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#788783]">交付方式</dt>
                  <dd className="font-bold text-[#36574f]">单个 ZIP</dd>
                </div>
              </dl>
            </Surface>

            {displayedReviewFeedback &&
            (displayedReviewFeedback.action === "revise" ||
              displayedReviewFeedback.action === "reject") ? (
              <div
                className="overflow-hidden rounded-2xl border border-[#e6c79b] bg-[#fffaf1] shadow-[0_2px_10px_rgba(120,80,20,.06)]"
                role="alert"
                aria-label="审核驳回信息"
              >
                <div className="border-b border-[#f0ddbd] px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 items-center rounded-full bg-[#c2561b] px-2.5 text-[11px] font-bold text-white">
                      {displayedReviewFeedback.unitLabel || "本阶段"}
                    </span>
                    <h3 className="text-sm font-bold text-[#5e3a12]">
                      {displayedReviewFeedback.action === "revise"
                        ? "审核未通过 · 需修改"
                        : "审核未通过 · 已驳回"}
                    </h3>
                  </div>
                  <p className="mt-2 text-[11px] text-[#8a6a35]">
                    {formatDate(displayedReviewFeedback.decidedAt, timeZone)}
                  </p>
                </div>
                <div className="space-y-3 px-5 py-4">
                  <div className="text-xs leading-6 text-[#6b4c1d]">
                    <p className="font-bold text-[#4e3a12]">驳回原因</p>
                    <p className="mt-1">
                      {displayedReviewFeedback.reason || "审核未通过，请查看并修改后重新提交。"}
                    </p>
                  </div>
                  {displayedReviewFeedback.deadline ? (
                    <dl className="text-xs leading-5 text-[#6b4c1d]">
                      <div className="flex items-start gap-3 rounded-xl border border-[#e9cc91] bg-[#fff6df] px-3 py-3">
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-[#a66816] shadow-[0_1px_2px_rgba(120,80,20,.08)]">
                          <Clock3 className="h-4 w-4" aria-hidden />
                        </span>
                        <div>
                          <dt className="font-bold text-[#4e3a12]">新的返修截止时间</dt>
                          <dd className="mt-0.5 text-sm font-bold text-[#8b5212]">
                            {formatDate(displayedReviewFeedback.deadline, timeZone)}
                          </dd>
                          <p className="mt-0.5 text-[10px] text-[#9a7843]">请在截止时间前完成修改并重新提交</p>
                        </div>
                      </div>
                    </dl>
                  ) : null}
                  {displayedReviewFeedback.attachments.length ? (
                    <div>
                      <p className="text-xs font-bold text-[#4e3a12]">审核说明附件</p>
                      <ul className="mt-2 space-y-1.5">
                        {displayedReviewFeedback.attachments.map((file) => (
                          <li
                            key={file.name}
                            className="flex items-center gap-2 rounded-lg border border-[#eed9b5] bg-white px-3 py-2 text-xs text-[#6b4c1d]"
                          >
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#a3702c]" aria-hidden />
                            <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
                            <span className="shrink-0 text-[10px] text-[#9a7a45]">
                              {formatFileSize(file.size)}
                            </span>
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e6c79b] px-2 text-[11px] font-bold text-[#8a5d20] transition hover:bg-[#fff4de]"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden />
                              查看
                            </a>
                            <a
                              href={file.url}
                              download={file.name}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-[#8a5d20] px-2 text-[11px] font-bold text-white transition hover:bg-[#704918]"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden />
                              下载
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

          </aside>
        </div>
      </div>

      <Dialog
        open={scriptDialogOpen}
        title={isTrialBatch ? "试稿资料查看" : "完整剧本查看"}
        description={`${scriptFileName} · ${selectedProject.task.id}`}
        width="max-w-[96vw]"
        onClose={() => setScriptDialogOpen(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={() => setShowUtc((value) => !value)}
              className="client-button client-button--secondary inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-semibold"
            >
              {showUtc ? "使用本地水印时间" : "使用 UTC 水印时间"}
            </button>
            <Button onClick={() => setScriptDialogOpen(false)}>关闭剧本</Button>
          </div>
        }
      >
        <div
          tabIndex={0}
          role="document"
          aria-label={`${selectedProject.title}完整剧本`}
          onCopy={(event) => event.preventDefault()}
          onCut={(event) => event.preventDefault()}
          onContextMenu={(event) => event.preventDefault()}
          onDragStart={(event) => event.preventDefault()}
          onKeyDown={preventReaderShortcut}
          className="workbench-reader relative min-h-[72vh] overflow-y-auto bg-[#fffdf8] p-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b7667] sm:p-8"
        >
          <div
            aria-hidden
            className="workbench-watermark pointer-events-none absolute inset-0 z-10 grid select-none grid-cols-2 grid-rows-5 overflow-hidden opacity-[0.13]"
          >
            {Array.from({ length: 10 }).map((_, index) => (
              <span
                key={index}
                className="flex -rotate-[24deg] items-center justify-center whitespace-nowrap text-[10px] font-bold tracking-[0.08em] text-[#315b52]"
              >
                {watermark}
              </span>
            ))}
          </div>
          <div className="relative z-0 mx-auto max-w-4xl select-none">
            <div className="mb-7 border-b border-[#e6e0d3] pb-5">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#7b7465]">
                {selectedBatch.id === "trial" ? "Trial script · 试稿文件" : "Confidential script · 完整剧本"}
              </p>
              <h3 className="mt-2 text-xl font-bold text-[#332f28]">
                {scriptFileName}
              </h3>
              <p className="mt-2 text-xs text-[#827b6d]">
                授权用户：{user.id} · 追踪码：{trace}
              </p>
            </div>
            <div className="whitespace-pre-line text-[15px] leading-8 text-[#4c483f]">
              {selectedBatch.id === "trial"
                ? selectedBatch.script
                : selectedProject.fullScript.trim() || selectedBatch.script}
            </div>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={contractDialogOpen}
        title="创作合同"
        description={`${selectedProject.title} · ${selectedProject.task.id}`}
        onClose={() => {
          setContractDialogOpen(false);
          setContractChecked(false);
          setContractSigningStep("terms");
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setContractDialogOpen(false);
                setContractChecked(false);
                setContractSigningStep("terms");
              }}
            >
              取消
            </Button>
            {contractSigningStep === "terms" ? (
              <Button disabled={!contractChecked} onClick={() => setContractSigningStep("qr")}>
                <QrCode className="h-4 w-4" aria-hidden />生成手机签约二维码
              </Button>
            ) : contractSigningStep === "qr" ? (
              <Button onClick={() => { setContractSigningStep("signed"); notify("已检测到手机签名，请确认签署完成"); }}>
                <CheckCircle2 className="h-4 w-4" aria-hidden />模拟手机扫码签名
              </Button>
            ) : (
              <Button onClick={() => {
                setSignedProjectIds((current) => {
                  const next = new Set(current);
                  next.add(selectedProject.id);
                  return next;
                });
                audit("client.contract.signed", { projectId: selectedProject.id });
                setContractDialogOpen(false);
                setContractChecked(false);
                setContractSigningStep("terms");
                notify("合同签约完成！现在可以查看完整剧本并提交各阶段任务");
              }}>
                <CheckCircle2 className="h-4 w-4" aria-hidden />确认签署并开始制作
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-4 text-sm leading-6 text-[#4a5f58]">
          <div className="rounded-xl border border-[#d8e3df] bg-[#f8faf9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#798883]">
              项目信息
            </h3>
            <div className="mt-2 grid gap-1.5">
              <p>
                <span className="font-semibold text-[#36574f]">项目名称：</span>
                {selectedProject.title}
              </p>
              <p>
                <span className="font-semibold text-[#36574f]">总报酬：</span>
                {formatMoney(selectedProject.task.reward)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#d8e3df] bg-[#f8faf9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#798883]">
              权利转让条款
            </h3>
            <p className="mt-2 text-xs text-[#6c7d78]">
              版本 {selectedProject.task.rightsVersion}
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#5a6b65]">
              <li>· 创作者确认交付内容的知识产权在验收后完全转让予甲方</li>
              <li>· 创作者保留署名权，甲方保留自行署名或匿名的权利</li>
              <li>· 转让范围涵盖全部交付物，包括剧本正文、大纲、素材及衍生内容</li>
              <li>· 任何一方不得在未获书面许可前将剧本内容泄露给第三方</li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#d8e3df] bg-[#f8faf9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#798883]">
              保密条款
            </h3>
            <p className="mt-2 text-xs text-[#6c7d78]">
              版本 {selectedProject.task.ndaVersion}
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#5a6b65]">
              <li>· 创作者对剧本内容、任务要求及平台运营数据承担无限期保密义务</li>
              <li>· 不得以截图、录屏、复制、下载或任何方式向第三方泄露剧本</li>
              <li>· 项目存续期间及终止后，保密义务延续至信息进入公知领域</li>
              <li>· 违反保密条款将承担相应法律责任并扣除全部未结算报酬</li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#d8e3df] bg-[#f8faf9] p-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#798883]">
              分阶段交付截止时间
            </h3>
            <div className="mt-2 text-xs text-[#5a6b65]">
              {selectedProject.batches
                .filter((b) => b.id !== "trial")
                .map((b) => (
                  <p key={b.id} className="flex justify-between py-1">
                    <span>
                      {b.label}（{b.scope}）
                    </span>
                    <span className="font-semibold text-[#36574f]">
                      {formatDate(b.deadline, timeZone)}
                    </span>
                  </p>
                ))}
            </div>
          </div>

          {contractSigningStep !== "terms" ? (
            <div className="grid gap-4 rounded-xl border border-[#cfe2da] bg-[#f4faf7] p-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-lg border-8 border-white bg-[#17251f] shadow-[0_4px_16px_rgba(23,99,77,.12)]">
                <div className="relative h-24 w-24 overflow-hidden rounded bg-[#17251f]" aria-label="手机签约二维码">
                  <div className="absolute inset-0 opacity-90" style={{ backgroundImage: "repeating-linear-gradient(0deg, #fff 0 3px, transparent 3px 7px), repeating-linear-gradient(90deg, transparent 0 5px, #fff 5px 8px)" }} />
                  <span className="absolute left-1.5 top-1.5 h-6 w-6 border-4 border-white bg-[#17251f]" />
                  <span className="absolute bottom-1.5 right-1.5 h-6 w-6 border-4 border-white bg-[#17251f]" />
                  <QrCode className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded bg-white p-1 text-[#17634d]" />
                </div>
              </div>
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-[#245745]"><Smartphone className="h-4 w-4" />请使用手机扫码签名</p>
                <p className="mt-2 text-xs leading-5 text-[#5d766b]">扫码后在手机端确认合同内容并完成电子签名。签名完成后返回本页面确认。</p>
                {contractSigningStep === "signed" ? <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#237254]">手机签名已完成</p> : null}
              </div>
            </div>
          ) : null}
          <label className="flex items-start gap-3 rounded-xl border border-[#d8e3df] bg-[#f5f8f7] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={contractChecked}
              onChange={(event) => setContractChecked(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#bcc7c3] text-[#1f6e5a] focus:ring-[#2b7667]"
            />
            <span className="text-xs leading-5 text-[#4a5f58]">
              我已阅读并同意创作合同条款
            </span>
          </label>
        </div>
      </Dialog>

      <Dialog
        open={messageOpen}
        title="联系管理后台"
        description={`${selectedProject.title} · ${selectedProject.task.id}，本对话仅归属于当前任务。`}
        onClose={() => {
          setMessageOpen(false);
          setMessageDraft("");
          setMessageImage(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setMessageOpen(false);
                setMessageImage(null);
              }}
            >
              关闭
            </Button>
            <Button
              disabled={
                (!messageDraft.trim() && !messageImage) || !onSendTaskMessage
              }
              onClick={sendCreatorTaskMessage}
            >
              <Send className="h-4 w-4" aria-hidden />
              发送消息
            </Button>
          </>
        }
      >
        <div className="mb-4 rounded-xl border border-[#cfe0da] bg-[#f2f8f5] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dceee8] text-[#17634d]"><Send className="h-4 w-4" aria-hidden /></span>
              <div>
                <p className="text-sm font-bold text-[#294f45]">Telegram Messenger</p>
                <p className="mt-1 text-xs leading-5 text-[#70817b]">平台预留的任务负责人联系方式，添加后可通过 Telegram 沟通。</p>
              </div>
            </div>
            <StatusBadge status="平台已验证" />
          </div>
          <div className="mt-3 rounded-xl border border-[#d8e3df] bg-white p-3">
            <p className="text-[11px] font-semibold text-[#788983]">任务负责人 · Telegram 用户名</p>
            <p className="mt-1.5 break-all font-mono text-sm font-bold text-[#26594c]">{telegramManagerHandle}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={copyTelegramContact}><Copy className="h-4 w-4" aria-hidden />复制联系方式</Button>
            <a href={telegramManagerUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-[#174f43] bg-[#174f43] px-3 text-xs font-bold text-white transition hover:bg-[#103e35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"><Send className="h-4 w-4" aria-hidden />打开 Telegram 添加</a>
          </div>
        </div>
        <div className="max-h-[360px] space-y-3 overflow-y-auto rounded-xl bg-[#f4f7f6] p-3">
          {activeTaskMessages.length ? (
            activeTaskMessages.map((message) => {
              const mine = message.sender === "creator";
              return (
                <div
                  key={message.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[84%] rounded-2xl px-4 py-3 ${
                      mine
                        ? "rounded-br-md bg-[#17634d] text-white"
                        : "rounded-bl-md border border-[#d7e2de] bg-white text-[#315047]"
                    }`}
                  >
                    <p
                      className={`text-[11px] font-semibold ${
                        mine ? "text-white/70" : "text-[#74847f]"
                      }`}
                    >
                      {message.senderName}
                    </p>
                    {message.attachment ? (
                      <img
                        src={message.attachment.url}
                        alt={message.attachment.name}
                        className="mt-2 max-h-56 w-full rounded-xl object-cover"
                      />
                    ) : null}
                    {message.body &&
                    (!message.attachment || message.body !== "图片") ? (
                      <p className="mt-1 text-sm leading-6">{message.body}</p>
                    ) : null}
                    <p
                      className={`mt-1 text-[10px] ${
                        mine ? "text-white/55" : "text-[#8d9995]"
                      }`}
                    >
                      {formatDate(message.sentAt, timeZone)}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex min-h-32 flex-col items-center justify-center text-center">
              <Mail className="h-6 w-6 text-[#81918c]" aria-hidden />
              <p className="mt-2 text-sm font-semibold text-[#4f645e]">暂无任务消息</p>
              <p className="mt-1 text-xs text-[#7b8a85]">你可以直接向管理后台询问任务要求。</p>
            </div>
          )}
        </div>
        <label className="mt-4 block">
          <span className="text-sm font-semibold text-[#36574f]">消息内容</span>
          <textarea
            value={messageDraft}
            onChange={(event) => setMessageDraft(event.target.value)}
            rows={3}
            placeholder="请输入与当前任务有关的问题或说明"
            className="mt-2 w-full resize-none rounded-xl border border-[#cbd8d4] p-3 text-sm leading-6 outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#cbd8d4] bg-white px-3 text-xs font-bold text-[#376057] transition hover:border-[#94b5ac] hover:bg-[#f3f8f6]">
            <ImagePlus className="h-4 w-4" aria-hidden />
            添加图片
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(event) => {
                const nextFile = event.target.files?.[0];
                event.target.value = "";
                if (!nextFile) return;
                void readTaskMessageImage(nextFile)
                  .then(setMessageImage)
                  .catch((error: Error) => notify(error.message, "warning"));
              }}
            />
          </label>
          <span className="text-[11px] text-[#7b8a85]">
            PNG / JPG / WEBP / GIF，单张不超过 8 MB
          </span>
        </div>
        {messageImage ? (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#d8e3df] bg-[#f5f8f7] p-3">
            <img
              src={messageImage.url}
              alt={messageImage.name}
              className="h-14 w-14 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-[#36574f]">
                {messageImage.name}
              </p>
              <p className="mt-1 text-[11px] text-[#7b8a85]">图片将在本次任务对话中发送</p>
            </div>
            <button
              type="button"
              aria-label="移除待发送图片"
              onClick={() => setMessageImage(null)}
              className="rounded-lg p-2 text-[#7f8d88] hover:bg-white hover:text-[#8f3e36]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={appealOpen}
        title={`申诉 ${selectedBatch.label} 审核结论`}
        description="每个剧本批次仅可申诉一次。提交后，本批次结算立即冻结等待独立复核。"
        onClose={() => setAppealOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAppealOpen(false)}>
              取消
            </Button>
            <Button
              type="submit"
              form="batch-appeal-form"
              disabled={appealText.trim().length < 10}
            >
              提交申诉
            </Button>
          </>
        }
      >
        <form id="batch-appeal-form" onSubmit={submitAppeal}>
          <label className="block">
            <span className="text-sm font-semibold text-[#36574f]">
              申诉事实与证据
            </span>
            <textarea
              autoFocus
              value={appealText}
              onChange={(event) => setAppealText(event.target.value)}
              rows={5}
              placeholder="至少 10 个字，请标明有争议的集数并引用对应任务要求"
              className="mt-2 w-full resize-none rounded-xl border border-[#cbd8d4] p-3 text-sm leading-6 outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
        </form>
      </Dialog>
    </div>
  );
}

function MessageCenter({
  shared,
  invitationItems,
  applicationItems,
  taskMessages,
  onSendTaskMessage,
}: {
  shared: SharedPageProps;
  invitationItems: InvitationView[];
  applicationItems: InvitationView[];
  taskMessages: readonly TaskMessage[];
  onSendTaskMessage?: (input: SendTaskMessageInput) => void;
}) {
  const { role, user, taskItems, timeZone, audit, notify } = shared;
  const threads = useMemo(() => {
    const projectRows = creationProjects
      .map((project) => {
        const units = productionUnits
          .filter((unit) => unit.projectId === project.id)
          .sort((a, b) => a.sequence - b.sequence);
        const currentUnit =
          units.find((unit) => unit.id === project.currentUnitId) ?? units[0];
        const visible =
          role === "super_admin" ||
          units.some((unit) => unit.assignedCreatorId === user.id);
        if (!visible) return null;
        return {
          id: project.id,
          title: project.title,
          source:
            currentUnit?.assignmentMode === "invite"
              ? "定向邀请"
              : "公开报名",
          status: currentUnit?.label ?? "项目沟通",
        };
      })
      .filter(
        (
          item,
        ): item is {
          id: string;
          title: string;
          source: string;
          status: string;
        } => Boolean(item),
      );
    const taskRows = taskItems
      .filter((task) => {
        const hasScopedRecord =
          invitationItems.some(
            (item) => item.taskId === task.id && item.creatorId === user.id,
          ) ||
          applicationItems.some(
            (item) => item.taskId === task.id && item.creatorId === user.id,
          );
        return (
          role === "super_admin" ||
          task.assignedTo === user.id ||
          hasScopedRecord
        );
      })
      .map((task) => ({
        id: task.id,
        title: task.title,
        source: invitationItems.some(
          (item) => item.taskId === task.id && item.creatorId === user.id,
        )
          ? "定向邀请"
          : applicationItems.some(
                (item) => item.taskId === task.id && item.creatorId === user.id,
              )
            ? "公开报名"
            : "平台任务",
        status: task.status,
      }));
    return Array.from(
      new Map([...projectRows, ...taskRows].map((item) => [item.id, item])).values(),
    );
  }, [
    applicationItems,
    invitationItems,
    role,
    taskItems,
    user.id,
  ]);
  const [selectedThreadId, setSelectedThreadId] = useState(
    () => threads[0]?.id ?? "",
  );
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<TaskMessageImage | null>(null);
  const selectedThread =
    threads.find((thread) => thread.id === selectedThreadId) ?? threads[0];
  const activeMessages = selectedThread
    ? taskMessages.filter((message) => message.taskId === selectedThread.id)
    : [];

  function sendMessage() {
    if (
      !selectedThread ||
      (!draft.trim() && !image) ||
      !onSendTaskMessage
    ) {
      return;
    }
    onSendTaskMessage({
      taskId: selectedThread.id,
      sender: "creator",
      senderName: user.name,
      body: draft,
      attachment: image ?? undefined,
    });
    audit("client.task_message.sent", {
      taskId: selectedThread.id,
      messageLength: draft.trim().length,
      hasImage: Boolean(image),
    });
    setDraft("");
    setImage(null);
    notify("消息已发送到当前项目对话。", "success");
  }

  if (!selectedThread) {
    return (
      <div>
        <PageHeader
          eyebrow="Project messages"
          title="消息通知"
          description="按项目查看通知并与管理端沟通。"
        />
        <Surface>
          <EmptyState
            icon={MessageSquareWarning}
            title="暂无项目消息"
            description="报名、接受邀请或进入制作后，对应项目会出现在这里。"
          />
        </Surface>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Project messages"
        title="消息通知"
        description="通知与聊天按项目归档，支持文字和图片沟通。"
        action={
          <span className="rounded-full bg-[#e8f1ee] px-3 py-2 text-xs font-bold text-[#285c50]">
            {threads.length} 个项目
          </span>
        }
      />
      <Surface className="overflow-hidden">
        <div className="grid min-h-[640px] lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="border-b border-[#e1e8e6] bg-[#f8faf9] lg:border-b-0 lg:border-r">
            <div className="border-b border-[#e1e8e6] px-5 py-4">
              <h2 className="font-bold text-[#244a40]">项目通知</h2>
              <p className="mt-1 text-xs text-[#74837f]">选择项目进入对应聊天</p>
            </div>
            <div className="max-h-[580px] space-y-2 overflow-y-auto p-3">
              {threads.map((thread) => {
                const messages = taskMessages.filter(
                  (message) => message.taskId === thread.id,
                );
                const latest = messages[messages.length - 1];
                const active = thread.id === selectedThread.id;
                const unread = active
                  ? 0
                  : messages.filter((message) => message.sender === "admin")
                      .length;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      setSelectedThreadId(thread.id);
                      setImage(null);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                      active
                        ? "border-[#9fc0b7] bg-white shadow-sm"
                        : "border-transparent hover:border-[#d8e3df] hover:bg-white"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="rounded-full bg-[#e8f2ee] px-2 py-0.5 text-[10px] font-bold text-[#2b6657]">
                        {thread.source}
                      </span>
                      {unread > 0 ? (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#b64b3e] px-1 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      ) : null}
                    </span>
                    <strong className="mt-2 block line-clamp-2 text-sm leading-5 text-[#294d44]">
                      {thread.title}
                    </strong>
                    <span className="mt-1 block truncate text-[11px] text-[#788783]">
                      {latest
                        ? `${latest.senderName}：${latest.attachment ? "[图片] " : ""}${latest.body}`
                        : `${thread.status} · 暂无消息`}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="flex min-w-0 flex-col bg-white">
            <div className="flex items-center justify-between gap-4 border-b border-[#e1e8e6] px-5 py-4">
              <div className="min-w-0">
                <h2 className="truncate font-bold text-[#1b4037]">
                  {selectedThread.title}
                </h2>
                <p className="mt-1 text-xs text-[#74837f]">
                  {selectedThread.source} · {selectedThread.id}
                </p>
              </div>
              <StatusBadge status={selectedThread.status} />
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f8f7] p-4 sm:p-5">
              {activeMessages.length ? (
                activeMessages.map((message) => {
                  const mine = message.sender === "creator";
                  return (
                    <div
                      key={message.id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[84%] rounded-2xl px-4 py-3 sm:max-w-[68%] ${
                          mine
                            ? "rounded-br-md bg-[#17634d] text-white"
                            : "rounded-bl-md border border-[#d7e2de] bg-white text-[#315047]"
                        }`}
                      >
                        <p
                          className={`text-[11px] font-semibold ${
                            mine ? "text-white/70" : "text-[#74847f]"
                          }`}
                        >
                          {message.senderName}
                        </p>
                        {message.attachment ? (
                          <img
                            src={message.attachment.url}
                            alt={message.attachment.name}
                            className="mt-2 max-h-72 w-full rounded-xl object-cover"
                          />
                        ) : null}
                        {message.body &&
                        (!message.attachment || message.body !== "图片") ? (
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
                            {message.body}
                          </p>
                        ) : null}
                        <p
                          className={`mt-1.5 text-[10px] ${
                            mine ? "text-white/55" : "text-[#8d9995]"
                          }`}
                        >
                          {formatDate(message.sentAt, timeZone)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex min-h-80 flex-col items-center justify-center text-center">
                  <Mail className="h-7 w-7 text-[#81918c]" aria-hidden />
                  <p className="mt-3 text-sm font-bold text-[#4f645e]">暂无项目消息</p>
                  <p className="mt-1 text-xs text-[#7b8a85]">可直接向管理端询问任务要求。</p>
                </div>
              )}
            </div>

            <div className="border-t border-[#e1e8e6] p-4">
              {image ? (
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#d8e3df] bg-[#f5f8f7] p-3">
                  <img
                    src={image.url}
                    alt={image.name}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <p className="min-w-0 flex-1 truncate text-xs font-bold text-[#36574f]">
                    {image.name}
                  </p>
                  <button
                    type="button"
                    aria-label="移除待发送图片"
                    onClick={() => setImage(null)}
                    className="rounded-lg p-2 text-[#7f8d88] hover:bg-white hover:text-[#8f3e36]"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : null}
              <div className="flex items-end gap-2">
                <label className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#cbd8d4] text-[#42655c] transition hover:border-[#94b5ac] hover:bg-[#f3f8f6]">
                  <span className="sr-only">添加图片</span>
                  <ImagePlus className="h-5 w-5" aria-hidden />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="sr-only"
                    onChange={(event) => {
                      const nextFile = event.target.files?.[0];
                      event.target.value = "";
                      if (!nextFile) return;
                      void readTaskMessageImage(nextFile)
                        .then(setImage)
                        .catch((error: Error) =>
                          notify(error.message, "warning"),
                        );
                    }}
                  />
                </label>
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  rows={2}
                  placeholder="输入与当前项目有关的问题或说明"
                  className="min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-[#cbd8d4] px-3 py-2.5 text-sm leading-5 outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
                />
                <Button
                  className="h-11 shrink-0"
                  disabled={(!draft.trim() && !image) || !onSendTaskMessage}
                  onClick={sendMessage}
                >
                  <Send className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">发送</span>
                </Button>
              </div>
              <p className="mt-2 text-[11px] text-[#86938f]">
                Enter 发送，Shift + Enter 换行；图片上限 8 MB。
              </p>
            </div>
          </section>
        </div>
      </Surface>
    </div>
  );
}

function AccountSettingsPanel({
  shared,
  onboardingStatus,
  onboardingAttempts,
  onOpenOnboarding,
}: {
  shared: SharedPageProps;
  onboardingStatus: OnboardingApplicationStatus;
  onboardingAttempts: number;
  onOpenOnboarding: () => void;
}) {
  const { user, audit, notify } = shared;
  const [displayName, setDisplayName] = useState(user.name);
  const [contactEmail, setContactEmail] = useState("creator@yuantu.example");
  const [activeSection, setActiveSection] = useState<"account" | "onboarding" | "profile">("account");

  return (
    <Surface className="overflow-hidden">
      <div id="account-settings-section" className="border-b border-[#e1e8e6] px-5 py-4">
        <h2 className="font-bold text-[#1b4037]">账号设置</h2>
        <p className="mt-1 text-xs text-[#74837f]">
          更新展示资料与账号信息。
        </p>
      </div>
      <div className="grid gap-8 p-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="self-start lg:sticky lg:top-24">
          <nav aria-label="账号设置目录" className="rounded-2xl border border-[#d8e3df] bg-[#f8faf9] p-3">
            <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#87948f]">目录</p>
            {[
              ["account", "账号设置"],
              ["onboarding", "入驻申请"],
              ["profile", "账号资料与安全"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id as "account" | "onboarding" | "profile")}
                className={`mt-1 block w-full rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${activeSection === id ? "bg-white font-bold text-[#245b4c] shadow-sm ring-1 ring-[#dbe8e3]" : "text-[#587069] hover:bg-white hover:text-[#245b4c]"}`}
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
          {activeSection === "account" ? <>
          <div className="space-y-4">
          <label className="block">
            <span className="flex items-center justify-between gap-3 text-sm font-bold text-[#36574f]">
              账号 ID
              <small className="text-[11px] font-semibold text-[#88958f]">不可修改</small>
            </span>
            <input
              value={user.id}
              readOnly
              aria-readonly="true"
              className="mt-2 min-h-11 w-full cursor-not-allowed rounded-xl border border-[#d7e1dd] bg-[#f3f6f5] px-3 font-mono text-sm text-[#5e716a] outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-[#36574f]">展示名称</span>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#cbd8d4] px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-[#36574f]">联系邮箱</span>
            <input
              type="email"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#cbd8d4] px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
          <Button
            onClick={() => {
              audit("client.account.settings_saved", {
                displayName,
              });
              notify("账号设置已保存到本地演示状态。", "success");
            }}
          >
            保存设置
          </Button>
          </div>
          <div className="mt-5 rounded-2xl border border-[#d8e3df] bg-[#f5f8f7] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#71817d]">
              Creator level
            </p>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#71817d]">账号等级</dt>
                <dd className="font-bold text-[#31544b]">{user.stars || 1} 星创作者</dd>
              </div>
            </dl>
          </div>
          </>
          : activeSection === "onboarding" ? (
            <OnboardingApplicationPanel
              shared={shared}
              status={onboardingStatus}
              attempts={onboardingAttempts}
              onOpenApplication={onOpenOnboarding}
            />
          ) : <AccountProfilePanel shared={shared} />}
        </div>
      </div>
    </Surface>
  );
}

function OnboardingApplicationPanel({
  shared,
  status,
  attempts,
  onOpenApplication,
}: {
  shared: SharedPageProps;
  status: OnboardingApplicationStatus;
  attempts: number;
  onOpenApplication: () => void;
}) {
  const { audit, notify } = shared;
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<OnboardingHistoryRecord | null>(null);
  const remainingAttempts = Math.max(0, MAX_ONBOARDING_ATTEMPTS - attempts);
  const exhausted = attempts >= MAX_ONBOARDING_ATTEMPTS && status !== "approved" && status !== "pending";
  const statusMeta = {
    not_submitted: {
      label: "未提交",
      title: "提交入驻申请，开启接单权限",
      description: "完善历史作品与创作说明，审核通过后即可报名和领取平台任务。",
      tone: "neutral",
      icon: FileText,
    },
    pending: {
      label: "审核中",
      title: "申请材料已提交",
      description: "审核通常需要 1–3 个工作日，结果会通过消息通知同步给你。",
      tone: "pending",
      icon: Clock3,
    },
    supplement: {
      label: "待补充",
      title: "审核方需要更多材料",
      description: "请按审核意见补充作品文件与职责说明，再重新提交审核。",
      tone: "warning",
      icon: MessageSquareWarning,
    },
    approved: {
      label: "已通过",
      title: "入驻审核已通过",
      description: "你的创作者身份已生效，可以正常报名和领取符合条件的任务。",
      tone: "success",
      icon: BadgeCheck,
    },
    rejected: {
      label: "未通过",
      title: "本次入驻申请未通过",
      description: exhausted ? "提交次数已用完，如有疑问请联系平台支持。" : "可修改作品材料后重新提交，每个账号最多提交 3 次。",
      tone: "danger",
      icon: AlertTriangle,
    },
  }[status];
  const StatusIcon = statusMeta.icon;
  const actionLabel = status === "supplement" ? "补充并重新提交" : status === "rejected" ? "修改材料并重新提交" : "提交入驻申请";
  const canSubmit = status === "not_submitted" || status === "supplement" || status === "rejected";
  const historyRecords = useMemo<OnboardingHistoryRecord[]>(() => {
    const latestStatus = {
      not_submitted: "未提交",
      pending: "审核中",
      supplement: "待补充",
      approved: "已通过",
      rejected: "未通过",
    }[status];
    const submittedAt = ["", "2026-08-02 10:24", "2026-08-04 14:18", "2026-08-05 09:36"];
    const materialSets = [
      [
        { name: "《逆光而行》分镜样片.pdf", size: "8.6 MB", category: "代表作品" },
        { name: "个人创作履历.pdf", size: "1.2 MB", category: "个人资料" },
        { name: "项目职责说明.docx", size: "368 KB", category: "职责说明" },
      ],
      [
        { name: "《第二间办公室》成片节选.mp4", size: "42.8 MB", category: "补充作品" },
        { name: "项目职责补充说明.pdf", size: "926 KB", category: "补充说明" },
      ],
      [
        { name: "近期代表作品合集.zip", size: "68.4 MB", category: "作品合集" },
        { name: "创作经历与职责说明.pdf", size: "1.8 MB", category: "申请说明" },
        { name: "版权授权说明.pdf", size: "654 KB", category: "授权材料" },
      ],
    ];

    return Array.from({ length: attempts }, (_, index) => {
      const attempt = attempts - index;
      const isLatest = attempt === attempts;
      const recordStatus = isLatest ? latestStatus : "未通过";
      return {
        id: `onboarding-history-${attempt}`,
        attempt,
        submittedAt: submittedAt[attempt] ?? `2026-08-0${attempt + 1} 10:24`,
        status: recordStatus,
        reviewNote: isLatest
          ? status === "approved"
            ? "材料审核通过，创作者身份已正式生效。"
            : status === "pending"
              ? "材料已进入平台审核，请耐心等待审核结果。"
              : status === "supplement"
                ? "请补充完整作品文件，并说明本人在项目中的具体职责。"
                : status === "rejected"
                  ? "作品信息与申请方向匹配度不足，建议补充近期代表作。"
                  : "等待提交申请材料。"
          : "作品说明不够完整，需要补充本人职责与项目完成时间。",
        materials: materialSets[Math.min(attempt - 1, materialSets.length - 1)],
      };
    });
  }, [attempts, status]);

  const downloadHistoryRecord = (record: OnboardingHistoryRecord) => {
    const content = [
      `入驻申请第 ${record.attempt} 次提交记录`,
      `提交时间：${record.submittedAt}`,
      `审核状态：${record.status}`,
      `审核意见：${record.reviewNote}`,
      "",
      "提交材料：",
      ...record.materials.map((material, index) => `${index + 1}. ${material.name}｜${material.category}｜${material.size}`),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `入驻申请-第${record.attempt}次提交记录.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    audit("client.onboarding.history_downloaded", { attempt: record.attempt });
    notify(`第 ${record.attempt} 次提交记录已下载`, "success");
  };

  const historyTone = (recordStatus: string) => {
    if (recordStatus === "已通过") return "success";
    if (recordStatus === "审核中") return "pending";
    if (recordStatus === "待补充") return "warning";
    return "danger";
  };

  return (
    <>
    <section className="onboarding-application" aria-labelledby="onboarding-application-title">
      <div className="onboarding-application__heading">
        <div>
          <p>Creator onboarding</p>
          <h3 id="onboarding-application-title">入驻申请</h3>
        </div>
        <span className={`onboarding-status onboarding-status--${statusMeta.tone}`}>
          <StatusIcon className="h-4 w-4" aria-hidden />
          {statusMeta.label}
        </span>
      </div>

      <div className={`onboarding-hero onboarding-hero--${statusMeta.tone}`}>
        <div className="onboarding-hero__icon"><StatusIcon className="h-6 w-6" aria-hidden /></div>
        <div className="min-w-0 flex-1">
          <h4>{statusMeta.title}</h4>
          <p>{statusMeta.description}</p>
        </div>
        {canSubmit ? (
          <Button
            disabled={exhausted}
            onClick={() => {
              if (exhausted) {
                notify("入驻申请最多可提交 3 次，当前已达到上限", "warning");
                return;
              }
              onOpenApplication();
            }}
          >
            {status === "not_submitted" ? <UploadCloud className="h-4 w-4" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}
            {exhausted ? "提交次数已用完" : actionLabel}
          </Button>
        ) : null}
      </div>

      {(status === "supplement" || status === "rejected") ? (
        <div className={`onboarding-review-note onboarding-review-note--${status === "rejected" ? "danger" : "warning"}`}>
          <div>
            <strong>{status === "supplement" ? "需要补充的材料" : "未通过原因"}</strong>
            <p>{status === "supplement" ? "请补充完整作品文件，并说明你在项目中的具体职责与完成时间。" : "当前作品信息与申请方向的匹配度不足，建议补充近期代表作和更完整的创作说明。"}</p>
          </div>
          <span>审核意见</span>
        </div>
      ) : null}

      <div className="onboarding-application__grid">
        <div className="onboarding-info-card">
          <div className="onboarding-info-card__title">
            <div><strong>提交次数</strong><p>每个账号最多提交 3 次</p></div>
            <span>{attempts} / {MAX_ONBOARDING_ATTEMPTS}</span>
          </div>
          <div className="onboarding-attempts" aria-label={`已提交 ${attempts} 次，剩余 ${remainingAttempts} 次`}>
            {Array.from({ length: MAX_ONBOARDING_ATTEMPTS }, (_, index) => (
              <span key={index} className={index < attempts ? "is-used" : ""} />
            ))}
          </div>
          <p className="onboarding-info-card__foot">{status === "approved" ? "审核已完成" : `剩余 ${remainingAttempts} 次提交机会`}</p>
        </div>

        <div className="onboarding-info-card">
          <div className="onboarding-info-card__title">
            <div><strong>申请材料</strong><p>提交前请确认材料真实完整</p></div>
            <FileCheck2 className="h-5 w-5" aria-hidden />
          </div>
          <ul className="onboarding-material-list">
            <li><CheckCircle2 className="h-4 w-4" aria-hidden />至少 1 个历史代表作品</li>
            <li><CheckCircle2 className="h-4 w-4" aria-hidden />作品说明与本人职责</li>
            <li><CheckCircle2 className="h-4 w-4" aria-hidden />可验证的作品文件</li>
          </ul>
        </div>
      </div>

      <div className="onboarding-progress-card">
        <strong>申请进度</strong>
        <div className="onboarding-progress">
          {[
            ["提交申请", status !== "not_submitted"],
            [status === "supplement" ? "补充材料" : "平台审核", status === "pending" || status === "supplement" || status === "approved" || status === "rejected"],
            [status === "rejected" ? "未通过" : "完成入驻", status === "approved" || status === "rejected"],
          ].map(([label, active], index) => (
            <div key={label as string} className={active ? "is-active" : ""}>
              <span>{active ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : index + 1}</span>
              <small>{label}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="onboarding-history-card">
        <div className="onboarding-history-card__heading">
          <div className="onboarding-history-card__title">
            <span><History className="h-5 w-5" aria-hidden /></span>
            <div><strong>历史提交材料</strong><p>保留每次入驻申请的材料版本与审核结果</p></div>
          </div>
          <span>{historyRecords.length} 条记录</span>
        </div>
        {historyRecords.length ? (
          <div className="onboarding-history-list">
            {historyRecords.map((record) => (
              <article key={record.id} className="onboarding-history-record">
                <div className="onboarding-history-record__attempt">{record.attempt}</div>
                <div className="min-w-0 flex-1">
                  <div className="onboarding-history-record__title">
                    <strong>第 {record.attempt} 次提交</strong>
                    <span className={`onboarding-history-status onboarding-history-status--${historyTone(record.status)}`}>{record.status}</span>
                  </div>
                  <p>{record.submittedAt} · {record.materials.length} 份材料</p>
                  <small>{record.materials.map((material) => material.name).join("、")}</small>
                </div>
                <div className="onboarding-history-record__actions">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHistoryRecord(record);
                      audit("client.onboarding.history_viewed", { attempt: record.attempt });
                    }}
                  ><Eye className="h-4 w-4" aria-hidden />查看</button>
                  <button type="button" onClick={() => downloadHistoryRecord(record)}><Download className="h-4 w-4" aria-hidden />下载</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="onboarding-history-empty">
            <FileText className="h-5 w-5" aria-hidden />
            <div><strong>暂无提交记录</strong><p>完成首次入驻申请后，提交材料会保存在这里。</p></div>
          </div>
        )}
      </div>
    </section>
    <Dialog
      open={Boolean(selectedHistoryRecord)}
      title={selectedHistoryRecord ? `第 ${selectedHistoryRecord.attempt} 次提交材料` : "提交材料详情"}
      description="查看本次申请的材料版本、提交时间与审核结果。"
      width="max-w-2xl"
      onClose={() => setSelectedHistoryRecord(null)}
      footer={selectedHistoryRecord ? <>
        <Button variant="secondary" onClick={() => downloadHistoryRecord(selectedHistoryRecord)}><Download className="h-4 w-4" aria-hidden />下载记录</Button>
        <Button onClick={() => setSelectedHistoryRecord(null)}>关闭</Button>
      </> : undefined}
    >
      {selectedHistoryRecord ? (
        <div className="onboarding-history-detail">
          <div className="onboarding-history-detail__summary">
            <div><span>提交时间</span><strong>{selectedHistoryRecord.submittedAt}</strong></div>
            <div><span>审核状态</span><strong>{selectedHistoryRecord.status}</strong></div>
            <div><span>材料数量</span><strong>{selectedHistoryRecord.materials.length} 份</strong></div>
          </div>
          <div className="onboarding-history-detail__note">
            <MessageSquareWarning className="h-5 w-5" aria-hidden />
            <div><strong>审核说明</strong><p>{selectedHistoryRecord.reviewNote}</p></div>
          </div>
          <div className="onboarding-history-detail__materials">
            <strong>提交材料</strong>
            {selectedHistoryRecord.materials.map((material) => (
              <div key={material.name}>
                <span><FileText className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1"><strong>{material.name}</strong><p>{material.category} · {material.size}</p></div>
                <button type="button" onClick={() => downloadHistoryRecord(selectedHistoryRecord)} aria-label={`下载 ${material.name}`}><Download className="h-4 w-4" aria-hidden />下载</button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Dialog>
    </>
  );
}

function AccountProfilePanel({ shared }: { shared: SharedPageProps }) {
  const { user, audit, notify } = shared;
  const [avatarUrl, setAvatarUrl] = useState("");
  const [email, setEmail] = useState("creator@yuantu.example");
  const [emailDraft, setEmailDraft] = useState("");
  const [emailEditing, setEmailEditing] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const saveEmail = () => {
    if (!emailDraft.includes("@")) {
      notify("请输入有效的邮箱地址", "warning");
      return;
    }
    if (emailDraft === email) {
      notify("新邮箱不能与当前邮箱相同", "warning");
      return;
    }
    setEmail(emailDraft);
    setEmailDraft("");
    setEmailEditing(false);
    audit("client.account.email_rebound", { email: emailDraft });
    notify("换绑邮箱申请已提交", "success");
  };

  const savePassword = () => {
    if (password.length < 8 || password !== passwordConfirm) {
      notify("密码至少 8 位且两次输入必须一致", "warning");
      return;
    }
    setPassword("");
    setPasswordConfirm("");
    audit("client.account.password_changed", {});
    notify("密码设置成功", "success");
  };

  return (
    <div id="account-profile-security" className="account-identity-panel scroll-mt-24">
      <div className="account-settings-section-heading">
        <div><p>Profile & security</p><h3>账号资料与安全</h3></div>
        <span>仅用于演示交互</span>
      </div>
      <div className="account-settings-card account-avatar-card">
        <div className="account-avatar-preview">{avatarUrl ? <img src={avatarUrl} alt="头像预览" /> : user.name.slice(0, 1)}</div>
        <div className="min-w-0 flex-1"><strong>头像</strong><p>支持 JPG、PNG，建议使用 1:1 图片</p></div>
        <label className="account-settings-action"><UploadCloud className="h-4 w-4" aria-hidden /> 更换头像<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) setAvatarUrl(URL.createObjectURL(file)); }} /></label>
      </div>
      <div className="account-settings-card account-settings-form-card">
        <div className="account-settings-card-heading"><div><strong>换绑邮箱</strong><p>输入新的邮箱地址后完成换绑</p></div><Mail className="h-5 w-5" aria-hidden /></div>
        {!emailEditing ? <div className="account-settings-value-row"><span>{email}</span><button type="button" className="account-settings-link" onClick={() => { setEmailDraft(""); setEmailEditing(true); }}>换绑邮箱</button></div> : <div className="account-settings-inline-form account-settings-email-form"><input value={emailDraft} onChange={(event) => setEmailDraft(event.target.value)} placeholder="输入新的邮箱地址" type="email" /><button type="button" className="account-settings-action" onClick={saveEmail}>确认换绑</button></div>}
      </div>
      <div className="account-settings-card account-settings-form-card">
        <div className="account-settings-card-heading"><div><strong>设置密码</strong><p>建议使用字母、数字和符号组合</p></div><KeyRound className="h-5 w-5" aria-hidden /></div>
        <div className="account-settings-inline-form account-settings-password-form"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="设置新密码（至少 8 位）" /><input type="password" value={passwordConfirm} onChange={(event) => setPasswordConfirm(event.target.value)} placeholder="再次输入新密码" /><button type="button" className="account-settings-action" onClick={savePassword}>保存密码</button></div>
      </div>
      <div className="account-settings-danger-card"><div><strong>注销账号</strong><p>注销后将无法恢复账号及相关数据，请谨慎操作。</p></div>{deleteConfirm ? <div className="account-settings-danger-actions"><button type="button" onClick={() => setDeleteConfirm(false)}>取消</button><button type="button" className="is-danger" onClick={() => notify("注销申请已提交，Mock 环境不会真实注销", "warning")}>确认注销</button></div> : <button type="button" className="account-settings-danger-link" onClick={() => setDeleteConfirm(true)}>注销账号</button>}</div>
    </div>
  );
}

function PersonalCenter({
  shared,
  withdrawalItems,
  tab,
  onboardingStatus,
  onboardingAttempts,
  onOpenOnboarding,
}: {
  shared: SharedPageProps;
  withdrawalItems: WithdrawalView[];
  tab: PersonalCenterTab;
  onboardingStatus: OnboardingApplicationStatus;
  onboardingAttempts: number;
  onOpenOnboarding: () => void;
}) {
  if (tab === "account") {
    return (
      <div className="account-settings-page">
        <PageHeader eyebrow="Account settings" title="账号设置" description="管理账号资料与安全设置。" />
        <AccountSettingsPanel
          shared={shared}
          onboardingStatus={onboardingStatus}
          onboardingAttempts={onboardingAttempts}
          onOpenOnboarding={onOpenOnboarding}
        />
      </div>
    );
  }
  if (tab === "wallet") {
    return <WalletPage {...shared} withdrawalItems={withdrawalItems} embedded />;
  }
  return <SecurityPage {...shared} embedded />;


}

function Toast({
  message,
  tone,
  onClose,
}: {
  message: string;
  tone: "success" | "warning" | "danger";
  onClose: () => void;
}) {
  const style = {
    success: "border-[#a9cfbf] bg-[#eff9f4] text-[#225b48]",
    warning: "border-[#dec98e] bg-[#fff9e9] text-[#705818]",
    danger: "border-[#e2b8b2] bg-[#fff1ef] text-[#8f4036]",
  }[tone];
  const Icon = tone === "success" ? CheckCircle2 : tone === "warning" ? AlertTriangle : ShieldAlert;
  return (
    <div
      role="status"
      className={`fixed bottom-5 left-3 right-3 z-[60] mx-auto flex max-w-md items-start gap-3 rounded-xl border p-4 shadow-[0_16px_38px_rgba(20,53,45,.18)] sm:left-auto sm:right-6 ${style}`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p className="flex-1 text-sm font-semibold leading-5">{message}</p>
      <button type="button" aria-label="关闭提示" onClick={onClose} className="rounded-md p-1 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

export function ClientPortal({
  role,
  mockFlags = {},
  onAudit,
  taskMessages = [],
  onSendTaskMessage,
  topbarAction,
  demoScene,
  externalTasks = [],
}: ClientPortalProps) {
  const creatorItems = useMemo(() => normalizeCreators(creators), []);
  const [taskItems, setTaskItems] = useState(() => {
    const normalized = normalizeTasks([...tasks, ...asArray(externalTasks)]);
    return Array.from(
      new Map(normalized.map((task) => [task.id, task] as const)).values(),
    );
  });
  const [invitationItems, setInvitationItems] = useState(() =>
    normalizeInvitations(invitations),
  );
  const [applicationItems, setApplicationItems] = useState(() =>
    normalizeApplications(applications),
  );
  const submissionItems = useMemo(() => normalizeSubmissions(submissions), []);
  const withdrawalItems = useMemo(() => normalizeWithdrawals(withdrawals, wallets), []);
  const [view, setView] = useState<ClientView>(demoScene?.view ?? "workbench");
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(
    demoScene?.focusTaskId ?? null,
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(
    demoScene?.overlay === "account-menu",
  );
  const [growthDetailsOpen, setGrowthDetailsOpen] = useState(
    demoScene?.overlay === "growth",
  );
  const [personalCenterTab, setPersonalCenterTab] =
    useState<PersonalCenterTab>(demoScene?.accountTab ?? "account");
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [appealedTaskIds, setAppealedTaskIds] = useState<Set<string>>(
    () => new Set(tasks.filter((task) => task.status === "appealing").map((task) => task.id)),
  );
  const [timeZone, setTimeZone] = useState("Asia/Shanghai");
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "warning" | "danger";
  } | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(demoScene?.overlay !== "login");
  const [loginOpen, setLoginOpen] = useState(demoScene?.overlay === "login");
  const [onboardingOpen, setOnboardingOpen] = useState(
    demoScene?.overlay === "onboarding",
  );
  const [onboardingStatus, setOnboardingStatus] = useState<OnboardingApplicationStatus>(
    () => getOnboardingStatus(mockFlags.onboardingReview),
  );
  const [onboardingAttempts, setOnboardingAttempts] = useState(
    () => mockFlags.onboardingReview ? 1 : 0,
  );
  const onboardingPending = onboardingStatus === "pending";
  const onboardingApproved = onboardingStatus === "approved";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOnboardingStatus(getOnboardingStatus(mockFlags.onboardingReview));
      setOnboardingAttempts((current) =>
        mockFlags.onboardingReview ? Math.max(1, current) : current,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [mockFlags.onboardingReview]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimeZone(
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai",
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const closeOnPointerDown = (event: PointerEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  const fullAccessDemoUser =
    creatorItems.find((creator) => creator.id === "creator-demo-all") ?? {
      id: "creator-demo-all",
      name: "全权限演示账号",
      stars: 5,
      completed: 88,
      onTimeRate: 100,
      firstPassRate: 96,
      revisionRate: 4,
      abandonmentRate: 0,
      qualityScore: 100,
    };
  const currentUser =
    role === "super_admin"
      ? fullAccessDemoUser
      : creatorItems.find((creator) => creator.id === mockFlags.currentCreatorId) ??
        creatorItems.find((creator) => creator.stars >= 3) ??
        creatorItems[0] ?? {
      id: "CREATOR-DEMO",
      name: "林知遥",
      stars: 3,
      completed: 18,
      onTimeRate: 94,
      firstPassRate: 82,
      revisionRate: 18,
      abandonmentRate: 3,
      qualityScore: 88,
    };
  const accountStars = currentUser.stars || 1;
  const accountExperience = Math.min(1000, currentUser.completed * 10);

  const currentBalanceRecord = balances.find(
    (item) => item.creatorId === currentUser.id,
  );
  const availableBalance = currentBalanceRecord?.available ?? 0;
  const withdrawnTotal = currentBalanceRecord?.totalPaid ?? 0;
  const currentTaskCount = taskItems.filter(
    (task) =>
      (role === "super_admin" || task.assignedTo === currentUser.id) &&
      ACTIVE_TASK_STATUSES.includes(task.status),
  ).length;

  const audit = useCallback(
    (event: string, detail?: Record<string, unknown>) => {
      const auditDetail = {
        actorId: currentUser.id,
        actorRole: role,
        source: "client-demo",
        ...detail,
      };
      const rejected = /(denied|blocked|failed|rejected|invalid|expired)/i.test(event);
      onAudit?.(
        event,
        Object.entries(auditDetail)
          .map(([key, value]) => `${key}=${String(value)}`)
          .join(" · "),
        rejected ? "warn" : "success",
      );
    },
    [currentUser.id, onAudit, role],
  );
  const notify = useCallback(
    (message: string, tone: "success" | "warning" | "danger" = "success") => {
      setToast({ message, tone });
    },
    [],
  );

  const shared: SharedPageProps = {
    role,
    user: currentUser,
    taskItems,
    flags: mockFlags,
    timeZone,
    audit,
    notify,
  };

  const openBusinessNotification = useCallback(
    (notification: BusinessNotification<ClientNotificationTarget>) => {
      const target = notification.target;
      setMobileNavOpen(false);
      setAccountMenuOpen(false);
      if (target.view === "account") {
        setPersonalCenterTab(target.tab);
        setView("account");
        return;
      }
      if (target.view === "workbench") {
        setFocusedTaskId(target.taskId);
      } else if ("taskId" in target && target.taskId) {
        setFocusedTaskId(target.taskId);
      }
      setView(target.view);
    },
    [],
  );

  let content: ReactNode;
  switch (view) {
    case "invitations":
      content = (
        <InvitationCenter
          {...shared}
          invitationItems={invitationItems}
          isLoggedIn={isLoggedIn}
          onboardingApproved={onboardingApproved}
          onboardingPending={onboardingPending}
          onInvitationAccepted={(invitationId, taskId, creatorId) => {
            setInvitationItems((current) =>
              current.map((invitation) =>
                invitation.taskId !== taskId
                  ? invitation
                  : {
                      ...invitation,
                      status:
                        invitation.id === invitationId
                          ? "已接受，领取成功"
                          : "他人领取，邀请失效",
                    },
              ),
            );
            setTaskItems((current) =>
              current.map((task) =>
                task.id === taskId
                  ? { ...task, status: "制作", assignedTo: creatorId }
                  : task,
              ),
            );
          }}
          onInvitationRaceLost={(taskId) => {
            setInvitationItems((current) =>
              current.map((invitation) =>
                invitation.taskId === taskId
                  ? { ...invitation, status: "他人领取，邀请失效" }
                  : invitation,
              ),
            );
            setTaskItems((current) =>
              current.map((task) =>
                task.id === taskId
                  ? { ...task, status: "制作", assignedTo: "CREATOR-OTHER" }
                  : task,
              ),
            );
          }}
        />
      );
      break;
    case "workbench":
      content = (
        <CreativeWorkspace
          shared={shared}
          submissionItems={submissionItems}
          appealedTaskIds={appealedTaskIds}
          invitationItems={invitationItems}
          applicationItems={applicationItems}
          taskMessages={taskMessages}
          onSendTaskMessage={onSendTaskMessage}
          focusTaskId={focusedTaskId}
          onOpenWorkbench={(taskId) => {
            setFocusedTaskId(taskId);
            setView("workbench");
          }}
          onAppeal={(taskId) =>
            setAppealedTaskIds((current) => {
              const next = new Set(current);
              next.add(taskId);
              return next;
            })
          }
        />
      );
      break;
    case "messages":
      content = (
        <ClientBusinessNotificationCenter
          notifications={clientNotifications}
          onOpen={openBusinessNotification}
        />
      );
      break;
    case "rating":
      content = <RatingPage {...shared} />;
      break;
    case "account":
      content = (
        <PersonalCenter
          shared={shared}
          withdrawalItems={withdrawalItems}
          tab={personalCenterTab}
          onboardingStatus={onboardingStatus}
          onboardingAttempts={onboardingAttempts}
          onOpenOnboarding={() => {
            if (onboardingAttempts >= MAX_ONBOARDING_ATTEMPTS && onboardingStatus !== "not_submitted") {
              notify("入驻申请最多可提交 3 次，当前已达到上限", "warning");
              return;
            }
            setOnboardingOpen(true);
          }}
        />
      );
      break;
    default:
      content = (
        <TaskMarket
          {...shared}
          applicationItems={applicationItems}
          invitationItems={invitationItems}
          isLoggedIn={isLoggedIn}
          onRequireLogin={() => setLoginOpen(true)}
          onboardingApproved={onboardingApproved}
          onboardingPending={onboardingPending}
          focusTaskId={focusedTaskId}
          onRequireOnboarding={() => {
            if (onboardingPending) {
              notify("历史作品正在审核中，审核通过后才能接单", "warning");
              return;
            }
            if (onboardingAttempts >= MAX_ONBOARDING_ATTEMPTS) {
              notify("入驻申请提交次数已用完，请联系平台支持", "warning");
              return;
            }
            setOnboardingOpen(true);
          }}
          onApplicationCreated={(taskId) =>
            setApplicationItems((current) => {
              if (
                current.some(
                  (application) =>
                    application.taskId === taskId &&
                    application.creatorId === currentUser.id &&
                    /申请中|已入选/.test(application.status),
                )
              ) {
                return current;
              }
              return [
                {
                  id: `application-session-${taskId}-${currentUser.id}`,
                  taskId,
                  creatorId: currentUser.id,
                  status: "申请中",
                  expiresAt: "2026-07-28T12:00:00.000Z",
                  kind: "application",
                },
                ...current,
              ];
            })
          }
        />
      );
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === view) ?? NAV_ITEMS[0];

  return (
    <div className="client-portal-c min-h-screen bg-[#f4f7f6] text-[#17352e]">
      <div className="client-layout mx-auto flex min-h-screen max-w-[1800px]">
        <aside className="client-sidebar hidden w-[258px] shrink-0 border-r border-[#dbe4e1] bg-[#fbfcfc] lg:flex lg:flex-col">
          <div className="border-b border-[#e1e8e6] px-5 py-6">
            <div className="flex items-center gap-3">
              <span className="client-brand-mark flex h-10 w-10 items-center justify-center rounded-xl bg-[#174f43] text-white">
                <Globe2 className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-bold tracking-[-0.02em] text-[#173a31]">远图创作台</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#71817d]">Creator portal</p>
              </div>
            </div>
          </div>

          <nav aria-label="客户端导航" className="flex-1 space-y-1 overflow-y-auto p-3">
            {PRIMARY_NAV_ITEMS.map(({ id, label, helper, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={view === id ? "page" : undefined}
                onClick={() => setView(id)}
                className={`client-nav-item flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                  view === id
                    ? "is-active bg-[#e8f1ee] text-[#174d40]"
                    : "text-[#5f746e] hover:bg-[#f0f4f3] hover:text-[#294d44]"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{label}</span>
                  <span className={`mt-0.5 block truncate text-[10px] ${view === id ? "text-[#5c776f]" : "text-[#8a9793]"}`}>
                    {helper}
                  </span>
                </span>
              </button>
            ))}
          </nav>

          <div className="border-t border-[#e1e8e6] p-4">
            <div className="client-user-card rounded-xl border border-[#dce5e2] bg-white p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcebe6] text-sm font-bold text-[#245a4c]">
                  {currentUser.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#294d44]">{currentUser.name}</p>
                  <p className="mt-0.5 text-[10px] text-[#788783]">{currentUser.id}</p>
                </div>
                <MoreHorizontal className="h-4 w-4 text-[#82908c]" aria-hidden />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#e5ebe9] pt-3">
                <span className="text-[10px] font-semibold text-[#768681]">演示角色</span>
                <span className="rounded-full bg-[#edf4f2] px-2 py-1 text-[10px] font-bold text-[#285c50]">{roleLabel(role)}</span>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="client-topbar sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-[#dce5e2] bg-[#f8faf9]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="打开导航"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((value) => !value)}
                className="client-mobile-menu-button rounded-lg p-2 text-[#47645d] hover:bg-[#eaf0ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
              <div className="client-mobile-current lg:hidden">
                <p className="text-sm font-bold text-[#244a40]">{activeNav.label}</p>
                <p className="text-[10px] text-[#7b8985]">{activeNav.helper}</p>
              </div>
              <nav
                className="client-desktop-nav hidden lg:flex"
                aria-label="客户端主导航"
              >
                <span className="client-desktop-nav__brand" aria-hidden>
                  <Globe2 className="h-4 w-4" />
                </span>
                {PRIMARY_NAV_ITEMS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={view === id ? "page" : undefined}
                    onClick={() => {
                      setView(id);
                      setAccountMenuOpen(false);
                    }}
                    className={view === id ? "is-active" : ""}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </div>
            <div className="flex items-center gap-2">
              {topbarAction ? (
                <div className="client-topbar__locale hidden xl:block">
                  {topbarAction}
                </div>
              ) : null}
              <button
                type="button"
                aria-label="通知"
                onClick={() => setView("messages")}
                className="client-notify-button relative rounded-lg p-2.5 text-[#536e67] transition hover:bg-[#eaf0ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
              >
                <Bell className="h-5 w-5" aria-hidden />
                {clientNotifications.some((notification) => !notification.isRead) ? (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-[#f8faf9] bg-[#b74b3e]" />
                ) : null}
              </button>
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen((open) => !open);
                  }}
                  className={`client-account-trigger ${
                    accountMenuOpen ? "is-open" : ""
                  }`}
                  aria-label="打开个人中心菜单"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                >
                  {isLoggedIn ? currentUser.name.slice(0, 1) : <LogIn className="h-4 w-4" aria-hidden />}
                </button>

                {isLoggedIn && accountMenuOpen ? (
                  <div
                    className="client-account-popover"
                    role="dialog"
                    aria-label="个人中心"
                  >
                    <div className="client-account-popover__profile">
                      <span className="client-account-popover__avatar">
                        {currentUser.name.slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1 text-left">
                        <strong className="block truncate">{currentUser.name}</strong>
                        <small className="mt-1 block truncate font-mono">{currentUser.id}</small>
                      </span>
                      <span className="client-account-level-badge">
                        LV.{accountStars}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="client-account-rating-card is-interactive"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setGrowthDetailsOpen(true);
                      }}
                    >
                      <div className="client-account-rating-card__head">
                        <strong>成长中心</strong>
                        <span>查看等级详情 <ChevronRight size={14} aria-hidden /></span>
                      </div>
                      <div className="client-account-rating-card__body">
                        <div><span>账号等级</span><div className="client-account-stars" aria-label={`${accountStars} 星`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={18} fill={index < accountStars ? "currentColor" : "none"} />)}</div></div>
                        <div className="client-account-experience"><span>经验值</span><strong>{accountExperience}</strong><em>/1000</em></div>
                      </div>
                      <div className="client-account-progress"><span style={{ width: `${accountExperience / 10}%` }} /></div>
                    </button>
                    <div className="client-account-finance-stats">
                      <div><strong>{currentTaskCount}</strong><span>当前任务</span></div>
                      <div><strong>{currentUser.completed}</strong><span>已完成</span></div>
                      <div><strong>{formatMoney(availableBalance)}</strong><span>钱包余额</span></div>
                      <div><strong>{formatMoney(withdrawnTotal)}</strong><span>已提现</span></div>
                    </div>

                    <div className="client-account-popover__content">
                      <div className="client-account-quick-menu">
                        <button type="button" className="client-account-menu-item" onClick={() => { setView("account"); setPersonalCenterTab("wallet"); setAccountMenuOpen(false); }}><span className="client-account-menu-icon is-cyan"><Wallet size={19} /></span><span>我的钱包</span><ChevronRight size={19} /></button>
                        <button type="button" className="client-account-menu-item" onClick={() => { setView("account"); setPersonalCenterTab("account"); setAccountMenuOpen(false); }}><span className="client-account-menu-icon is-blue"><KeyRound size={19} /></span><span>账号设置</span><ChevronRight size={19} /></button>
                      </div>
                    </div>

                    <div className="client-account-popover__footer">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          notify("演示环境不会退出真实账号。", "warning");
                        }}
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                        退出登录
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {mobileNavOpen ? (
              <nav
                aria-label="移动端客户端导航"
                className="client-mobile-nav absolute left-3 right-3 top-[58px] max-h-[70vh] overflow-y-auto rounded-2xl border border-[#d8e2df] bg-white p-2 shadow-[0_18px_45px_rgba(16,49,41,.18)] lg:hidden"
              >
                <div className="mb-2 flex items-center justify-between rounded-xl bg-[#f2f6f5] px-3 py-2">
                  <span className="text-xs font-bold text-[#36574f]">{currentUser.name}</span>
                  <span className="text-[10px] font-semibold text-[#71817d]">{roleLabel(role)} · Demo</span>
                </div>
                <div className="grid gap-1 sm:grid-cols-2">
                  {PRIMARY_NAV_ITEMS.map(({ id, label, helper, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-current={view === id ? "page" : undefined}
                      onClick={() => {
                        setView(id);
                        setMobileNavOpen(false);
                      }}
                      className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                        view === id ? "bg-[#e8f1ee] text-[#174d40]" : "text-[#5f746e] hover:bg-[#f0f4f3]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span>
                        <span className="block text-sm font-bold">{label}</span>
                        <span className="block text-[10px] text-[#84928e]">{helper}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </nav>
            ) : null}
          </header>

          <main className="client-main mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
            {content}
          </main>
        </div>
      </div>

      {toast ? <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} /> : null}
      <Dialog
        open={growthDetailsOpen}
        title="账号等级详情"
        description="查看当前等级及完整升降级规则。"
        width="max-w-4xl"
        onClose={() => setGrowthDetailsOpen(false)}
        footer={
          <Button onClick={() => setGrowthDetailsOpen(false)}>我知道了</Button>
        }
      >
        <div className="rounded-2xl border border-[#c8d9ee] bg-gradient-to-br from-[#eef9f8] via-[#e8f2ff] to-[#f0efff] p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#66809b]">Current level</p>
              <p className="mt-2 text-2xl font-bold text-[#244d82]">{accountStars} 星创作者</p>
            </div>
            <span className="rounded-full border border-[#b9cdeb] bg-white/75 px-3 py-1 text-xs font-bold text-[#315d93]">LV.{accountStars}</span>
          </div>
          <div className="client-account-stars mt-4" aria-label={`${accountStars} 星`}>
            {Array.from({ length: 5 }, (_, index) => <Star key={index} size={22} fill={index < accountStars ? "currentColor" : "none"} />)}
          </div>
        </div>

        <div className="rating-rule-table-wrap mt-4">
          <table className="rating-rule-table">
            <thead><tr><th>星级</th><th>完成任务</th><th>审核平均分</th><th>评分要求</th></tr></thead>
            <tbody>
              {ACCOUNT_LEVEL_RULES.map((rule) => (
                <tr key={rule[0]} className={rule[0] === `${accountStars} 星` ? "is-current" : ""}>
                  <th scope="row"><span className="rating-rule-star"><Star className="h-4 w-4 fill-current" aria-hidden />{rule[0]}</span>{rule[0] === `${accountStars} 星` ? <small>当前等级</small> : null}</th>
                  {rule.slice(1).map((value, index) => <td key={`${rule[0]}-dialog-${index}`}>{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 rounded-xl border border-[#efd9cf] bg-[#fff8f5] p-4">
          <p className="text-xs font-bold text-[#8b4a32]">降级规则</p>
          <p className="mt-1 text-[11px] leading-5 text-[#8d6a5d]">每次任务完成、驳回或项目终止后，重新判断最近 10 个任务。</p>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-[#654f47]">
            {ACCOUNT_DOWNGRADE_RULES.map(([title, description]) => <li key={title}>· {description}</li>)}
          </ul>
        </div>
      </Dialog>
      <LoginModal
        open={loginOpen}
        onClose={() => { if (isLoggedIn) setLoginOpen(false); }}
        onSuccess={() => {
          setIsLoggedIn(true);
          setLoginOpen(false);
          notify("登录成功，欢迎回来");
        }}
      />
      <OnboardingModal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        submissionKind={onboardingStatus === "supplement" ? "supplement" : onboardingStatus === "rejected" ? "resubmit" : "initial"}
        attemptNumber={Math.min(MAX_ONBOARDING_ATTEMPTS, onboardingAttempts + 1)}
        onSubmitted={() => {
          const nextAttempt = Math.min(MAX_ONBOARDING_ATTEMPTS, onboardingAttempts + 1);
          setOnboardingAttempts(nextAttempt);
          setOnboardingStatus("pending");
          setOnboardingOpen(false);
          audit("client.onboarding.submitted", { attempt: nextAttempt });
          notify("历史作品已提交，审核通过后才能进行接单", "warning");
        }}
      />
    </div>
  );
}

export default ClientPortal;
