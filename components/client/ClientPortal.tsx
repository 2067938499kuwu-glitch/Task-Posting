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
  Eye,
  FileCheck2,
  FileText,
  Globe2,
  History,
  ImagePlus,
  Info,
  KeyRound,
  Laptop,
  LockKeyhole,
  LogIn,
  Mail,
  MapPin,
  Menu,
  MessageSquareWarning,
  MoreHorizontal,
  RefreshCw,
  Search,
  Send,
  Shield,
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
  invitations,
  onboardingApplications,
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
import type {
  SendTaskMessageInput,
  TaskMessage,
  TaskMessageImage,
} from "@/lib/task-messages";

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
  kycResult?: "passed" | "pending" | "failed" | "restricted";
  regionRestricted?: boolean;
  walletRisk?: "passed" | "low" | "high";
  accountFrozen?: boolean;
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
}

type ClientView =
  | "market"
  | "invitations"
  | "workbench"
  | "messages"
  | "rating"
  | "account";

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
  accountStatus: string;
  kycStatus: string;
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
  { id: "market", label: "任务池", helper: "发现公开任务", icon: Compass },
  { id: "invitations", label: "邀请列表", helper: "仅查看定向邀请", icon: Mail },
  { id: "workbench", label: "任务中心", helper: "任务、提交与审核", icon: ClipboardCheck },
  { id: "messages", label: "消息通知", helper: "按项目沟通", icon: Bell },
  { id: "rating", label: "星级履约", helper: "评分与记录", icon: Star },
  { id: "account", label: "个人中心", helper: "账户、安全与提现", icon: UserRound },
];

const PRIMARY_NAV_ITEMS = NAV_ITEMS.filter(
  (item) =>
    item.id !== "rating" &&
    item.id !== "account" &&
    item.id !== "messages",
);

const ACTIVE_TASK_STATUSES = ["已分配", "创作中", "已提交", "审核中", "返修中", "申诉中"];
const ACCEPTED_KYC = ["已通过", "通过", "verified", "passed", "认证完成"];
const DEMO_NOW_MS = Date.parse("2026-07-28T00:00:00.000Z");

const TASK_STATUS_LABELS: Record<string, string> = {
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

const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  unverified: "未验证",
  normal: "正常",
  orders_restricted: "限制接单",
  withdrawals_restricted: "限制提现",
  manual_review: "人工复核",
  frozen: "冻结",
  closed: "注销",
};

const KYC_STATUS_LABELS: Record<string, string> = {
  not_started: "未开始",
  pending: "待验证",
  passed: "已通过",
  failed: "未通过",
  manual_review: "人工复核",
};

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
  risk_frozen: "风险冻结",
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
    const accountStatus = readString(item, ["accountStatus", "status"], "normal");
    const kycStatus = readString(item, ["kycStatus", "identityStatus"], "passed");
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
      accountStatus: ACCOUNT_STATUS_LABELS[accountStatus] ?? accountStatus,
      kycStatus: KYC_STATUS_LABELS[kycStatus] ?? kycStatus,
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
      status: TASK_STATUS_LABELS[rawStatus] ?? rawStatus,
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
      network: readString(wallet, ["network"], readString(item, ["network", "chain"], "Polygon")),
      walletAddress: readString(
        wallet,
        ["maskedAddress", "address"],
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
  return `${new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value)} USDC`;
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
  if (task.status !== "申请中") {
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
  const kycFailed =
    flags.kycResult === "pending" ||
    flags.kycResult === "failed" ||
    flags.kycResult === "restricted" ||
    (!ACCEPTED_KYC.some((value) => user.kycStatus.toLowerCase().includes(value.toLowerCase())) &&
      flags.kycResult !== "passed");
  if (kycFailed) reasons.push("身份验证尚未完成");
  if (flags.regionRestricted) reasons.push("当前居住地区暂不支持报名此任务");
  if (flags.accountFrozen || /冻结/.test(user.accountStatus)) reasons.push("账号已冻结");
  if (/限制接单/.test(user.accountStatus)) reasons.push("账号当前限制接单");
  return reasons;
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
  if (/完成|通过|到账|成功|正常|已入选|已接受/.test(status)) {
    style = "border-[#acd6c7] bg-[#e9f7f1] text-[#176147]";
  } else if (/返修|待|申请|邀请|审核中|处理中|创作中|提交/.test(status)) {
    style = "border-[#d9c895] bg-[#fbf7e9] text-[#725b17]";
  } else if (/拒绝|失败|冻结|高风险|限制|未入选|失效|取消/.test(status)) {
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
}: {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  danger?: boolean;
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
        className="client-dialog max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#d5e0dc] bg-white p-5 shadow-[0_20px_60px_rgba(15,42,35,.24)] sm:p-6"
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
}: {
  task: TaskView;
  timeZone: string;
  backLabel: string;
  onBack: () => void;
  action?: ReactNode;
  alert?: ReactNode;
}) {
  const remainingDays = Math.max(
    0,
    Math.ceil((Date.parse(task.deadline) - DEMO_NOW_MS) / 86_400_000),
  );
  const remainingText =
    task.status === "申请中" ? `报名剩余 ${remainingDays} 天` : "任务状态已更新";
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
              <li>试稿通过后进入线上合同签约；合同生效且运营上传完整剧本后开放在线只读权限。</li>
            </ol>
          </section>
          <section className="pt-6">
            <h3 className="text-base font-bold text-[#173b32]">参考</h3>
            <div className="mt-3 inline-flex items-center gap-3 rounded-xl border border-[#d8e3df] bg-[#f5f8f7] p-3 pr-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#2b7667] text-white">
                <FileText className="h-5 w-5" aria-hidden />
              </span>
              <span className="grid gap-0.5">
                <strong className="text-sm font-bold text-[#2b4b43]">
                  {task.id}_任务需求说明.docx
                </strong>
                <small className="text-xs text-[#7b8a85]">32.02 KB · 公开摘要版</small>
              </span>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#7b8a85]">
              此页仅展示报名所需的公开摘要；完整剧本仅向最终领取人开放。
            </p>
          </section>
        </div>
      </Surface>
    </div>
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
  onApplicationCreated,
}: SharedPageProps & {
  applicationItems: InvitationView[];
  onApplicationCreated: (taskId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("全部");
  const [status, setStatus] = useState("全部状态");
  const [reward, setReward] = useState("全部报酬");
  const [starThreshold, setStarThreshold] = useState("全部星级");
  const [deliveryWindow, setDeliveryWindow] = useState("全部期限");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [rightsChecked, setRightsChecked] = useState(false);
  const [ndaChecked, setNdaChecked] = useState(false);
  const [showUtcDetails, setShowUtcDetails] = useState(false);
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

  const selectedTask = taskItems.find((task) => task.id === selectedTaskId) ?? null;
  const publicTasks = useMemo(
    () => taskItems.filter((task) => task.status === "申请中"),
    [taskItems],
  );
  const filtered = useMemo(() => {
    return publicTasks.filter((task) => {
      const matchesQuery = `${task.title} ${task.summary}`.toLowerCase().includes(query.toLowerCase());
      const matchesType = type === "全部" || task.type.includes(type);
      const matchesStatus = status === "全部状态" || task.status === status;
      const matchesReward =
        reward === "全部报酬" ||
        (reward === "500 USDC 以下" && task.reward < 500) ||
        (reward === "500–1000 USDC" && task.reward >= 500 && task.reward <= 1000) ||
        (reward === "1000 USDC 以上" && task.reward > 1000);
      const matchesStars =
        starThreshold === "全部星级" ||
        (starThreshold === "0–1 星门槛" && task.minStars <= 1) ||
        (starThreshold === "2–3 星门槛" && task.minStars >= 2 && task.minStars <= 3) ||
        (starThreshold === "4–5 星门槛" && task.minStars >= 4);
      const remainingDays = (Date.parse(task.deliveryAt) - DEMO_NOW_MS) / 86_400_000;
      const matchesWindow =
        deliveryWindow === "全部期限" ||
        (deliveryWindow === "7 天内交付" && remainingDays >= 0 && remainingDays <= 7) ||
        (deliveryWindow === "14 天内交付" && remainingDays >= 0 && remainingDays <= 14);
      return (
        matchesQuery &&
        matchesType &&
        matchesStatus &&
        matchesReward &&
        matchesStars &&
        matchesWindow
      );
    });
  }, [deliveryWindow, publicTasks, query, reward, starThreshold, status, type]);

  if (selectedTask) {
    const reasons = eligibilityReasons(selectedTask, user, flags, role);
    const alreadyApplied =
      Boolean(applied[selectedTask.id]) || existingApplicationTaskIds.has(selectedTask.id);
    const canApply = rightsChecked && ndaChecked && reasons.length === 0 && !alreadyApplied;
    return (
      <TaskDetailPage
        task={selectedTask}
        timeZone={timeZone}
        backLabel="返回任务池"
        onBack={() => setSelectedTaskId(null)}
        alert={
          reasons.length ? (
            <div className="mt-5 rounded-2xl border border-[#e6c1b8] bg-[#fff5f2] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#8e4336]">
                <ShieldAlert className="h-4 w-4" aria-hidden />
                当前不可报名
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-[#8d5a50]">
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
              disabled={!canApply}
              onClick={() => {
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
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  已报名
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

  const taskStatuses = Array.from(new Set(publicTasks.map((task) => task.status)));
  return (
    <div>
      <PageHeader
        eyebrow="Discover work"
        title="任务池"
        description="浏览公开任务的名称、价格与报名截止时间，进入详情后即可报名。"
        action={
          <div className="flex items-center gap-2 rounded-xl border border-[#d8e3df] bg-white px-3 py-2 text-xs text-[#536e67]">
            <BadgeCheck className="h-4 w-4 text-[#2a6f5f]" aria-hidden />
            当前 {user.stars || "未评级"} 星
          </div>
        }
      />

      <Surface className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_repeat(5,minmax(132px,auto))]">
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
              label: "任务类型",
              value: type,
              onChange: setType,
              options: ["全部", "原创", "二创"],
            },
            {
              label: "报酬",
              value: reward,
              onChange: setReward,
              options: ["全部报酬", "500 USDC 以下", "500–1000 USDC", "1000 USDC 以上"],
            },
            {
              label: "星级门槛",
              value: starThreshold,
              onChange: setStarThreshold,
              options: ["全部星级", "0–1 星门槛", "2–3 星门槛", "4–5 星门槛"],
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
            return (
              <article
                key={task.id}
                role="button"
                tabIndex={0}
                aria-label={`查看任务详情：${task.title}`}
                onClick={() => {
                  setSelectedTaskId(task.id);
                  setRightsChecked(false);
                  setNdaChecked(false);
                  audit("client.task.viewed", { taskId: task.id });
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedTaskId(task.id);
                    setRightsChecked(false);
                    setNdaChecked(false);
                    audit("client.task.viewed", { taskId: task.id });
                  }
                }}
                className="client-task-card group flex min-h-[286px] cursor-pointer flex-col rounded-2xl border border-[#dbe5e2] bg-white p-5 shadow-[0_1px_2px_rgba(16,54,45,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#aac1bb] hover:shadow-[0_10px_28px_rgba(31,72,62,.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={task.type} />
                    <StatusBadge status={task.status} />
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
                  {reasons.length ? (
                    <p
                      className="mt-3 flex items-center justify-center gap-1 truncate text-xs text-[#9b574b]"
                      title={reasons.join("；")}
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      {reasons[0]}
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
}: SharedPageProps & {
  invitationItems: InvitationView[];
  onInvitationAccepted: (
    invitationId: string,
    taskId: string,
    creatorId: string,
  ) => void;
  onInvitationRaceLost: (taskId: string) => void;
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

  const matchesTab = (item: InvitationView) => {
    const currentStatus = localStatus[item.id] ?? item.status;
    if (tab === "待接受") return /待|邀请中|未接受/.test(currentStatus);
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
    if (!task || task.status !== "邀请中") {
      blockReasons.push("任务当前不在邀请领取阶段");
    }
    if (task && user.stars < task.minStars) {
      blockReasons.push(`需要 ${task.minStars} 星，当前为 ${user.stars || "未评级"} 星`);
    }
    const kycBlocked =
      flags.kycResult === "pending" ||
      flags.kycResult === "failed" ||
      flags.kycResult === "restricted" ||
      (!ACCEPTED_KYC.some((value) => user.kycStatus.toLowerCase().includes(value.toLowerCase())) &&
        flags.kycResult !== "passed");
    if (kycBlocked) blockReasons.push("身份验证尚未完成");
    if (flags.regionRestricted || flags.kycResult === "restricted") {
      blockReasons.push("当前居住地区暂不支持领取任务");
    }
    if (flags.accountFrozen || /冻结/.test(user.accountStatus)) blockReasons.push("账号已冻结");
    if (/限制接单/.test(user.accountStatus)) blockReasons.push("账号当前限制接单");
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
      notify("领取成功，任务已进入创作中。");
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
    const stillPending = /待|邀请中|未接受/.test(itemStatus);
    const canAccept = stillPending && blockReasons.length === 0;
    if (!task) return null;
    return (
      <TaskDetailPage
        task={task}
        timeZone={timeZone}
        backLabel="返回邀请列表"
        onBack={() => setViewing(null)}
        alert={
          blockReasons.length ? (
            <div className="mt-5 rounded-2xl border border-[#e6c1b8] bg-[#fff5f2] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#8e4336]">
                <ShieldAlert className="h-4 w-4" aria-hidden />
                当前不可接收
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-[#8d5a50]">
                {blockReasons.map((reason) => (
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
              记录已归档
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
                      {invitation.kind === "invitation" && /待|邀请中|未接受/.test(itemStatus) ? (
                        <Button className="shrink-0" onClick={() => setViewing(invitation)}>
                          查看
                        </Button>
                      ) : (
                        <span className="shrink-0 rounded-lg bg-[#f2f5f4] px-3 py-2 text-xs font-semibold text-[#768681]">
                          记录已归档
                        </span>
                      )}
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

function Workbench({
  role,
  user,
  taskItems,
  flags,
  timeZone,
  audit,
  embedded = false,
}: SharedPageProps & { embedded?: boolean }) {
  const availableTasks = useMemo(() => {
    return taskItems.filter(
      (task) =>
        ACTIVE_TASK_STATUSES.includes(task.status) &&
        (role === "super_admin" || task.assignedTo === user.id),
    );
  }, [role, taskItems, user.id]);
  const [taskId, setTaskId] = useState(availableTasks[0]?.id ?? "");
  const [showReader, setShowReader] = useState(true);
  const [showUtc, setShowUtc] = useState(false);
  const [watermarkTime, setWatermarkTime] = useState(() => new Date());
  const [trace, setTrace] = useState(() => Math.random().toString(36).slice(2, 8).toUpperCase());
  const task = availableTasks.find((item) => item.id === taskId) ?? availableTasks[0];
  const accessAuditKeys = useRef(new Set<string>());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWatermarkTime(new Date());
      setTrace(Math.random().toString(36).slice(2, 8).toUpperCase());
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!task) return;
    const blocked =
      Boolean(flags.scriptAccessExpired) ||
      flags.scriptAccess === "expired" ||
      flags.scriptAccess === "frozen" ||
      Boolean(flags.permissionDenied) ||
      Boolean(flags.accountFrozen) ||
      /冻结/.test(user.accountStatus) ||
      (role !== "creator" && role !== "super_admin") ||
      (role !== "super_admin" && task.assignedTo !== user.id) ||
      !ACTIVE_TASK_STATUSES.includes(task.status);
    if (!blocked && !showReader) return;
    const key = `${task.id}:${blocked ? "denied" : "granted"}`;
    if (accessAuditKeys.current.has(key)) return;
    accessAuditKeys.current.add(key);
    audit(blocked ? "client.script.access_denied" : "client.script.accessed", {
      taskId: task.id,
      visible: !blocked,
      reason: blocked ? "authorization_or_expiry_gate" : "authorized_reader_opened",
    });
  }, [
    audit,
    flags.accountFrozen,
    flags.permissionDenied,
    flags.scriptAccess,
    flags.scriptAccessExpired,
    role,
    showReader,
    task,
    user.accountStatus,
    user.id,
  ]);

  if (!task) {
    return (
      <div>
        {embedded ? (
          <SectionHeader title="我的任务" description="查看本人已领取任务、截止时间与交付进度。" />
        ) : (
          <PageHeader eyebrow="Workspace" title="我的任务" description="查看本人已领取任务、截止时间与交付进度。" />
        )}
        <Surface>
          <EmptyState icon={ClipboardCheck} title="暂无已领取任务" description="被选定或接受邀请后，任务会出现在这里。" />
        </Surface>
      </div>
    );
  }

  const accountBlocked =
    flags.accountFrozen ||
    flags.scriptAccess === "frozen" ||
    /冻结/.test(user.accountStatus);
  const roleBlocked = role !== "creator" && role !== "super_admin";
  const notAssigned = role !== "super_admin" && task.assignedTo !== user.id;
  const inactiveTask = !ACTIVE_TASK_STATUSES.includes(task.status);
  const accessExpired =
    Boolean(flags.scriptAccessExpired) ||
    flags.scriptAccess === "expired" ||
    Boolean(flags.permissionDenied) ||
    accountBlocked ||
    roleBlocked ||
    notAssigned ||
    inactiveTask;
  const steps = ["已分配", "创作中", "已提交", "审核中", task.status === "返修中" ? "返修中" : "已通过"];
  const currentStep = Math.max(
    0,
    steps.findIndex((step) => step === task.status),
  );
  const effectiveStep = currentStep === -1 ? 1 : currentStep;
  const watermark = `${user.id} · ${
    showUtc
      ? watermarkTime.toISOString().replace("T", " ").slice(0, 19) + " UTC"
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

  function preventReaderShortcut(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && ["c", "s", "p"].includes(event.key.toLowerCase())) {
      event.preventDefault();
    }
  }

  const taskSelector = (
    <label className="relative min-w-56">
      <span className="sr-only">选择任务</span>
      <select
        value={task.id}
        onChange={(event) => setTaskId(event.target.value)}
        className="min-h-11 w-full appearance-none rounded-lg border border-[#cbd9d5] bg-white px-3 pr-9 text-sm font-semibold text-[#34574e] outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
      >
        {availableTasks.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[#71837e]" aria-hidden />
    </label>
  );

  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="我的任务与剧本"
          description="查看创作进度、任务要求与受控剧本。页面水印会周期性刷新用户编号、时间和追踪码。"
          action={taskSelector}
        />
      ) : (
        <PageHeader
          eyebrow="Workspace"
          title="我的任务"
          description="查看创作进度、任务要求与受控剧本。页面水印会周期性刷新用户编号、时间和追踪码。"
          action={taskSelector}
        />
      )}

      <Surface className="mb-5 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} />
              <span className="text-xs text-[#70817c]">任务号 {task.id}</span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#193f35]">{task.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#697a75]">{task.summary}</p>
          </div>
          <div className="rounded-xl border border-[#d7e2df] bg-[#f8faf9] px-4 py-3 sm:text-right">
            <p className="text-xs text-[#74847f]">本轮截止</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[#244b41] sm:justify-end">
              <CalendarDays className="h-4 w-4" aria-hidden />
              {formatDate(task.deliveryAt, timeZone)}
            </p>
            <button
              type="button"
              onClick={() => setShowUtc((value) => !value)}
              className="mt-1 text-xs font-semibold text-[#267060] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
            >
              {showUtc ? "返回本地时间" : `查看 UTC：${formatDate(task.deliveryAt, timeZone, true)}`}
            </button>
          </div>
        </div>

        <ol aria-label="任务进度" className="mt-6 grid grid-cols-5 gap-1">
          {steps.map((step, index) => {
            const complete = index < effectiveStep;
            const active = index === effectiveStep;
            return (
              <li key={`${step}-${index}`} className="min-w-0">
                <div
                  className={`mb-2 h-1.5 rounded-full ${
                    complete ? "bg-[#2b7667]" : active ? "bg-[#d7aa4b]" : "bg-[#dfe7e5]"
                  }`}
                />
                <p className={`truncate text-[11px] font-semibold ${active ? "text-[#755b20]" : "text-[#687a75]"}`}>
                  {complete ? "✓ " : ""}
                  {step}
                </p>
              </li>
            );
          })}
        </ol>
      </Surface>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Surface className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e0e8e6] px-5 py-4">
            <div>
              <h2 className="flex items-center gap-2 font-bold text-[#193d34]">
                <Eye className="h-4 w-4" aria-hidden />
                在线剧本阅读器
              </h2>
              <p className="mt-1 text-xs text-[#74837f]">仅在线查看 · 动态水印 · 禁止下载、打印及常规复制</p>
            </div>
            {!accessExpired ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setShowReader((value) => !value);
                  audit("client.script.accessed", { taskId: task.id, visible: !showReader, trace });
                }}
              >
                {showReader ? <Eye className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                {showReader ? "暂时收起" : "打开剧本"}
              </Button>
            ) : null}
          </div>

          {accessExpired ? (
            <div className="flex min-h-[430px] flex-col items-center justify-center px-6 text-center">
              <span className="rounded-2xl bg-[#fff1ee] p-4 text-[#a0483a]">
                <LockKeyhole className="h-7 w-7" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-bold text-[#56362f]">剧本访问权限已失效</h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-[#79645f]">
                {accountBlocked
                  ? "账号处于冻结状态，系统已立即关闭剧本访问。请前往安全中心查看限制原因。"
                  : roleBlocked
                    ? "当前演示角色没有创作者剧本查看权限，页面不会加载任何剧本内容。"
                    : notAssigned
                      ? "仅当前任务执行者可以在线查看剧本，页面不会加载任何内容。"
                  : "该任务已结束或授权期限已过，页面不会加载任何剧本内容。"}
              </p>
              <div className="mt-5 rounded-xl border border-[#ead5d0] bg-[#fff8f6] px-4 py-3 text-xs text-[#8b6259]">
                访问拒绝事件已进入 Mock 审计记录
              </div>
            </div>
          ) : showReader ? (
            <div
              tabIndex={0}
              role="document"
              aria-label="受保护的在线剧本"
              onCopy={(event) => event.preventDefault()}
              onCut={(event) => event.preventDefault()}
              onContextMenu={(event) => event.preventDefault()}
              onDragStart={(event) => event.preventDefault()}
              onKeyDown={preventReaderShortcut}
              className="relative min-h-[520px] overflow-hidden bg-[#fffdf8] p-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b7667] sm:p-10"
            >
              <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid select-none grid-cols-2 grid-rows-4 overflow-hidden opacity-[0.13]">
                {Array.from({ length: 8 }).map((_, index) => (
                  <span
                    key={index}
                    className="flex -rotate-[24deg] items-center justify-center whitespace-nowrap text-[10px] font-bold tracking-[0.08em] text-[#315b52]"
                  >
                    {watermark}
                  </span>
                ))}
              </div>
              <div className="relative z-0 mx-auto max-w-2xl select-none">
                <div className="mb-8 border-b border-[#e6e0d3] pb-5">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#7b7465]">Confidential script</p>
                  <h3 className="mt-2 text-xl font-bold text-[#332f28]">{task.title}</h3>
                  <p className="mt-2 text-xs text-[#827b6d]">授权用户：{user.id} · 追踪码：{trace}</p>
                </div>
                <div className="whitespace-pre-line text-[15px] leading-8 text-[#4c483f]">{task.script}</div>
              </div>
            </div>
          ) : (
            <EmptyState icon={Eye} title="阅读器已收起" description="重新打开后将刷新追踪码并记录一次 Mock 访问审计。" />
          )}

          {!accessExpired ? (
            <div className="flex flex-col gap-3 border-t border-[#e1e8e5] bg-[#f8faf9] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex max-w-xl items-start gap-2 text-xs leading-5 text-[#6b7d77]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                平台可禁用常规下载、打印和复制，但无法绝对阻止拍照、录屏或人工转录。违规传播将按协议处理。
              </p>
              <span className="rounded-lg border border-[#d6dfdc] bg-white px-3 py-2 text-xs font-semibold text-[#5e716b]">
                复制 · 打印 · 下载均不可用
              </span>
            </div>
          ) : null}
        </Surface>

        <aside className="space-y-4">
          <Surface className="p-5">
            <h2 className="font-bold text-[#1c4138]">本轮要求</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs text-[#788783]">交付格式</dt>
                <dd className="mt-1 font-semibold text-[#36574f]">单个 ZIP 压缩包</dd>
              </div>
              <div>
                <dt className="text-xs text-[#788783]">返修额度</dt>
                <dd className="mt-1 font-semibold text-[#36574f]">已使用 1 / {task.maxRevisions} 次</dd>
              </div>
              <div>
                <dt className="text-xs text-[#788783]">保密协议</dt>
                <dd className="mt-1 font-semibold text-[#36574f]">{task.ndaVersion}</dd>
              </div>
            </dl>
          </Surface>
          <div className="rounded-2xl border border-[#d7c99e] bg-[#fcf8e9] p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-[#6e591e]">
              <Clock3 className="h-4 w-4" aria-hidden />
              截止提醒
            </p>
            <p className="mt-2 text-xs leading-5 text-[#786a42]">请预留文件扫描与网络重试时间。只有提交成功的版本才会进入审核。</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SubmissionPage({
  role,
  user,
  taskItems,
  flags,
  timeZone,
  audit,
  notify,
  submissionItems,
  embedded = false,
}: SharedPageProps & { submissionItems: SubmissionView[]; embedded?: boolean }) {
  const activeTask =
    taskItems.find(
      (task) =>
        ACTIVE_TASK_STATUSES.includes(task.status) &&
        (role === "super_admin" || task.assignedTo === user.id),
    );
  const submissionBlocked =
    !activeTask || (role !== "creator" && role !== "super_admin");
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [phase, setPhase] = useState<"idle" | "validating" | "ready" | "uploading" | "failed" | "success" | "duplicate">("idle");
  const [note, setNote] = useState("");
  const [validationError, setValidationError] = useState("");
  const [newVersion, setNewVersion] = useState<SubmissionView | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scopedHistory = submissionItems
    .filter(
      (item) =>
        Boolean(activeTask) &&
        item.taskId === activeTask?.id &&
        (role === "super_admin" || !item.creatorId || item.creatorId === user.id),
    )
    .sort((a, b) => b.version - a.version);
  const history = newVersion ? [newVersion, ...scopedHistory] : scopedHistory;
  const nextVersion = Math.max(0, ...scopedHistory.map((item) => item.version)) + 1;

  function receiveFile(nextFile?: File) {
    if (!nextFile || submissionBlocked) {
      if (nextFile) {
        audit("client.submission.denied", {
          reason: activeTask ? "role_not_allowed" : "not_assigned",
        });
        notify("仅当前任务执行者可以提交作品。", "danger");
      }
      return;
    }
    setValidationError("");
    setFile({ name: nextFile.name, size: nextFile.size });
    setPhase("validating");
    window.setTimeout(() => {
      const unsupported = !/\.zip$/i.test(nextFile.name);
      const tooLarge = nextFile.size > 500 * 1024 * 1024;
      const forcedFailure = flags.uploadResult === "failed" || flagIsTrue(flags, "maliciousFile");
      if (unsupported || tooLarge || forcedFailure) {
        setValidationError(
          unsupported
            ? "格式不符合要求：作品必须打包为单个 .zip 压缩包。"
            : tooLarge
              ? "文件超过 500 MB，请压缩后重新选择。"
              : "Mock 恶意文件扫描未通过，请更换压缩包后重试。",
        );
        setPhase("failed");
      } else {
        setValidationError("");
        setPhase("ready");
      }
    }, 650);
  }

  function submitWork() {
    if (!file || !activeTask || submissionBlocked) return;
    setPhase("uploading");
    window.setTimeout(() => {
      if (flags.uploadResult === "duplicate" || flagIsTrue(flags, "duplicateSubmission")) {
        setPhase("duplicate");
        audit("client.submission.duplicate_blocked", { taskId: activeTask.id, fileName: file.name });
        notify("检测到重复提交，本次未创建新版本。", "warning");
        return;
      }
      if (flags.uploadResult === "failed") {
        setPhase("failed");
        notify("Mock 上传失败，请重试。", "danger");
        return;
      }
      const version: SubmissionView = {
        id: `local-${Date.now()}`,
        taskId: activeTask.id,
        creatorId: user.id,
        version: nextVersion,
        fileName: file.name,
        fileHash: `sha256:${Math.random().toString(16).slice(2, 14)}…mock`,
        submittedAt: new Date().toISOString(),
        status: "已提交",
        note: note || "本轮作品已按要求完成。",
      };
      setNewVersion(version);
      setPhase("success");
      audit("client.submission.created", {
        taskId: activeTask.id,
        version: nextVersion,
        fileHash: version.fileHash,
      });
      notify(`版本 V${nextVersion} 已提交，历史版本保持不变。`);
    }, 800);
  }

  const phaseContent = {
    idle: { label: "等待选择文件", tone: "text-[#667a74]", icon: UploadCloud },
    validating: { label: "正在执行格式、大小与恶意文件 Mock 扫描…", tone: "text-[#785e20]", icon: RefreshCw },
    ready: { label: "校验通过，可以提交", tone: "text-[#23634e]", icon: CheckCircle2 },
    uploading: { label: "上传中，请保持页面打开…", tone: "text-[#785e20]", icon: RefreshCw },
    failed: { label: "校验或上传失败，请检查格式后重试", tone: "text-[#9b4238]", icon: AlertTriangle },
    success: { label: `V${nextVersion} 提交成功`, tone: "text-[#23634e]", icon: CheckCircle2 },
    duplicate: { label: "重复提交已拦截，没有创建第二个版本", tone: "text-[#9b4238]", icon: ShieldAlert },
  }[phase];
  const PhaseIcon = phaseContent.icon;
  const submissionStatus = activeTask ? <StatusBadge status={activeTask.status} /> : null;

  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="作品提交"
          description="每次提交必须是一个 ZIP 压缩包。文件校验与上传均为本地 Mock，返修只创建新版本。"
          action={submissionStatus}
        />
      ) : (
        <PageHeader
          eyebrow="Deliverables"
          title="作品提交"
          description="每次提交必须是一个 ZIP 压缩包。文件校验与上传均为本地 Mock，返修只创建新版本。"
          action={submissionStatus}
        />
      )}

      {submissionBlocked ? (
        <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-[#e3c2b9] bg-[#fff4f1] p-4 text-sm text-[#83483d]">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">当前没有可提交的本人任务</p>
            <p className="mt-1">仅已领取任务的执行者可上传作品；页面不会回退到其他创作者的任务。</p>
          </div>
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Surface className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#71827d]">当前任务</p>
              <h2 className="mt-2 font-bold text-[#1a4036]">{activeTask?.title ?? "暂无可提交任务"}</h2>
            </div>
            <span className="rounded-lg bg-[#edf4f2] px-3 py-1.5 text-xs font-bold text-[#346054]">新版本 V{nextVersion}</span>
          </div>

          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event: DragEvent<HTMLDivElement>) => {
              event.preventDefault();
              receiveFile(event.dataTransfer.files[0]);
            }}
            className={`mt-6 flex min-h-56 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${
              file ? "border-[#7fa99f] bg-[#f6faf9]" : "border-[#c6d4d0] bg-[#fbfcfc] hover:border-[#7fa99f]"
            }`}
          >
            <span className="rounded-2xl bg-white p-3 text-[#2e695c] shadow-sm">
              <Upload className="h-6 w-6" aria-hidden />
            </span>
            <p className="mt-4 text-sm font-bold text-[#2b5148]">
              {file ? file.name : "拖拽单个 ZIP 压缩包到这里，或选择本地文件"}
            </p>
            <p className="mt-2 text-xs leading-5 text-[#758580]">
              仅支持 .ZIP · 单个压缩包不超过 500 MB · 不会覆盖历史版本
              {file ? ` · ${(file.size / 1024 / 1024).toFixed(1)} MB` : ""}
            </p>
            <input
              ref={inputRef}
              type="file"
              disabled={submissionBlocked}
              accept=".zip,application/zip"
              className="sr-only"
              onChange={(event: ChangeEvent<HTMLInputElement>) => receiveFile(event.target.files?.[0])}
            />
            <Button
              variant="secondary"
              className="mt-4"
              disabled={submissionBlocked}
              onClick={() => inputRef.current?.click()}
            >
              选择文件
            </Button>
          </div>

          <div className={`mt-4 flex items-center gap-2 rounded-xl bg-[#f4f7f6] px-4 py-3 text-sm font-semibold ${phaseContent.tone}`}>
            <PhaseIcon
              className={`h-4 w-4 ${phase === "validating" || phase === "uploading" ? "animate-spin" : ""}`}
              aria-hidden
            />
            {phaseContent.label}
          </div>
          {validationError ? (
            <p role="alert" className="mt-2 text-xs font-semibold leading-5 text-[#98463b]">
              {validationError}
            </p>
          ) : null}

          <label className="mt-5 block">
            <span className="text-sm font-semibold text-[#34574e]">提交说明</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={4}
              placeholder="说明本轮改动、素材来源或需要审核人关注的内容"
              className="mt-2 w-full resize-none rounded-xl border border-[#cbd8d4] bg-white p-3 text-sm leading-6 text-[#2d4e46] outline-none transition placeholder:text-[#94a09d] focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            {phase === "failed" || phase === "duplicate" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setPhase("idle");
                  setFile(null);
                  setValidationError("");
                  if (inputRef.current) inputRef.current.value = "";
                  notify("请重新选择一个 ZIP 压缩包。");
                }}
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                重试
              </Button>
            ) : null}
            <Button disabled={phase !== "ready" || submissionBlocked} onClick={submitWork}>
              <Send className="h-4 w-4" aria-hidden />
              提交 V{nextVersion}
            </Button>
          </div>
        </Surface>

        <Surface className="overflow-hidden">
          <div className="border-b border-[#e0e8e6] px-5 py-4">
            <h2 className="flex items-center gap-2 font-bold text-[#1c4138]">
              <History className="h-4 w-4" aria-hidden />
              版本历史
            </h2>
            <p className="mt-1 text-xs text-[#778681]">返修上传只追加版本，历史记录不可覆盖。</p>
          </div>
          {history.length ? (
            <ol className="divide-y divide-[#e5ebe9]">
              {history.map((item, index) => (
                <li key={item.id} className="relative p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#edf4f2] text-xs font-bold text-[#2d6558]">
                        V{item.version}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#2d4e46]">{item.fileName}</p>
                        <p className="mt-1 text-xs text-[#788783]">{formatDate(item.submittedAt, timeZone)}</p>
                        <p className="mt-2 truncate font-mono text-[10px] text-[#84928e]">{item.fileHash}</p>
                      </div>
                    </div>
                    <StatusBadge status={index === 0 && newVersion ? "最新提交" : item.status} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon={FileText} title="暂无历史版本" description="首次提交成功后，版本号、哈希和时间会显示在这里。" />
          )}
        </Surface>
      </div>
    </div>
  );
}

function ReviewAppeal({
  role,
  user,
  taskItems,
  flags,
  timeZone,
  audit,
  notify,
  appealedTaskIds,
  onAppeal,
  embedded = false,
}: SharedPageProps & {
  appealedTaskIds: ReadonlySet<string>;
  onAppeal: (taskId: string) => void;
  embedded?: boolean;
}) {
  const userTasks = taskItems.filter(
    (item) => role === "super_admin" || item.assignedTo === user.id,
  );
  const task =
    userTasks.find((item) => item.status === "申诉中") ??
    userTasks.find((item) => /失败|拒绝/.test(item.status)) ??
    userTasks.find(
      (item) =>
        item.status === "返修中" && item.revisionsUsed >= item.maxRevisions,
    ) ??
    userTasks.find((item) => /返修|审核|提交/.test(item.status));
  const [appealOpen, setAppealOpen] = useState(false);
  const [appealText, setAppealText] = useState("");
  const appealed = Boolean(
    task && (task.status === "申诉中" || appealedTaskIds.has(task.id)),
  );
  const appealWindowOpen = !flagIsTrue(flags, "appealExpired");
  const roleAllowed = role === "creator" || role === "super_admin";
  const canAppeal = Boolean(
    task &&
      (role === "super_admin" || task.assignedTo === user.id) &&
      roleAllowed &&
      appealWindowOpen &&
      (/失败|拒绝/.test(task.status) ||
        (task.status === "返修中" &&
          task.revisionsUsed >= task.maxRevisions)),
  );

  if (!task) {
    return (
      <div>
        {embedded ? (
          <SectionHeader title="审核与申诉" description="查看结构化审核结论、返修期限与申诉复核记录。" />
        ) : (
          <PageHeader eyebrow="Review" title="审核与申诉" description="查看结构化审核结论、返修期限与申诉复核记录。" />
        )}
        <Surface>
          <EmptyState icon={FileCheck2} title="暂无审核记录" description="作品提交后，审核结论会在这里形成完整时间线。" />
        </Surface>
      </div>
    );
  }

  function submitAppeal(event: FormEvent) {
    event.preventDefault();
    if (appealText.trim().length < 10 || !task || !canAppeal || appealed) return;
    onAppeal(task.id);
    setAppealOpen(false);
    audit("client.appeal.submitted", { taskId: task.id, reasonLength: appealText.trim().length });
    notify("申诉已提交，结算已冻结等待复核。", "warning");
  }

  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="审核与申诉"
          description="审核原因采用结构化表达；拒绝或返修超限时可在有效期内发起一次申诉。"
          action={<StatusBadge status={appealed ? "申诉中" : task.status} />}
        />
      ) : (
        <PageHeader
          eyebrow="Review & appeal"
          title="审核与申诉"
          description="审核原因采用结构化表达；拒绝或返修超限时可在有效期内发起一次申诉。"
          action={<StatusBadge status={appealed ? "申诉中" : task.status} />}
        />
      )}

      {appealed ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#c4c4e3] bg-[#f5f4fb] p-4 text-sm text-[#525482]">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">申诉复核中 · 结算冻结</p>
            <p className="mt-1 leading-5">复核结束前，相关报酬不会进入可提现余额。每个任务仅可申诉一次。</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Surface className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#75847f]">审核结论</p>
                <h2 className="mt-2 text-lg font-bold text-[#1b4037]">{task.title}</h2>
              </div>
              <StatusBadge status={/返修/.test(task.status) ? "需要返修" : /失败|拒绝/.test(task.status) ? "未通过" : "审核处理中"} />
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#e0e7e5] p-4">
                <p className="text-xs text-[#768681]">结构化原因</p>
                <p className="mt-2 text-sm font-bold text-[#35554d]">叙事完整度不足</p>
                <p className="mt-2 text-xs leading-5 text-[#70807b]">第二段转场与任务要求不一致，品牌信息出现时机晚于规定节点。</p>
              </div>
              <div className="rounded-xl border border-[#e0e7e5] p-4">
                <p className="text-xs text-[#768681]">技术检查</p>
                <p className="mt-2 text-sm font-bold text-[#35554d]">音频响度需调整</p>
                <p className="mt-2 text-xs leading-5 text-[#70807b]">请将主音轨控制在要求范围内，并补交无字幕版本。</p>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-3 rounded-xl bg-[#faf7ec] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[#796829]">返修新期限</p>
                <p className="mt-1 text-sm font-bold text-[#5d511f]">{formatDate(task.deliveryAt, timeZone)}</p>
              </div>
              <p className="text-xs text-[#766b43]">已使用 2 / {task.maxRevisions} 次返修机会</p>
            </div>
          </Surface>

          <Surface className="p-5 sm:p-6">
            <h2 className="font-bold text-[#1c4138]">复核时间线</h2>
            <ol className="mt-5 space-y-0">
              {[
                { title: "作品 V2 提交", detail: "文件扫描通过，哈希已记录", time: "2026-07-25T09:12:00Z", done: true },
                { title: "内容审核完成", detail: "结论：返修；已给出结构化原因", time: "2026-07-26T03:40:00Z", done: true },
                ...(appealed
                  ? [{ title: "用户提交申诉", detail: "结算冻结，等待独立复核", time: new Date().toISOString(), done: false }]
                  : [{ title: "等待下一步", detail: "返修提交或在有效期内申诉", time: task.deliveryAt, done: false }]),
              ].map((item, index, list) => (
                <li key={`${item.title}-${index}`} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`mt-1 h-3 w-3 rounded-full border-2 ${
                        item.done ? "border-[#2b7667] bg-[#2b7667]" : "border-[#c3b36e] bg-white"
                      }`}
                    />
                    {index < list.length - 1 ? <span className="h-16 w-px bg-[#dbe4e1]" /> : null}
                  </div>
                  <div className="pb-6">
                    <p className="text-sm font-bold text-[#34564e]">{item.title}</p>
                    <p className="mt-1 text-xs text-[#74847f]">{item.detail}</p>
                    <p className="mt-1 text-[11px] text-[#929e9a]">{formatDate(item.time, timeZone)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Surface>
        </div>

        <aside className="space-y-4">
          <Surface className="p-5">
            <h2 className="font-bold text-[#1b4037]">申诉资格</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#71817d]">申诉次数</span>
                <span className="font-semibold text-[#36574f]">{appealed ? "1 / 1" : "0 / 1"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#71817d]">有效期</span>
                <span className="font-semibold text-[#36574f]">
                  {appealWindowOpen ? "剩余 36 小时" : "已过期"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#71817d]">结算状态</span>
                <StatusBadge status={appealed ? "风险冻结" : "未生成"} />
              </div>
            </div>
            <Button
              className="mt-5 w-full"
              variant={canAppeal && !appealed ? "primary" : "secondary"}
              disabled={!canAppeal || appealed}
              onClick={() => setAppealOpen(true)}
            >
              {appealed ? "申诉已提交" : canAppeal ? "发起申诉" : "暂无申诉资格"}
            </Button>
            <p className="mt-3 text-xs leading-5 text-[#778681]">请只提交与审核结论相关的事实和证据。重复提交会被拦截。</p>
          </Surface>
        </aside>
      </div>

      <Dialog
        open={appealOpen}
        title="发起一次性申诉"
        description="提交后相关结算立即进入冻结状态，直到独立复核完成。此操作在本任务中不可重复。"
        onClose={() => setAppealOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAppealOpen(false)}>
              取消
            </Button>
            <Button type="submit" form="appeal-form" disabled={appealText.trim().length < 10}>
              提交申诉
            </Button>
          </>
        }
      >
        <form id="appeal-form" onSubmit={submitAppeal}>
          <label className="block">
            <span className="text-sm font-semibold text-[#36574f]">申诉事实与证据</span>
            <textarea
              autoFocus
              value={appealText}
              onChange={(event) => setAppealText(event.target.value)}
              rows={5}
              placeholder="至少 10 个字，请说明争议点并引用对应任务要求"
              className="mt-2 w-full resize-none rounded-xl border border-[#cbd8d4] p-3 text-sm leading-6 outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
        </form>
      </Dialog>
    </div>
  );
}

function RatingPage({ user }: SharedPageProps) {
  const [showRules, setShowRules] = useState(false);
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
      label: "质量评分",
      value: normalizedRate(user.qualityScore),
      weight: "20%",
      icon: Star,
      description: "来自审核通过任务的综合质量表现，仅展示可理解结论，不暴露内部阈值。",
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
            {showRules ? "收起规则" : "查看计算规则"}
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
              <StatusBadge status={user.accountStatus} />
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
              <h2 className="font-bold text-[#1b4037]">Rating-2026.4 计算说明</h2>
              <p className="mt-1 text-xs text-[#71817d]">
                每次任务完成或违规结论生效后重新计算。
              </p>
            </div>
            <StatusBadge status="当前规则" />
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {[
              ["基础履约", "按时交付、一次通过与质量评分构成主要正向指标。"],
              ["稳定性修正", "返修与主动放弃会降低稳定性得分；申诉改判后会自动回滚影响。"],
              ["违规扣分", "仅展示可理解原因，不公开检测阈值与内部风控模型。"],
            ].map(([title, description], index) => (
              <div key={title} className="rating-rule-card">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p className="text-sm font-bold text-[#35574e]">{title}</p>
                <p className="mt-2 text-xs leading-5 text-[#70817c]">{description}</p>
              </div>
            ))}
          </div>
        </Surface>
      ) : null}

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
  const pending = balanceRecord?.pending ?? (isFullAccessDemo ? 820 : 0);
  const frozen = balanceRecord?.frozen ?? 0;
  const [walletOpen, setWalletOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [network, setNetwork] = useState("Polygon");
  const [address, setAddress] = useState("0x91A8eC42B10674cD3F20F2C7A9E1D4B6C8F0A221");
  const [walletBound, setWalletBound] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [amount, setAmount] = useState("320");
  const [withdrawPhase, setWithdrawPhase] = useState<"idle" | "review" | "frozen" | "processing" | "paid" | "failed" | "unknown">("idle");
  const [requestId, setRequestId] = useState("");
  const availableBalance = balanceRecord?.available ?? (isFullAccessDemo ? 4280 : 0);
  const fee = 1.2;
  const kycBlocked =
    flags.kycResult === "pending" ||
    flags.kycResult === "failed" ||
    flags.kycResult === "restricted" ||
    (flags.kycResult !== "passed" &&
      !ACCEPTED_KYC.some((value) =>
        user.kycStatus.toLowerCase().includes(value.toLowerCase()),
      ));
  const regionBlocked =
    flags.kycResult === "restricted" ||
    Boolean(flags.regionRestricted) ||
    flagIsTrue(flags, "regionRestricted");
  const accountBlocked =
    Boolean(flags.accountFrozen) ||
    /冻结|限制提现|人工复核|注销/.test(user.accountStatus);
  const roleBlocked = role !== "creator" && role !== "super_admin";
  const withdrawalBlockReasons = [
    ...(flags.permissionDenied ? ["开发者面板已模拟权限策略拒绝"] : []),
    ...(roleBlocked ? ["当前演示角色没有创作者提现权限"] : []),
    ...(kycBlocked ? ["身份验证未通过或仍在复核"] : []),
    ...(regionBlocked ? ["当前地区受限"] : []),
    ...(accountBlocked ? [`账号状态为“${user.accountStatus}”`] : []),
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
    const addressValid =
      network === "Polygon" || network === "Ethereum"
        ? /^0x[0-9a-fA-F]{40}$/.test(normalizedAddress)
        : network === "Solana"
          ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(normalizedAddress)
          : normalizedAddress.length >= 10;
    if (!addressValid) {
      setWalletError("钱包地址格式校验未通过（Mock）。");
      return;
    }
    setWalletError("");
    setWalletBound(true);
    setWalletOpen(false);
    audit("client.wallet.verified", { network, addressSuffix: address.slice(-4) });
    notify("钱包地址已通过 Mock 验证。");
  }

  function confirmWithdrawal() {
    if (withdrawPhase !== "idle" && withdrawPhase !== "failed") return;
    const nextRequestId = requestId || `WD-${Date.now().toString().slice(-8)}`;
    setRequestId(nextRequestId);
    if (withdrawalBlocked) {
      setWithdrawPhase("frozen");
      audit("client.withdrawal.blocked", {
        requestId: nextRequestId,
        reason: withdrawalBlockReasons.join(";"),
      });
      notify(`提现已阻止：${withdrawalBlockReasons[0]}。`, "danger");
      setWithdrawOpen(false);
      return;
    }
    const highRisk =
      flags.walletRisk === "high" ||
      flags.withdrawalRisk === "high" ||
      flagIsTrue(flags, "highRiskWallet", "regionRestricted");
    if (highRisk) {
      setWithdrawPhase("frozen");
      audit("client.withdrawal.blocked", { requestId: nextRequestId, reason: "mock_risk_check" });
      notify("提现被 Mock 风险检查拦截，资金未扣除。", "danger");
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
    frozen: "风险冻结",
    processing: "链上处理中",
    paid: "已到账",
    failed: "失败待处理",
    unknown: "状态未知",
  };
  const maskedAddress = address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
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
          description="审核通过的报酬在申诉期后进入可提现余额；提现需再次核对网络、地址、金额与 Mock 手续费。"
          action={walletAction}
        />
      ) : (
        <PageHeader
          eyebrow="Balance & payout"
          title="钱包、余额与提现"
          description="审核通过的报酬在申诉期后进入可提现余额；提现需再次核对网络、地址、金额与 Mock 手续费。"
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
        <Metric label="待生效" value={formatMoney(pending)} helper="申诉期结束后生效" />
        <Metric label="可提现" value={formatMoney(availableBalance)} helper="可发起 Mock 提现" />
        <Metric label="冻结中" value={formatMoney(frozen)} helper="等待合规复核" />
        <Metric label="已提现金额" value={formatMoney(paid || 2840)} helper="历史累计到账" />
      </div>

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
              {withdrawPhase === "frozen" ? (
                <p className="mt-3 text-xs leading-5 text-[#91493d]">高风险钱包或地区检查未通过，余额未扣除，等待人工复核。</p>
              ) : null}
              {withdrawPhase === "unknown" ? (
                <p className="mt-3 text-xs leading-5 text-[#755f24]">节点返回超时。系统将按请求 ID 查询，重复点击不会创建第二笔交易。</p>
              ) : null}
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-xs text-[#71817d]">
                <tr>
                  <th className="px-5 py-3 font-semibold">申请时间</th>
                  <th className="px-5 py-3 font-semibold">网络 / 地址</th>
                  <th className="px-5 py-3 font-semibold">金额</th>
                  <th className="px-5 py-3 font-semibold">状态</th>
                  <th className="px-5 py-3 font-semibold">交易哈希</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6ecea] text-[#405d56]">
                {records.map((item) => (
                  <tr key={item.id}>
                    <td className="whitespace-nowrap px-5 py-4">{formatDate(item.requestedAt, timeZone)}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold">{item.network}</p>
                      <p className="mt-1 font-mono text-[11px] text-[#82908c]">{item.walletAddress}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-bold">{formatMoney(item.amount)}</td>
                    <td className="px-5 py-4"><StatusBadge status={item.status} /></td>
                    <td className="max-w-36 truncate px-5 py-4 font-mono text-[11px]">{item.txHash || "—"}</td>
                  </tr>
                ))}
                {!records.length ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#74847f]">暂无提现记录</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Surface>

        <aside className="space-y-4">
          <Surface className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#1b4037]">收款钱包</h2>
              <StatusBadge status={walletBound ? "已验证" : "未验证"} />
            </div>
            <p className="mt-4 text-xs text-[#71817d]">网络</p>
            <p className="mt-1 font-semibold text-[#35574e]">{network} · USDC</p>
            <p className="mt-4 text-xs text-[#71817d]">地址</p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-[#35574e]">{maskedAddress}</p>
            <div className="mt-4 rounded-xl bg-[#fff5f1] p-3 text-xs leading-5 text-[#865247]">
              平台永远不会要求私钥或助记词。钱包地址变更会生成安全与审计记录。
            </div>
          </Surface>
        </aside>
      </div>

      <Dialog
        open={walletOpen}
        title="添加或验证钱包"
        description="仅填写公开钱包地址。此处只做 Mock 格式与网络校验。"
        onClose={() => setWalletOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWalletOpen(false)}>取消</Button>
            <Button type="submit" form="wallet-form">保存并验证</Button>
          </>
        }
      >
        <form id="wallet-form" onSubmit={saveWallet} className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-[#35574e]">模拟网络</span>
            <select
              value={network}
              onChange={(event) => setNetwork(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-lg border border-[#cbd8d4] bg-white px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            >
              <option>Polygon</option>
              <option>Ethereum</option>
              <option>Solana</option>
            </select>
          </label>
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
        description="提交后进入 KYC、地区、钱包风险检查和财务复核。本操作不会发起真实链上交易。"
        onClose={() => setWithdrawOpen(false)}
        danger
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawOpen(false)}>返回检查</Button>
            <Button
              onClick={confirmWithdrawal}
              disabled={!walletBound || Number(amount) <= 0 || Number(amount) + fee > availableBalance}
            >
              确认提交 Mock 提现
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-[#35574e]">提现金额（USDC）</span>
            <input
              type="number"
              min="1"
              max={availableBalance - fee}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-lg border border-[#cbd8d4] px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            />
          </label>
          <dl className="space-y-3 rounded-xl bg-[#f6f8f7] p-4 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">网络</dt><dd className="font-semibold text-[#35574e]">{network}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">地址</dt><dd className="font-mono font-semibold text-[#35574e]">{maskedAddress}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">金额</dt><dd className="font-semibold text-[#35574e]">{formatMoney(Number(amount) || 0)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#71817d]">模拟手续费</dt><dd className="font-semibold text-[#35574e]">{formatMoney(fee)}</dd></div>
          </dl>
          <p className="flex items-start gap-2 text-xs leading-5 text-[#8a554a]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            请再次确认网络和地址。Demo 使用幂等请求 ID，重复点击不会生成第二笔交易。
          </p>
        </div>
      </Dialog>
    </div>
  );
}

function SecurityPage({
  user,
  flags,
  timeZone,
  audit,
  notify,
  embedded = false,
}: SharedPageProps & { embedded?: boolean }) {
  const [appealOpen, setAppealOpen] = useState(false);
  const [appealReason, setAppealReason] = useState("");
  const restricted =
    flags.accountFrozen ||
    flags.regionRestricted ||
    flags.kycResult === "restricted" ||
    /冻结|限制/.test(user.accountStatus);

  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="安全中心"
          description="检查登录设备、访问记录、协议版本与账号限制。敏感变更会保留 Mock 审计证据。"
          action={<StatusBadge status={flags.accountFrozen ? "冻结" : user.accountStatus} />}
        />
      ) : (
        <PageHeader
          eyebrow="Account security"
          title="安全中心"
          description="检查登录设备、访问记录、协议版本与账号限制。敏感变更会保留 Mock 审计证据。"
          action={<StatusBadge status={flags.accountFrozen ? "冻结" : user.accountStatus} />}
        />
      )}

      {restricted ? (
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#e2bdb5] bg-[#fff3f0] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#9a4136]" aria-hidden />
            <div>
              <p className="font-bold text-[#763b32]">账号存在功能限制</p>
              <p className="mt-1 text-sm leading-6 text-[#845b53]">
                {flags.accountFrozen ? "账号已冻结，接单、剧本访问与提现均被停止。" : "当前地区或账号状态限制部分功能。"}
              </p>
            </div>
          </div>
          <Button variant="secondary" onClick={() => setAppealOpen(true)}>提交账号申诉</Button>
        </div>
      ) : null}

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

      <Dialog
        open={appealOpen}
        title="提交账号限制申诉"
        description="请说明限制可能存在错误的原因。提交后进入 Mock 人工复核。"
        onClose={() => setAppealOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAppealOpen(false)}>取消</Button>
            <Button
              disabled={appealReason.trim().length < 10}
              onClick={() => {
                setAppealOpen(false);
                audit("client.account.appeal_submitted", { reasonLength: appealReason.trim().length });
                notify("账号申诉已提交，等待 Mock 人工复核。");
              }}
            >
              提交申诉
            </Button>
          </>
        }
      >
        <textarea
          value={appealReason}
          onChange={(event) => setAppealReason(event.target.value)}
          rows={5}
          placeholder="至少 10 个字，请说明事实并避免填写敏感证件信息"
          className="w-full resize-none rounded-xl border border-[#cbd8d4] p-3 text-sm leading-6 outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
        />
      </Dialog>
    </div>
  );
}

interface PortfolioWorkDraft {
  id: string;
  description: string;
  file: { name: string; size: number } | null;
  error: string;
}

type OnboardingReviewStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "needs_more"
  | "rejected";

function AccountEntry({
  role,
  user,
  flags,
  audit,
  notify,
  embedded = false,
}: SharedPageProps & { embedded?: boolean }) {
  const existingOnboardingApplication = onboardingApplications.find(
    (application) => application.creatorId === user.id,
  );
  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [country, setCountry] = useState("中国");
  const [terms, setTerms] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [portfolioWorks, setPortfolioWorks] = useState<PortfolioWorkDraft[]>(
    () =>
      existingOnboardingApplication?.works.length
        ? existingOnboardingApplication.works.slice(0, 3).map((work) => ({
            id: work.id,
            description: work.description,
            file: { name: work.file.name, size: work.file.sizeBytes },
            error: "",
          }))
        : [{ id: "portfolio-1", description: "", file: null, error: "" }],
  );
  const [onboardingStatus, setOnboardingStatus] =
    useState<OnboardingReviewStatus>(() => {
      const statusValue = existingOnboardingApplication?.status;
      if (statusValue === "approved") return "approved";
      if (statusValue === "supplement_requested") return "needs_more";
      if (statusValue === "rejected") return "rejected";
      if (statusValue === "pending_review") return "submitted";
      return "draft";
    });
  const frozen = flags.accountFrozen || /冻结/.test(user.accountStatus);
  const regionBlocked =
    Boolean(flags.regionRestricted) || flags.kycResult === "restricted";
  const portfolioReady = portfolioWorks.every(
    (work) =>
      work.description.trim().length >= 10 &&
      Boolean(work.file) &&
      !work.error,
  );

  function updatePortfolioWork(
    id: string,
    changes: Partial<PortfolioWorkDraft>,
  ) {
    setPortfolioWorks((current) =>
      current.map((work) => (work.id === id ? { ...work, ...changes } : work)),
    );
    setOnboardingStatus("draft");
    setStatus("idle");
  }

  function receivePortfolioFile(id: string, nextFile?: File) {
    if (!nextFile) return;
    const unsupported = !/\.zip$/i.test(nextFile.name);
    const tooLarge = nextFile.size > 300 * 1024 * 1024;
    const forcedFailure =
      flags.uploadResult === "failed" || flagIsTrue(flags, "maliciousFile");
    const error = unsupported
      ? "仅支持单个 .zip 压缩包。"
      : tooLarge
        ? "作品压缩包不能超过 300 MB。"
        : forcedFailure
          ? "Mock 恶意文件扫描未通过，请更换文件。"
          : "";
    updatePortfolioWork(id, {
      file: { name: nextFile.name, size: nextFile.size },
      error,
    });
    audit("client.onboarding.portfolio_validated", {
      portfolioId: id,
      fileName: nextFile.name,
      result: error ? "failed" : "passed",
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!identifier.includes("@") && !/^\+?[\d\s-]{7,}$/.test(identifier)) {
      setStatus("error");
      return;
    }
    if (mode === "register" && (!terms || !portfolioReady)) return;
    setStatus("loading");
    window.setTimeout(() => {
      setStatus(frozen || regionBlocked ? "error" : "success");
      if (mode === "register" && !frozen && !regionBlocked) {
        const mockReview = String(
          flags.onboardingReview ?? (role === "super_admin" ? "approved" : "pending"),
        );
        const nextReviewStatus: OnboardingReviewStatus =
          mockReview === "approved"
            ? "approved"
            : mockReview === "needs_more" || mockReview === "supplement"
              ? "needs_more"
              : mockReview === "rejected"
                ? "rejected"
                : "submitted";
        setOnboardingStatus(nextReviewStatus);
        audit("client.onboarding.application_submitted", {
          country,
          portfolioCount: portfolioWorks.length,
          result: nextReviewStatus,
        });
        notify(
          nextReviewStatus === "approved"
            ? "入驻作品审核已通过，接单权限已开放。"
            : nextReviewStatus === "needs_more"
              ? "内容审核要求补充作品材料。"
              : nextReviewStatus === "rejected"
                ? "入驻申请未通过，请查看审核说明。"
                : "入驻申请已提交，等待内容审核。",
          nextReviewStatus === "rejected" ? "danger" : nextReviewStatus === "needs_more" ? "warning" : "success",
        );
      } else {
        audit(`client.account.${mode}_mocked`, {
          country,
          result: frozen || regionBlocked ? "blocked" : "success",
        });
        if (!frozen && !regionBlocked) notify("Mock 登录成功。");
      }
    }, 650);
  }

  return (
    <div>
      {embedded ? (
        <SectionHeader
          title="账户入口"
          description="使用邮箱或手机号进入演示账户。这里不会发送真实邮件、短信或保存真实身份信息。"
        />
      ) : (
        <PageHeader
          eyebrow="Account access"
          title="登录与注册"
          description="使用邮箱或手机号进入演示账户。这里不会发送真实邮件、短信或保存真实身份信息。"
        />
      )}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Surface className="p-5 sm:p-7">
          <div className="flex rounded-xl bg-[#f0f4f3] p-1" role="tablist" aria-label="账户入口模式">
            {(["login", "register"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={mode === item}
                onClick={() => {
                  setMode(item);
                  setStatus("idle");
                }}
                className={`min-h-10 flex-1 rounded-lg text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                  mode === item ? "bg-white text-[#174d40] shadow-sm" : "text-[#6c7e78] hover:text-[#34574e]"
                }`}
              >
                {item === "login" ? "登录" : "注册"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-semibold text-[#35574e]">邮箱或手机号</span>
              <input
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  setStatus("idle");
                }}
                placeholder="name@example.com 或 +86 138…"
                autoComplete={mode === "login" ? "username" : "email"}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#cbd8d4] px-4 text-sm outline-none transition placeholder:text-[#95a09d] focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-[#35574e]">居住国家 / 地区</span>
              <select
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#cbd8d4] bg-white px-4 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
              >
                <option>中国</option>
                <option>加拿大</option>
                <option>新加坡</option>
                <option>澳大利亚</option>
                <option>美国</option>
                <option>其他地区</option>
              </select>
            </label>
            {mode === "register" ? (
              <>
                <section
                  aria-labelledby="portfolio-onboarding-title"
                  className="rounded-2xl border border-[#d6e1dd] bg-[#f8faf9] p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2
                        id="portfolio-onboarding-title"
                        className="flex items-center gap-2 text-sm font-bold text-[#244a40]"
                      >
                        <FileCheck2 className="h-4 w-4" aria-hidden />
                        新人入驻作品审核
                      </h2>
                      <p className="mt-1 text-xs leading-5 text-[#6f807b]">
                        提交 1–3 个历史创作作品。每个作品需填写说明并上传一个 ZIP，由内容审核人员决定通过、补充材料或拒绝。
                      </p>
                    </div>
                    <StatusBadge
                      status={
                        onboardingStatus === "approved"
                          ? "已通过"
                          : onboardingStatus === "needs_more"
                            ? "补充材料"
                            : onboardingStatus === "rejected"
                              ? "未通过"
                              : onboardingStatus === "submitted"
                                ? "待内容审核"
                                : "待提交"
                      }
                    />
                  </div>

                  <div className="mt-4 space-y-3">
                    {portfolioWorks.map((work, index) => (
                      <article
                        key={work.id}
                        className="rounded-xl border border-[#dce5e2] bg-white p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs font-bold text-[#36574f]">
                            历史作品 {index + 1}
                          </p>
                          {portfolioWorks.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPortfolioWorks((current) =>
                                  current.filter((item) => item.id !== work.id),
                                )
                              }
                              className="rounded-md px-2 py-1 text-xs font-semibold text-[#8b4a40] hover:bg-[#fff0ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b95345]"
                            >
                              移除
                            </button>
                          ) : null}
                        </div>
                        <label className="mt-3 block">
                          <span className="text-xs font-semibold text-[#587069]">
                            作品说明
                          </span>
                          <textarea
                            value={work.description}
                            onChange={(event) =>
                              updatePortfolioWork(work.id, {
                                description: event.target.value,
                              })
                            }
                            rows={2}
                            placeholder="至少 10 个字，说明作品类型、本人职责和创作时间"
                            className="mt-1.5 w-full resize-none rounded-lg border border-[#cbd8d4] px-3 py-2 text-sm leading-5 outline-none placeholder:text-[#98a39f] focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
                          />
                        </label>
                        <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#b8ccc6] bg-[#f8fbfa] px-3 transition hover:border-[#6e9e92] focus-within:ring-2 focus-within:ring-[#2b7667]/20">
                          <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-[#3e6259]">
                            <UploadCloud className="h-4 w-4 shrink-0" aria-hidden />
                            <span className="truncate">
                              {work.file?.name ?? "选择单个 ZIP 作品包"}
                            </span>
                          </span>
                          <span className="shrink-0 text-[11px] text-[#758681]">
                            {work.file
                              ? `${(work.file.size / 1024 / 1024).toFixed(1)} MB`
                              : "≤ 300 MB"}
                          </span>
                          <input
                            type="file"
                            accept=".zip,application/zip"
                            className="sr-only"
                            onChange={(event) =>
                              receivePortfolioFile(
                                work.id,
                                event.target.files?.[0],
                              )
                            }
                          />
                        </label>
                        {work.error ? (
                          <p
                            role="alert"
                            className="mt-2 text-xs font-semibold text-[#98463b]"
                          >
                            {work.error}
                          </p>
                        ) : work.file ? (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#296453]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                            格式、大小与恶意文件 Mock 校验通过
                          </p>
                        ) : null}
                      </article>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-[11px] text-[#7a8985]">
                      已添加 {portfolioWorks.length} / 3 个作品
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={portfolioWorks.length >= 3}
                      onClick={() =>
                        setPortfolioWorks((current) => [
                          ...current,
                          {
                            id: `portfolio-${Date.now()}`,
                            description: "",
                            file: null,
                            error: "",
                          },
                        ])
                      }
                    >
                      添加作品
                    </Button>
                  </div>

                  {onboardingStatus !== "draft" ? (
                    <div
                      role="status"
                      className={`mt-4 rounded-xl border px-4 py-3 text-xs leading-5 ${
                        onboardingStatus === "approved"
                          ? "border-[#b9d8cb] bg-[#f0f8f4] text-[#28604f]"
                          : onboardingStatus === "needs_more"
                            ? "border-[#dec98e] bg-[#fff9e9] text-[#705818]"
                            : onboardingStatus === "rejected"
                              ? "border-[#e2b8b2] bg-[#fff1ef] text-[#8f4036]"
                              : "border-[#cbded8] bg-[#f2f8f6] text-[#315e53]"
                      }`}
                    >
                      {onboardingStatus === "approved"
                        ? "内容审核已通过，接单权限已开放。"
                        : onboardingStatus === "needs_more"
                          ? "审核人员要求补充作品材料；原有作品会保留，可继续追加后重新提交。"
                          : onboardingStatus === "rejected"
                            ? "入驻申请未通过：作品与当前平台创作类型匹配度不足。可在 30 天后重新申请。"
                            : "申请已进入内容审核队列；审核完成前不能申请或领取创作任务。"}
                    </div>
                  ) : null}
                </section>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#dce5e2] p-4">
                  <input
                    type="checkbox"
                    checked={terms}
                    onChange={(event) => setTerms(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#1c6656]"
                  />
                  <span className="text-xs leading-5 text-[#687a75]">我已阅读并同意用户协议与隐私政策，确认历史作品可用于本次入驻审核，且不会提交真实证件或生产凭据。</span>
                </label>
              </>
            ) : null}

            {frozen ? (
              <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#fff0ee] p-4 text-sm text-[#914238]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                账号已冻结。登录入口保留用于查看限制信息，接单与提现不可用。
              </div>
            ) : regionBlocked ? (
              <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#fff6e9] p-4 text-sm text-[#7b5a20]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                当前演示地区被设为受限，注册或接单将被阻止。
              </div>
            ) : status === "error" ? (
              <div role="alert" className="rounded-xl bg-[#fff0ee] p-4 text-sm text-[#914238]">
                请检查邮箱或手机号格式；此处不会发送真实验证码。
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={
                status === "loading" ||
                (mode === "register" && (!terms || !portfolioReady))
              }
            >
              {status === "loading" ? (
                <><RefreshCw className="h-4 w-4 animate-spin" aria-hidden />校验中…</>
              ) : (
                <><LogIn className="h-4 w-4" aria-hidden />{mode === "login" ? "进入 Demo 账户" : "提交入驻申请"}</>
              )}
            </Button>
          </form>
        </Surface>

        <aside className="space-y-4">
          <Surface className="p-5">
            <h2 className="font-bold text-[#1b4037]">账户状态</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#71817d]">身份验证</dt>
                <StatusBadge status={user.kycStatus} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#71817d]">账号权限</dt>
                <StatusBadge status={user.accountStatus} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#71817d]">地区检查</dt>
                <StatusBadge status={regionBlocked ? "地区受限" : "可用"} />
              </div>
            </dl>
          </Surface>
          <div className="rounded-2xl border border-[#cbded8] bg-[#f2f8f6] p-5">
            <Shield className="h-5 w-5 text-[#2c675a]" aria-hidden />
            <h2 className="mt-3 font-bold text-[#295348]">隐私边界</h2>
            <p className="mt-2 text-xs leading-5 text-[#627871]">
              Demo 不保存真实证件、钱包密钥、助记词、生产凭据或真实用户数据。身份与制裁筛查结果均可由开发者面板切换。
            </p>
          </div>
        </aside>
      </div>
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

const PERSONAL_CENTER_TABS: ReadonlyArray<{
  id: PersonalCenterTab;
  label: string;
  helper: string;
  icon: IconType;
}> = [
  { id: "account", label: "账号设置", helper: "资料与偏好", icon: UserRound },
  { id: "security", label: "安全中心", helper: "设备与协议", icon: ShieldCheck },
  { id: "wallet", label: "钱包与提现", helper: "余额与账单", icon: Wallet },
];

function CreativeWorkspace({
  shared,
  submissionItems,
  appealedTaskIds,
  onAppeal,
  invitationItems,
  applicationItems,
  taskMessages,
  onSendTaskMessage,
  legacy = false,
}: {
  shared: SharedPageProps;
  submissionItems: SubmissionView[];
  appealedTaskIds: ReadonlySet<string>;
  onAppeal: (taskId: string) => void;
  invitationItems: InvitationView[];
  applicationItems: InvitationView[];
  taskMessages: readonly TaskMessage[];
  onSendTaskMessage?: (input: SendTaskMessageInput) => void;
  legacy?: boolean;
}) {
  const { role, user, taskItems, flags, timeZone, audit, notify } = shared;
  const projects = useMemo<CreativeProjectView[]>(() => {
    const statusPriority = (status: string) => {
      if (/返修/.test(status)) return 0;
      if (/创作/.test(status)) return 1;
      if (/已分配/.test(status)) return 2;
      if (/提交|审核/.test(status)) return 3;
      if (/申诉/.test(status)) return 4;
      return 5;
    };
    const unitStatusLabels: Record<string, string> = {
      planned: "待放行",
      ready_to_assign: "待分配",
      assigned: "已分配",
      in_progress: "创作中",
      submitted: "已提交",
      under_review: "审核中",
      revision: "返修中",
      approved: "已通过",
      rejected: "未通过",
      delayed: "已延期",
      completed: "已完成",
      cancelled: "已取消",
    };
    const settlementLabels: Record<string, string> = {
      pending_effective: "待生效",
      withdrawable: "可提现",
      withdrawal_review: "提现审核中",
      risk_frozen: "风险冻结",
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
          status: unitStatusLabels[currentUnit?.status ?? "planned"] ?? "待放行",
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
            const released = Boolean(
              unit.script.releasedAt && unit.script.fullScript,
            );
            const assignedToCurrent =
              unit.assignedCreatorId === user.id ||
              (role === "super_admin" &&
                unit.assignedCreatorId === "creator-demo-all");
            const access: BatchAccess = revoked
              ? "revoked"
              : assignedToCurrent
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
              status: unitStatusLabels[unit.status] ?? unit.status,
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
        const taskClosed = /失败|取消|终止/.test(task.status);
        const trialFinished = /已提交|审核|返修|申诉|通过|完成/.test(
          task.status,
        );
        const currentSettlement = /申诉/.test(task.status)
          ? "申诉冻结"
          : /通过|完成/.test(task.status)
            ? "待生效"
            : /失败|拒绝/.test(task.status)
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
              status: trialFinished ? "已通过" : "创作中",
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
                ? "项目终止"
                : trialFinished
                  ? task.status
                  : "待放行",
              normalPrice: basePrice,
              rejectedPrice: Math.round(basePrice * 0.3),
              delayedPrice: Math.round(basePrice * 0.82),
              deadline: task.deliveryAt,
              settlement: currentSettlement,
              access: taskClosed
                ? "revoked"
                : trialFinished
                  ? "active"
                  : "locked",
              script: `【第一阶段 · 第 1–10 集】\n本批次包含第 1 集至第 10 集，十集作为一个整体提交、审核与结算。ZIP 内请按集数建立清晰目录。\n\n${task.script}`,
              maxRevisions: task.maxRevisions,
              revisionsUsed: task.revisionsUsed,
            },
            {
              id: "batch-2",
              label: "第二阶段",
              scope: "第 11–20 集",
              status: projectIndex === 1 ? "已转交" : "待放行",
              normalPrice: Math.round(basePrice * 1.08),
              rejectedPrice: Math.round(basePrice * 0.32),
              delayedPrice: Math.round(basePrice * 0.85),
              deadline: nextDeadline,
              settlement: "未生成",
              access: projectIndex === 1 ? "revoked" : "locked",
              script: `【第二阶段 · 第 11–20 集】\n本批次包含第 11 集至第 20 集。只有运营确认原作者续作并正式放行后，剧本正文才会开放。\n\n${task.script}`,
              maxRevisions: 2,
              revisionsUsed: 0,
            },
          ],
        };
      });
  }, [applicationItems, invitationItems, role, taskItems, user.id]);
  const [signedProjectIds, setSignedProjectIds] = useState<Set<string>>(
    () =>
      new Set(
        projects
          .filter((project) =>
            project.batches.some(
              (batch) =>
                batch.id !== "trial" &&
                /已分配|创作|提交|审核|返修|通过|完成/.test(batch.status),
            ),
          )
          .map((project) => project.id),
      ),
  );
  const initialProject = projects[0];
  const initialBatch =
    initialProject?.batches.find((batch) =>
      /创作|提交|审核|返修/.test(batch.status),
    ) ??
    initialProject?.batches.find((batch) => batch.access === "active") ??
    initialProject?.batches[0];
  const [selectionKey, setSelectionKey] = useState(
    () => `${initialProject?.id ?? ""}::${initialBatch?.id ?? "trial"}`,
  );
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageImage, setMessageImage] = useState<TaskMessageImage | null>(null);
  const [showUtc, setShowUtc] = useState(false);
  const [watermarkTime, setWatermarkTime] = useState(() => new Date());
  const [trace, setTrace] = useState(() =>
    Math.random().toString(36).slice(2, 8).toUpperCase(),
  );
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
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedProjectId, selectedBatchId] = selectionKey.split("::");
  const selectedProject =
    projects.find((project) => project.id === selectedProjectId) ?? projects[0];
  const selectedBatch =
    selectedProject?.batches.find((batch) => batch.id === selectedBatchId) ??
    selectedProject?.batches[1] ??
    selectedProject?.batches[0];
  const batchKey =
    selectedProject && selectedBatch
      ? `${selectedProject.id}::${selectedBatch.id}`
      : "";

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWatermarkTime(new Date());
      setTrace(Math.random().toString(36).slice(2, 8).toUpperCase());
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  const accountBlocked =
    flags.accountFrozen ||
    flags.scriptAccess === "frozen" ||
    /冻结/.test(user.accountStatus);
  const roleBlocked = role !== "creator" && role !== "super_admin";
  const notAssigned =
    Boolean(selectedProject) &&
    role !== "super_admin" &&
    selectedProject.task.assignedTo !== user.id;
  const forcedExpired =
    Boolean(flags.scriptAccessExpired) ||
    flags.scriptAccess === "expired" ||
    Boolean(flags.permissionDenied);
  const effectiveAccess: BatchAccess =
    accountBlocked || roleBlocked || notAssigned || forcedExpired
      ? "revoked"
      : selectedBatch?.access ?? "locked";
  const deadlinePassed = selectedBatch
    ? Date.now() > new Date(selectedBatch.deadline).getTime()
    : false;
  const accessReason =
    effectiveAccess === "active"
      ? deadlinePassed
        ? "当前阶段已超过截止时间，可在线查看但不再接受提交"
        : "各阶段按自有截止时间独立提交，可在截止前随时提交"
      : effectiveAccess === "locked"
        ? "该阶段尚未分配给您"
        : accountBlocked
          ? "账号冻结，剧本权限已立即收回"
          : notAssigned
            ? "批次已转交其他创作者，剧本权限已立即收回"
            : forcedExpired
              ? "授权到期或 Mock 权限策略已收回"
              : "项目换人或终止，剧本权限已立即收回";
  const canSubmit = Boolean(
    selectedBatch &&
      effectiveAccess === "active" &&
      !deadlinePassed &&
      (/已分配|创作|返修/.test(selectedBatch.status) ||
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
  const reviewOutcome = !selectedBatch
    ? "等待提交"
    : /通过|完成/.test(selectedBatch.status)
      ? "审核通过"
      : /返修/.test(selectedBatch.status)
        ? "需要返修"
        : /失败|拒绝|终止/.test(selectedBatch.status)
          ? "未通过"
          : /申诉/.test(selectedBatch.status)
            ? "申诉复核中"
            : /提交|审核/.test(selectedBatch.status)
              ? "审核处理中"
              : "等待提交";
  const appealed = Boolean(
    selectedProject && appealedTaskIds.has(selectedProject.task.id),
  );
  const canAppeal = Boolean(
    selectedProject &&
      selectedBatch &&
      effectiveAccess !== "locked" &&
      !appealed &&
      (/失败|拒绝|终止/.test(selectedBatch.status) ||
        (/返修/.test(selectedBatch.status) &&
         selectedBatch.revisionsUsed >= selectedBatch.maxRevisions)),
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

  if (legacy) {
    return (
      <div className="space-y-8">
        <Workbench {...shared} embedded />
        <SubmissionPage
          {...shared}
          submissionItems={submissionItems}
          embedded
        />
        <ReviewAppeal
          {...shared}
          appealedTaskIds={appealedTaskIds}
          onAppeal={onAppeal}
          embedded
        />
      </div>
    );
  }

  if (!selectedProject || !selectedBatch) {
    const pendingApplications = applicationItems.filter(
      (item) => item.creatorId === user.id && /申请中|已入选/.test(item.status),
    );
    return (
      <div>
        <PageHeader
          eyebrow="Task center"
          title="任务中心"
          description="统一查看已报名与已接受的任务，并继续各阶段操作。"
        />
        <Surface className="overflow-hidden">
          {pendingApplications.length ? (
            <div className="p-4 sm:p-5">
              <h2 className="font-bold text-[#1b4037]">已报名任务</h2>
              <p className="mt-1 text-xs text-[#74837f]">
                运营选定后，试稿与后续制作阶段会自动开放。
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {pendingApplications.map((application) => {
                  const task = taskItems.find(
                    (candidate) => candidate.id === application.taskId,
                  );
                  const deadlineStr = task?.deliveryAt ?? application.expiresAt;
                  const remainingDays = Math.ceil(
                    (Date.parse(deadlineStr) - DEMO_NOW_MS) / 86_400_000,
                  );
                  const urgency =
                    remainingDays <= 3
                      ? "urgent"
                      : remainingDays <= 7
                        ? "warning"
                        : null;
                  return (
                    <article
                      key={application.id}
                      className="rounded-xl border border-[#dfe7e5] bg-[#fbfcfc] p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-full bg-[#e7f2ee] px-2.5 py-1 text-[11px] font-bold text-[#24604f]">
                          公开报名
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
                          <StatusBadge status={application.status} />
                        </div>
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-[#264a41]">
                        {task?.title ?? "公开任务"}
                      </h3>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-[#70807b]">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden />
                        试稿截止：{formatDate(deadlineStr, timeZone)}
                      </p>
                      <p className="mt-1 text-[11px] text-[#8a8f8c]">
                        入选后请务必在截止时间前提交试稿内容，逾期视为自动放弃
                      </p>
                    </article>
                  );
                })}
              </div>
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
  const applicationQueue = applicationItems
      .filter(
        (item) =>
          item.creatorId === user.id &&
          /申请中|已入选/.test(item.status),
      )
      .map((item) => {
        const task = taskItems.find((candidate) => candidate.id === item.taskId);
        return {
          id: item.id,
          taskId: item.taskId,
          title: task?.title ?? "公开报名任务",
          source: "公开报名" as const,
          status: item.status === "申请中" ? "已报名 · 待选定" : item.status,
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
    status: project.task.status,
    deadline: project.task.deliveryAt,
    projectId: project.id,
    actionable: true,
  }));
  const taskQueue = Array.from(
    new Map(
      [...applicationQueue, ...projectQueue].map((item) => [item.taskId, item]),
    ).values(),
  );
  const formalBatches = selectedProject.batches.filter(
    (batch) => batch.id !== "trial",
  );
  const trialBatch = selectedProject.batches.find(
    (batch) => batch.id === "trial",
  );
  const trialComplete = !trialBatch || /通过|完成/.test(trialBatch.status);
  const productionStarted = formalBatches.some((batch) =>
    /已分配|创作|提交|审核|返修|通过|完成/.test(batch.status),
  );
  const allApproved =
    formalBatches.length > 0 &&
    formalBatches.every((batch) => /通过|完成/.test(batch.status));
  const contractSigned = signedProjectIds.has(selectedProject.id);
  const projectScriptAccess: BatchAccess = !contractSigned
    ? "locked"
    : accountBlocked || roleBlocked || notAssigned || forcedExpired
      ? "revoked"
      : "active";
  const projectScriptReason =
    projectScriptAccess === "active"
      ? "合同已生效，完整剧本已开放，可直接预览全部内容"
      : projectScriptAccess === "locked"
        ? "合同签约后，运营将一次性上传完整剧本文件，您即可直接预览全部内容"
        : accessReason;
  const lifecycleSteps: Array<{
    label: string;
    detail: string;
    state: "done" | "current" | "upcoming";
  }> = [
    {
      label: selectedProject.source,
      detail: "来源已确认",
      state: "done",
    },
    {
      label: "试稿",
      detail: trialComplete ? "试稿已通过" : "等待提交或审核",
      state: trialComplete ? "done" : "current",
    },
    {
      label: "合同签约",
      detail: contractSigned
        ? "合同已生效"
        : trialComplete
          ? "等待在线确认"
          : "试稿通过后签约",
      state: contractSigned
        ? "done"
        : trialComplete
          ? "current"
          : "upcoming",
    },
    {
      label: "分阶段制作",
      detail: allApproved
        ? "全部阶段已完成"
        : formalBatches.some((b) => /已分配|创作|提交|审核|返修/.test(b.status))
          ? "各阶段按截止时间独立提交"
          : "等待分配阶段任务",
      state: allApproved ? "done" : "current",
    },
    {
      label: "全部审核",
      detail: allApproved ? "全部审核通过" : "等待所有批次通过",
      state: allApproved ? "done" : "upcoming",
    },
  ];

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

  return (
    <div className="creation-workbench">
      <PageHeader
        eyebrow="Task center"
        title="任务中心"
        description="统一查看已报名与已接受的任务。每个制作阶段可独立提交，在截止前随时上传，无需等待其他阶段完成。"
        action={
          <button
            type="button"
            onClick={() => setMessageOpen(true)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#17634d] px-4 text-sm font-semibold text-white transition hover:bg-[#124f3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
          >
            <Mail className="h-4 w-4" aria-hidden />
            联系管理后台
            {activeTaskMessages.length > 0 && (
              <span className="rounded-full bg-white/18 px-1.5 text-[10px]">
                {activeTaskMessages.length}
              </span>
            )}
          </button>
        }
      />

      <Surface className="mb-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#e1e8e6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#1b4037]">我的任务总览</h2>
            <p className="mt-1 text-xs text-[#74837f]">
              已报名与已接受任务统一展示，并明确标注任务来源。
            </p>
          </div>
          <span className="rounded-full bg-[#e8f1ee] px-3 py-1.5 text-xs font-bold text-[#285c50]">
            共 {taskQueue.length} 个任务
          </span>
        </div>
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {taskQueue.slice(0, 6).map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[#dfe7e5] bg-[#fbfcfc] p-4 transition hover:-translate-y-px hover:border-[#b7ccc5] hover:bg-white"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-[#e7f2ee] px-2.5 py-1 text-[11px] font-bold text-[#24604f]">
                  {item.source}
                </span>
                <StatusBadge status={item.status} />
              </div>
              <h3 className="mt-3 line-clamp-2 min-h-10 text-sm font-bold leading-5 text-[#264a41]">
                {item.title}
              </h3>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#70807b]">
                <Clock3 className="h-3.5 w-3.5" aria-hidden />
                {item.actionable ? "当前阶段截止" : "入选后试稿截止"} ·{" "}
                {formatDate(item.deadline, timeZone)}
              </p>
              <button
                type="button"
                disabled={!item.actionable}
                onClick={() => {
                  const project = projects.find(
                    (candidate) => candidate.id === item.projectId,
                  );
                  const batch =
                    project?.batches.find((candidate) => candidate.access === "active") ??
                    project?.batches[0];
                  if (project && batch) {
                    setSelectionKey(`${project.id}::${batch.id}`);
                  }
                }}
                className="mt-4 min-h-10 w-full rounded-lg border border-[#cad9d4] bg-white px-3 text-xs font-bold text-[#2c6255] transition hover:border-[#91b4aa] hover:bg-[#f2f7f5] disabled:border-[#e0e6e4] disabled:bg-[#f5f7f6] disabled:text-[#87948f]"
              >
                {item.actionable ? "进入当前阶段" : "等待运营选定"}
              </button>
            </article>
          ))}
        </div>
      </Surface>

      <div
        className="workbench-scroll overflow-x-auto pb-3"
        role="region"
        aria-label="创作工作台三栏内容，可横向滚动"
        tabIndex={0}
      >
        <div className="workbench-layout grid min-w-[1160px] grid-cols-[250px_minmax(610px,1fr)_280px] items-start gap-5">
          <nav
            aria-label="项目与剧本批次"
            className="workbench-nav sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-2xl border border-[#d8e3df] bg-white"
          >
            <div className="workbench-nav__header border-b border-[#e1e8e6] px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#71827d]">
                项目与批次
              </p>
              <p className="mt-1 text-xs leading-5 text-[#687570]">
                按项目查看试稿与每 10 集创作批次。
              </p>
            </div>
            <div className="workbench-nav__content space-y-3 p-3">
              {projects.map((project) => (
                <section
                  key={project.id}
                  aria-labelledby={`${project.id}-title`}
                  className="workbench-project rounded-xl border border-[#e0e7e5] bg-[#fbfcfc] p-2"
                >
                  <div className="px-2 pb-2 pt-1">
                    <p
                      id={`${project.id}-title`}
                      className="line-clamp-2 text-sm font-bold leading-5 text-[#294d44]"
                    >
                      {project.title}
                    </p>
                    <p className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#687570]">
                      <span>{project.task.id}</span>
                      <span className="rounded-full bg-[#e7f2ee] px-2 py-0.5 font-semibold text-[#2d6557]">
                        {project.source}
                      </span>
                    </p>
                  </div>
                  <div className="space-y-1">
                    {project.batches.map((batch) => {
                      const selected =
                        selectionKey === `${project.id}::${batch.id}`;
                      return (
                        <button
                          key={batch.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => selectBatch(project.id, batch.id)}
                          className={`workbench-batch ${selected ? "is-selected" : ""} w-full rounded-lg border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667] ${
                            selected
                              ? "border-[#9cbdb4] bg-[#e8f1ee]"
                              : "border-transparent bg-white hover:border-[#d4e0dc] hover:bg-[#f4f8f7]"
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#285247]">
                              {batch.label}
                            </span>
                            {batch.access === "revoked" ? (
                              <LockKeyhole
                                className="h-3.5 w-3.5 text-[#a15246]"
                                aria-label="权限已收回"
                              />
                            ) : batch.access === "locked" ? (
                              <LockKeyhole
                                className="h-3.5 w-3.5 text-[#8a752c]"
                                aria-label="待放行"
                              />
                            ) : (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-[#2d6b5b]"
                                aria-label="已开放"
                              />
                            )}
                          </span>
                          <span className="mt-1 block text-[11px] text-[#687570]">
                            {batch.scope}
                          </span>
                          <span className="mt-1.5 block text-[11px] font-semibold text-[#526b64]">
                            {batch.status}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </nav>

          <section aria-label="当前批次工作区" className="workbench-main min-w-0 space-y-5">
            <Surface className="workbench-card workbench-summary-card p-5">
              <div className="flex items-start justify-between gap-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selectedBatch.status} />
                    <span className="text-xs font-semibold text-[#758681]">
                      {selectedBatch.label} · {selectedBatch.scope}
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-[#1a4036]">
                    {selectedProject.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[#687a75]">
                    每个批次由一名创作者整体完成，并以一个 ZIP 独立提交、审核与结算。
                  </p>
                </div>
                <div className="workbench-meta-card shrink-0 rounded-xl border border-[#d8e2df] bg-[#f8faf9] px-4 py-3 text-right">
                  <p className="text-[11px] text-[#788783]">当前执行者</p>
                  <p className="mt-1 text-xs font-bold text-[#36574f]">
                    {role === "super_admin" ? "全权限演示账号" : user.name}
                  </p>
                </div>
              </div>
              <ol
                className="mt-5 grid gap-2 border-t border-[#e1e8e6] pt-5 sm:grid-cols-5"
                aria-label="任务全流程阶段"
              >
                {lifecycleSteps.map((step, index) => (
                  <li
                    key={step.label}
                    className={`rounded-xl border px-3 py-3 ${
                      step.state === "done"
                        ? "border-[#c6ddd5] bg-[#eef7f3]"
                        : step.state === "current"
                          ? "border-[#d8bd78] bg-[#fff8e7]"
                          : "border-[#e2e7e5] bg-[#f8faf9]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold ${
                          step.state === "done"
                            ? "bg-[#24715d] text-white"
                            : step.state === "current"
                              ? "bg-[#b28a2c] text-white"
                              : "bg-[#dfe6e3] text-[#71817c]"
                        }`}
                      >
                        {step.state === "done" ? "✓" : index + 1}
                      </span>
                      <strong className="text-xs text-[#31544b]">{step.label}</strong>
                    </div>
                    <p className="mt-2 text-[10px] leading-4 text-[#74837f]">
                      {step.detail}
                    </p>
                    {step.label === "合同签约" &&
                    step.state === "current" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setContractChecked(false);
                          setContractDialogOpen(true);
                        }}
                        className="mt-2 min-h-8 w-full rounded-lg bg-[#9a761f] px-2 text-[10px] font-bold text-white transition hover:bg-[#7e6018]"
                      >
                        查看并确认签约
                      </button>
                    ) : null}
                  </li>
                ))}
              </ol>

              <div className="mt-5 border-t border-[#e1e8e6] pt-5">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.1em] text-[#798883]">
                  分阶段计划
                </h3>
                <div className="overflow-x-auto rounded-xl border border-[#d8e3df]">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#e1e8e6] bg-[#f5f8f7] text-left text-[10px] font-bold uppercase tracking-[0.06em] text-[#6b7d77]">
                        <th className="px-4 py-2.5">阶段</th>
                        <th className="px-4 py-2.5">集数范围</th>
                        <th className="px-4 py-2.5">提交内容</th>
                        <th className="px-4 py-2.5">提交截止</th>
                        <th className="px-4 py-2.5">状态</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8edeb]">
                      {selectedProject.batches.map((batch) => (
                        <tr
                          key={batch.id}
                          className={
                            selectionKey === `${selectedProject.id}::${batch.id}`
                              ? "bg-[#e8f1ee]"
                              : "hover:bg-[#f9fbfa]"
                          }
                        >
                          <td className="px-4 py-2.5 font-bold text-[#2c6255]">
                            {batch.label}
                          </td>
                          <td className="px-4 py-2.5 text-[#5a6b65]">
                            {batch.scope}
                          </td>
                          <td className="max-w-[260px] px-4 py-2.5 text-[#5a6b65]">
                            <span className="line-clamp-2">
                              {batch.deliverables?.trim() || "未填写"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-[#5a6b65]">
                            {formatDate(batch.deadline, timeZone)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                batch.access === "active"
                                  ? "bg-[#d0ece2] text-[#1b6b52]"
                                  : batch.access === "locked"
                                    ? "bg-[#f0ece1] text-[#7a6b30]"
                                    : "bg-[#f5e9e6] text-[#8a4b41]"
                              }`}
                            >
                              {batch.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Surface>

            <Surface className="workbench-card workbench-script-card overflow-hidden">
              <div className="workbench-card__header flex items-start justify-between gap-4 border-b border-[#e0e8e6] px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 font-bold text-[#193d34]">
                    <Eye className="h-4 w-4" aria-hidden />
                    完整剧本
                  </h2>
                  <p className="mt-1 text-xs text-[#74837f]">
                    签约后一次性上传 · 在线预览全部内容 · 动态水印 · 禁止下载、复制与打印
                  </p>
                </div>
                <StatusBadge
                  status={
                    projectScriptAccess === "active"
                      ? "权限有效"
                      : projectScriptAccess === "locked"
                        ? "签约后开放"
                        : "权限已收回"
                  }
                />
              </div>

              {projectScriptAccess === "active" ? (
                <div
                  tabIndex={0}
                  role="document"
                  aria-label={`${selectedProject.title}完整剧本`}
                  onCopy={(event) => event.preventDefault()}
                  onCut={(event) => event.preventDefault()}
                  onContextMenu={(event) => event.preventDefault()}
                  onDragStart={(event) => event.preventDefault()}
                  onKeyDown={preventReaderShortcut}
                  className="workbench-reader relative min-h-[430px] overflow-hidden bg-[#fffdf8] p-8 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b7667]"
                >
                  <div
                    aria-hidden
                    className="workbench-watermark pointer-events-none absolute inset-0 z-10 grid select-none grid-cols-2 grid-rows-4 overflow-hidden opacity-[0.13]"
                  >
                    {Array.from({ length: 8 }).map((_, index) => (
                      <span
                        key={index}
                        className="flex -rotate-[24deg] items-center justify-center whitespace-nowrap text-[10px] font-bold tracking-[0.08em] text-[#315b52]"
                      >
                        {watermark}
                      </span>
                    ))}
                  </div>
                  <div className="relative z-0 mx-auto max-w-2xl select-none">
                    <div className="mb-7 border-b border-[#e6e0d3] pb-5">
                      <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#7b7465]">
                        Confidential script · 完整剧本
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-[#332f28]">
                        {selectedProject.title}
                      </h3>
                      <p className="mt-2 text-xs text-[#827b6d]">
                        授权用户：{user.id} · 追踪码：{trace}
                      </p>
                    </div>
                    <div className="whitespace-pre-line text-[15px] leading-8 text-[#4c483f]">
                      {selectedProject.fullScript.trim() || selectedBatch.script}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[360px] flex-col items-center justify-center px-8 text-center">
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
                      ? "签约后可预览完整剧本"
                      : "剧本权限已收回"}
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#796b65]">
                    {projectScriptAccess === "locked"
                      ? "合同签约后，运营将一次性上传完整剧本文件，您即可直接预览全部内容。任务、提交版本、审核及结算记录不受影响。"
                      : `${projectScriptReason}。任务、提交版本、审核、申诉及结算记录仍会保留，但页面不会加载任何剧本正文。`}
                  </p>
                  <div className="mt-5 rounded-xl border border-[#e1d6ca] bg-[#fffaf6] px-4 py-3 text-xs text-[#826d5c]">
                    权限变化已写入 Mock 剧本访问审计
                  </div>
                </div>
              )}

              <div className="workbench-card__footer flex items-center justify-between gap-4 border-t border-[#e1e8e5] bg-[#f8faf9] px-5 py-4">
                <p className="flex max-w-xl items-start gap-2 text-xs leading-5 text-[#6b7d77]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  换人或项目终止后，原执行者的剧本权限会立即收回。
                </p>
                <button
                  type="button"
                  onClick={() => setShowUtc((value) => !value)}
                  className="shrink-0 rounded-lg border border-[#d4dfdc] bg-white px-3 py-2 text-xs font-semibold text-[#42655c] hover:bg-[#f2f6f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
                >
                  {showUtc ? "使用本地水印时间" : "使用 UTC 水印时间"}
                </button>
              </div>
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

              <div className="workbench-section-grid grid grid-cols-[minmax(0,1fr)_270px] gap-5 p-5">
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
                    <ol className="max-h-[430px] divide-y divide-[#e5ebe9] overflow-y-auto">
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
                    审核结论与申诉
                  </h2>
                  <p className="mt-1 text-xs text-[#778681]">
                    结论与结算均归属当前批次，后续续作由运营决定。
                  </p>
                </div>
                <StatusBadge status={appealed ? "申诉中" : reviewOutcome} />
              </div>
              {appealed ? (
                <div className="border-b border-[#d7d6e8] bg-[#f5f4fb] px-5 py-3 text-xs font-semibold text-[#555685]">
                  本批次正在申诉复核，结算已冻结；复核结束前不会进入可提现余额。
                </div>
              ) : null}
              <div className="workbench-section-grid grid grid-cols-[minmax(0,1fr)_250px] gap-5 p-5">
                <div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="workbench-subpanel workbench-stat-card rounded-xl border border-[#e0e7e5] p-4">
                      <p className="text-xs text-[#768681]">结构化结论</p>
                      <p className="mt-2 text-sm font-bold text-[#35554d]">
                        {reviewOutcome}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#70807b]">
                        {selectedBatch.reviewReasons?.length
                          ? selectedBatch.reviewReasons.join("；")
                          : reviewOutcome === "审核通过"
                          ? "本批次十集已整体通过质量审核，将按正常价格生成独立账单。"
                          : reviewOutcome === "需要返修"
                            ? "第 4、7 集的人物动机与转场需要调整，返修时请重新提交完整 ZIP。"
                            : reviewOutcome === "未通过"
                              ? "本批次未达到项目叙事一致性要求，将按预先约定的未过审价格结算。"
                              : "审核人员可逐集标记问题，但最终只形成一个批次级结论。"}
                      </p>
                    </div>
                    <div className="workbench-subpanel workbench-stat-card rounded-xl border border-[#e0e7e5] p-4">
                      <p className="text-xs text-[#768681]">返修与期限</p>
                      <p className="mt-2 text-sm font-bold text-[#35554d]">
                        已使用 {selectedBatch.revisionsUsed} /{" "}
                        {selectedBatch.maxRevisions} 次
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#70807b]">
                        当前期限：{formatDate(selectedBatch.deadline, timeZone)}
                        {selectedBatch.qualityScore
                          ? ` · 质量评分 ${selectedBatch.qualityScore.toFixed(1)} / 5`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <ol
                    aria-label="当前批次履约时间线"
                    className="mt-5 space-y-0"
                  >
                    {[
                      {
                        title: `${selectedBatch.label}剧本放行`,
                        detail: `${selectedBatch.scope}仅对当前执行者开放`,
                        done: effectiveAccess === "active",
                      },
                      {
                        title: versionHistory.length
                          ? `作品 V${versionHistory[0].version} 已提交`
                          : "等待 ZIP 提交",
                        detail: versionHistory.length
                          ? "历史哈希与提交时间已保留"
                          : "十集需作为一个完整压缩包提交",
                        done: versionHistory.length > 0,
                      },
                      {
                        title: reviewOutcome,
                        detail:
                          reviewOutcome === "审核通过"
                            ? "已生成本批次独立结算"
                            : "审核结果与后续运营决策分离",
                        done: /通过|返修|未通过/.test(reviewOutcome),
                      },
                    ].map((item, index, items) => (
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
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <aside
                  aria-label="申诉资格"
                  className="workbench-subpanel workbench-appeal-panel rounded-xl border border-[#e0e7e5] bg-[#fbfcfc] p-4"
                >
                  <h3 className="text-sm font-bold text-[#36574f]">
                    申诉资格
                  </h3>
                  <dl className="mt-4 space-y-3 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#71817d]">次数</dt>
                      <dd className="font-semibold text-[#36574f]">
                        {appealed ? "1 / 1" : "0 / 1"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#71817d]">有效期</dt>
                      <dd className="font-semibold text-[#36574f]">
                        {flagIsTrue(flags, "appealExpired")
                          ? "已过期"
                          : "剩余 36 小时"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#71817d]">结算</dt>
                      <dd className="font-semibold text-[#36574f]">
                        {appealed ? "冻结" : selectedBatch.settlement}
                      </dd>
                    </div>
                  </dl>
                  <Button
                    className="mt-5 w-full"
                    variant={canAppeal ? "primary" : "secondary"}
                    disabled={!canAppeal || flagIsTrue(flags, "appealExpired")}
                    onClick={() => setAppealOpen(true)}
                  >
                    {appealed
                      ? "申诉已提交"
                      : canAppeal
                        ? "发起申诉"
                        : "暂无申诉资格"}
                  </Button>
                  <p className="mt-3 text-[11px] leading-5 text-[#788783]">
                    即使剧本权限已收回，仍可查看记录并在有效期内申诉。
                  </p>
                </aside>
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
                  本批次合同价格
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
                    {formatMoney(selectedBatch.normalPrice)}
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
                    {formatMoney(selectedBatch.rejectedPrice)}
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
                    {formatMoney(selectedBatch.delayedPrice)}
                  </dd>
                </div>
              </dl>
              <div className="workbench-card__footer border-t border-[#e0e8e6] bg-[#f8faf9] px-5 py-3 text-[11px] leading-5 text-[#74847f]">
                三档金额已在接受批次前固定，结算时不再议价。
              </div>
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
                  <dt className="text-[#788783]">批次结算</dt>
                  <dd>
                    <StatusBadge
                      status={appealed ? "风险冻结" : selectedBatch.settlement}
                    />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#788783]">剧本权限</dt>
                  <dd>
                    <StatusBadge
                      status={
                        effectiveAccess === "active"
                          ? "有效"
                          : effectiveAccess === "locked"
                            ? "待放行"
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

            <div
              className={`workbench-state-card rounded-2xl border p-5 ${
                effectiveAccess === "active"
                  ? "border-[#cbded8] bg-[#f2f8f6]"
                  : "border-[#e2c5bd] bg-[#fff4f1]"
              }`}
            >
              {effectiveAccess === "active" ? (
                <ShieldCheck
                  className="h-5 w-5 text-[#2c675a]"
                  aria-hidden
                />
              ) : (
                <LockKeyhole
                  className="h-5 w-5 text-[#9a4b40]"
                  aria-hidden
                />
              )}
              <h2
                className={`mt-3 font-bold ${
                  effectiveAccess === "active"
                    ? "text-[#295348]"
                    : "text-[#7e4037]"
                }`}
              >
                权限状态
              </h2>
              <p
                className={`mt-2 text-xs leading-5 ${
                  effectiveAccess === "active"
                    ? "text-[#627871]"
                    : "text-[#805e58]"
                }`}
              >
                {accessReason}。本页为演示环境，不会上传真实作品或触发真实资金操作。
              </p>
            </div>
          </aside>
        </div>
      </div>

      <Dialog
        open={contractDialogOpen}
        title="创作合同"
        description={`${selectedProject.title} · ${selectedProject.task.id}`}
        onClose={() => {
          setContractDialogOpen(false);
          setContractChecked(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setContractDialogOpen(false);
                setContractChecked(false);
              }}
            >
              取消
            </Button>
            <Button
              disabled={!contractChecked}
              onClick={() => {
                setSignedProjectIds((current) => {
                  const next = new Set(current);
                  next.add(selectedProject.id);
                  return next;
                });
                audit("client.contract.signed", {
                  projectId: selectedProject.id,
                });
                setContractDialogOpen(false);
                setContractChecked(false);
                notify(
                  "合同签约完成！管理端将上传完整剧本后可开始分阶段制作",
                );
              }}
            >
              确认签约
            </Button>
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

function AccountSettingsPanel({ shared }: { shared: SharedPageProps }) {
  const { user, audit, notify } = shared;
  const [displayName, setDisplayName] = useState(user.name);
  const [contactEmail, setContactEmail] = useState("creator@yuantu.example");
  const [language, setLanguage] = useState("简体中文");

  return (
    <Surface className="overflow-hidden">
      <div className="border-b border-[#e1e8e6] px-5 py-4">
        <h2 className="font-bold text-[#1b4037]">账号设置</h2>
        <p className="mt-1 text-xs text-[#74837f]">
          更新展示资料和通知偏好；身份与收款信息需在对应页面单独处理。
        </p>
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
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
          <label className="block">
            <span className="text-sm font-bold text-[#36574f]">界面与通知语言</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#cbd8d4] bg-white px-3 text-sm outline-none focus:border-[#2b7667] focus:ring-2 focus:ring-[#2b7667]/15"
            >
              <option>简体中文</option>
              <option>English</option>
            </select>
          </label>
          <Button
            onClick={() => {
              audit("client.account.settings_saved", {
                displayName,
                language,
              });
              notify("账号设置已保存到本地演示状态。", "success");
            }}
          >
            保存设置
          </Button>
        </div>
        <aside className="rounded-2xl border border-[#d8e3df] bg-[#f5f8f7] p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#71817d]">
            Account status
          </p>
          <dl className="mt-4 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#71817d]">账号等级</dt>
              <dd className="font-bold text-[#31544b]">{user.stars || 1} 星创作者</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#71817d]">身份验证</dt>
              <dd><StatusBadge status={user.kycStatus} /></dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#71817d]">账号状态</dt>
              <dd><StatusBadge status={user.accountStatus} /></dd>
            </div>
          </dl>
        </aside>
      </div>
    </Surface>
  );
}

function PersonalCenter({
  shared,
  withdrawalItems,
  tab,
  onTabChange,
}: {
  shared: SharedPageProps;
  withdrawalItems: WithdrawalView[];
  tab: PersonalCenterTab;
  onTabChange: (tab: PersonalCenterTab) => void;
}) {
  const { user } = shared;

  return (
    <div className="personal-center">
      <PageHeader
        eyebrow="Personal center"
        title="个人中心"
        description="管理个人资料、账号安全与钱包资产，快速查看当前账户的关键状态。"
        action={shared.role === "super_admin" ? <StatusBadge status="演示账号 · 全权限" /> : null}
      />

      <Surface className="personal-profile-card mb-5 overflow-hidden">
        <div className="personal-profile-card__main">
          <span className="personal-profile-card__avatar" aria-hidden>
            {user.name.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-bold text-[#1b4037]">{user.name}</h2>
              <StatusBadge status={user.accountStatus} />
            </div>
            <p className="mt-1 text-xs text-[#71817d]">创作者 ID · {user.id}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#60756f]">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-[#2b7667]" aria-hidden />
                {user.kycStatus}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[#f3b63e] text-[#f3b63e]" aria-hidden />
                {user.stars || "未评级"} 星创作者
              </span>
            </div>
          </div>
        </div>
        <div className="personal-profile-card__stats">
          <div><strong>{user.completed}</strong><span>完成任务</span></div>
          <div><strong>{normalizedRate(user.onTimeRate)}%</strong><span>按时率</span></div>
          <div><strong>{normalizedRate(user.qualityScore)}</strong><span>质量分</span></div>
        </div>
      </Surface>

      <nav
        className="personal-center-nav"
        role="tablist"
        aria-label="个人中心功能"
      >
        {PERSONAL_CENTER_TABS.map(({ id, label, helper, icon: Icon }) => (
          <button
            key={id}
            id={`personal-center-${id}-tab`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`personal-center-${id}-panel`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => onTabChange(id)}
            onKeyDown={(event) => {
              const currentIndex = PERSONAL_CENTER_TABS.findIndex(
                (item) => item.id === id,
              );
              let nextIndex = currentIndex;
              if (event.key === "ArrowRight") {
                nextIndex = (currentIndex + 1) % PERSONAL_CENTER_TABS.length;
              } else if (event.key === "ArrowLeft") {
                nextIndex =
                  (currentIndex - 1 + PERSONAL_CENTER_TABS.length) %
                  PERSONAL_CENTER_TABS.length;
              } else if (event.key === "Home") {
                nextIndex = 0;
              } else if (event.key === "End") {
                nextIndex = PERSONAL_CENTER_TABS.length - 1;
              } else {
                return;
              }
              event.preventDefault();
              const nextId = PERSONAL_CENTER_TABS[nextIndex].id;
              onTabChange(nextId);
              window.requestAnimationFrame(() => {
                document
                  .getElementById(`personal-center-${nextId}-tab`)
                  ?.focus();
              });
            }}
            className={`personal-center-nav__item ${
              tab === id ? "is-active" : ""
            }`}
          >
            <span className="personal-center-nav__icon">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-sm font-bold">{label}</span>
              <span className="mt-1 block text-xs">{helper}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </button>
        ))}
      </nav>

      <div
        id="personal-center-account-panel"
        role="tabpanel"
        aria-labelledby="personal-center-account-tab"
        hidden={tab !== "account"}
        className="personal-center-panel"
      >
        <AccountSettingsPanel shared={shared} />
        <details className="mt-5 overflow-hidden rounded-2xl border border-[#dce5e2] bg-white">
          <summary className="flex min-h-14 cursor-pointer items-center justify-between px-5 text-sm font-bold text-[#36574f]">
            入驻资料与登录状态
            <span className="text-xs font-medium text-[#7a8884]">按需展开</span>
          </summary>
          <div className="border-t border-[#e1e8e6] p-4 sm:p-5">
            <AccountEntry {...shared} embedded />
          </div>
        </details>
      </div>
      <div
        id="personal-center-security-panel"
        role="tabpanel"
        aria-labelledby="personal-center-security-tab"
        hidden={tab !== "security"}
        className="personal-center-panel"
      >
        <SecurityPage {...shared} embedded />
      </div>
      <div
        id="personal-center-wallet-panel"
        role="tabpanel"
        aria-labelledby="personal-center-wallet-tab"
        hidden={tab !== "wallet"}
        className="personal-center-panel"
      >
        <WalletPage {...shared} withdrawalItems={withdrawalItems} embedded />
      </div>
    </div>
  );
}

function AccountManagePanel({ shared }: { shared: SharedPageProps }) {
  const { user, audit, notify } = shared;
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [realName, setRealName] = useState("");
  const [idType, setIdType] = useState("身份证");
  const [idNumber, setIdNumber] = useState("");
  const [kycError, setKycError] = useState("");
  const [kycSubmitted, setKycSubmitted] = useState(false);

  function submitPassword(event: FormEvent) {
    event.preventDefault();
    if (!currentPassword) {
      setPasswordError("请填写当前密码。");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("新密码至少需要 8 位。");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("新密码不能与当前密码相同。");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("两次输入的新密码不一致。");
      return;
    }
    setPasswordError("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    audit("client.account.password_changed", {});
    notify("密码已更新（Mock）。");
  }

  function submitKyc(event: FormEvent) {
    event.preventDefault();
    if (!realName.trim()) {
      setKycError("请填写真实姓名。");
      return;
    }
    if (idNumber.trim().length < 6) {
      setKycError("证件号码格式不正确（Mock 校验）。");
      return;
    }
    setKycError("");
    setKycSubmitted(true);
    audit("client.account.kyc_resubmitted", { idType });
    notify("实名认证信息已提交，进入 Mock 复核。");
  }

  return (
    <section
      className="account-panel-section"
      aria-labelledby="account-manage-title"
    >
      <div className="account-panel-section__heading">
        <div>
          <p className="account-panel-eyebrow">Account management</p>
          <h2 id="account-manage-title">账号管理</h2>
        </div>
        <StatusBadge status={user.accountStatus} />
      </div>

      <div className="account-panel-subcard">
        <p className="font-bold text-white">修改密码</p>
        <p className="mt-1 text-xs leading-5 text-[#929aa8]">
          建议使用字母、数字与符号组合；演示环境只模拟校验与更新。
        </p>
        <form onSubmit={submitPassword} className="mt-3 space-y-3">
          <label className="block">
            <span className="account-panel-field-label">当前密码</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="••••••••"
              className="client-account-input mt-1.5 w-full"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="account-panel-field-label">新密码</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="至少 8 位"
                className="client-account-input mt-1.5 w-full"
              />
            </label>
            <label className="block">
              <span className="account-panel-field-label">确认新密码</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="再次输入新密码"
                className="client-account-input mt-1.5 w-full"
              />
            </label>
          </div>
          {passwordError ? (
            <p className="text-[11px] font-semibold text-[#ff8d7f]">
              {passwordError}
            </p>
          ) : null}
          <button type="submit" className="client-account-action">
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            保存新密码
          </button>
        </form>
      </div>

      <div className="account-panel-subcard">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-white">实名认证</p>
            <p className="mt-1 text-xs leading-5 text-[#929aa8]">
              当前状态：<StatusBadge status={user.kycStatus} />
            </p>
          </div>
          <BadgeCheck className="h-5 w-5 shrink-0 text-[#8fa4ff]" aria-hidden />
        </div>
        {kycSubmitted ? (
          <div className="account-panel-rule-note mt-3">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
            <p>
              实名认证已重新提交，等待 Mock 人工复核，复核通过后状态将更新。
            </p>
          </div>
        ) : (
          <form onSubmit={submitKyc} className="mt-3 space-y-3">
            <label className="block">
              <span className="account-panel-field-label">真实姓名</span>
              <input
                value={realName}
                onChange={(event) => setRealName(event.target.value)}
                placeholder="与证件一致"
                className="client-account-input mt-1.5 w-full"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="account-panel-field-label">证件类型</span>
                <select
                  value={idType}
                  onChange={(event) => setIdType(event.target.value)}
                  className="client-account-input mt-1.5 w-full"
                >
                  <option>身份证</option>
                  <option>护照</option>
                  <option>驾驶证</option>
                </select>
              </label>
              <label className="block">
                <span className="account-panel-field-label">证件号码</span>
                <input
                  value={idNumber}
                  onChange={(event) => setIdNumber(event.target.value)}
                  placeholder="仅演示，请勿填真实证件"
                  className="client-account-input mt-1.5 w-full"
                />
              </label>
            </div>
            {kycError ? (
              <p className="text-[11px] font-semibold text-[#ff8d7f]">
                {kycError}
              </p>
            ) : null}
            <p className="text-[10px] leading-4 text-[#838d9c]">
              演示环境仅模拟认证流程，不会上传或存储任何真实证件信息。
            </p>
            <button type="submit" className="client-account-action">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
              提交认证
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function WalletManagePanel({
  shared,
  withdrawalItems,
  timeZone,
}: {
  shared: SharedPageProps;
  withdrawalItems: WithdrawalView[];
  timeZone: string;
}) {
  const { user, role, audit, notify } = shared;
  const isFullAccessDemo = role === "super_admin";
  const records = withdrawalItems.filter(
    (item) => isFullAccessDemo || !item.creatorId || item.creatorId === user.id,
  );
  const balanceRecord = balances.find((item) => item.creatorId === user.id);
  const availableBalance =
    balanceRecord?.available ?? (isFullAccessDemo ? 4280 : 0);
  const [withdrawalEnabled, setWithdrawalEnabled] = useState(true);
  const [amount, setAmount] = useState("320");
  const [amountError, setAmountError] = useState("");
  const [sessionRecords, setSessionRecords] = useState<WithdrawalView[]>([]);
  const sessionCounter = useRef(0);

  function submitWithdrawal(event: FormEvent) {
    event.preventDefault();
    const numeric = Number(amount);
    if (!withdrawalEnabled) {
      setAmountError("");
      audit("client.wallet.withdrawal_disabled", { amount });
      notify("提现未开启，请先在提现设置中开启。", "danger");
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setAmountError("请输入有效的提现金额。");
      return;
    }
    if (numeric > availableBalance) {
      setAmountError(`超过可用余额 ${formatMoney(availableBalance)}。`);
      return;
    }
    setAmountError("");
    sessionCounter.current += 1;
    const next: WithdrawalView = {
      id: `withdrawal-session-${sessionCounter.current}`,
      creatorId: user.id,
      amount: numeric,
      network: "Polygon",
      walletAddress: "0x••••••••••••",
      status: "提现审核中",
      requestedAt: new Date().toISOString(),
      txHash: "",
    };
    setSessionRecords((current) => [next, ...current]);
    audit("client.wallet.withdrawal_requested", { amount: numeric });
    notify(`已提交 ${formatMoney(numeric)} 提现申请，进入 Mock 财务复核。`);
  }

  const history = [...sessionRecords, ...records];
  const arrivedTotal = history
    .filter((item) => /到账/.test(item.status))
    .reduce((sum, item) => sum + item.amount, 0);

  return (
    <section
      className="account-panel-section"
      aria-labelledby="account-wallet-title"
    >
      <div className="account-panel-section__heading">
        <div>
          <p className="account-panel-eyebrow">Wallet management</p>
          <h2 id="account-wallet-title">钱包管理</h2>
        </div>
        <span className="account-panel-wallet__network">USDC · Polygon</span>
      </div>

      <div className="account-panel-subcard">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-white">提现设置</p>
            <p className="mt-1 text-xs leading-5 text-[#929aa8]">
              开启后可在可用余额内发起提现申请，提交进入 Mock 财务复核。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={withdrawalEnabled}
            onClick={() => setWithdrawalEnabled((value) => !value)}
            className={`client-account-toggle ${withdrawalEnabled ? "is-on" : ""}`}
          >
            <span aria-hidden />
          </button>
        </div>
        {withdrawalEnabled ? (
          <form onSubmit={submitWithdrawal} className="mt-3 space-y-3">
            <div className="flex items-end gap-2">
              <label className="block min-w-0 flex-1">
                <span className="account-panel-field-label">提现金额</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="client-account-input mt-1.5 w-full"
                />
              </label>
              <button type="submit" className="client-account-action">
                <Wallet className="h-3.5 w-3.5" aria-hidden />
                申请提现
              </button>
            </div>
            <p className="text-[10px] leading-4 text-[#838d9c]">
              可用余额 {formatMoney(availableBalance)} · Mock 手续费约 1.2 USDC
            </p>
            {amountError ? (
              <p className="text-[11px] font-semibold text-[#ff8d7f]">
                {amountError}
              </p>
            ) : null}
          </form>
        ) : (
          <div className="account-panel-rule-note mt-3">
            <Wallet className="h-4 w-4 shrink-0" aria-hidden />
            <p>当前已关闭提现，申请入口已隐藏，账户余额不受影响。</p>
          </div>
        )}
      </div>

      <div className="account-panel-subcard">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-white">历史记录</p>
            <p className="mt-1 text-xs leading-5 text-[#929aa8]">
              展示每次提现的申请金额与已入账金额，共 {history.length} 条。
            </p>
          </div>
          <span className="account-panel-positive">
            {formatMoney(arrivedTotal)} 已到账
          </span>
        </div>
        {history.length ? (
          <div className="client-account-history mt-3">
            {history.map((item) => (
              <div key={item.id} className="client-account-history__row">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#f2f4f7]">
                    提现金额 {formatMoney(item.amount)}
                  </p>
                  <p className="mt-1 text-[10px] text-[#838d9c]">
                    {formatDate(item.requestedAt, timeZone)} · {item.network}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-semibold text-[#9fe3c3]">
                    入账金额{" "}
                    {/到账/.test(item.status)
                      ? formatMoney(item.amount)
                      : "—"}
                  </p>
                  <div className="mt-1 flex justify-end">
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="account-panel-rule-note mt-3">
            <History className="h-4 w-4 shrink-0" aria-hidden />
            <p>暂无提现记录。</p>
          </div>
        )}
      </div>
    </section>
  );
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
}: ClientPortalProps) {
  const creatorItems = useMemo(() => normalizeCreators(creators), []);
  const [taskItems, setTaskItems] = useState(() => normalizeTasks(tasks));
  const [invitationItems, setInvitationItems] = useState(() =>
    normalizeInvitations(invitations),
  );
  const [applicationItems, setApplicationItems] = useState(() =>
    normalizeApplications(applications),
  );
  const submissionItems = useMemo(() => normalizeSubmissions(submissions), []);
  const withdrawalItems = useMemo(() => normalizeWithdrawals(withdrawals, wallets), []);
  const [view, setView] = useState<ClientView>("market");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [personalCenterTab, setPersonalCenterTab] =
    useState<PersonalCenterTab>("account");
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [appealedTaskIds, setAppealedTaskIds] = useState<Set<string>>(
    () =>
      new Set(
        taskItems
          .filter((task) => task.status === "申诉中")
          .map((task) => task.id),
      ),
  );
  const [timeZone, setTimeZone] = useState("Asia/Shanghai");
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "warning" | "danger";
  } | null>(null);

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
      accountStatus: "正常",
      kycStatus: "已通过",
    };
  const currentUser =
    role === "super_admin"
      ? fullAccessDemoUser
      : creatorItems.find((creator) => creator.id === mockFlags.currentCreatorId) ??
        creatorItems.find((creator) => creator.accountStatus === "正常" && creator.stars >= 3) ??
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
      accountStatus: "正常",
      kycStatus: "已通过",
    };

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

  let content: ReactNode;
  switch (view) {
    case "invitations":
      content = (
        <InvitationCenter
          {...shared}
          invitationItems={invitationItems}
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
                  ? { ...task, status: "创作中", assignedTo: creatorId }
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
                  ? { ...task, status: "已分配", assignedTo: "CREATOR-OTHER" }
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
        <MessageCenter
          shared={shared}
          invitationItems={invitationItems}
          applicationItems={applicationItems}
          taskMessages={taskMessages}
          onSendTaskMessage={onSendTaskMessage}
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
          onTabChange={setPersonalCenterTab}
        />
      );
      break;
    default:
      content = (
        <TaskMarket
          {...shared}
          applicationItems={applicationItems}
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
              <span className="client-topbar__timezone hidden rounded-lg border border-[#d6e1dd] bg-white px-3 py-2 text-[11px] font-semibold text-[#60756f] xl:inline-flex">
                {timeZone}
              </span>
              <button
                type="button"
                aria-label="通知"
                onClick={() => setView("messages")}
                className="client-notify-button relative rounded-lg p-2.5 text-[#536e67] transition hover:bg-[#eaf0ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b7667]"
              >
                <Bell className="h-5 w-5" aria-hidden />
                {taskMessages.some((message) => message.sender === "admin") ? (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-[#f8faf9] bg-[#b74b3e]" />
                ) : null}
              </button>
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  className={`client-account-trigger ${
                    accountMenuOpen ? "is-open" : ""
                  }`}
                  aria-label="打开个人中心菜单"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                >
                  {currentUser.name.slice(0, 1)}
                </button>

                {accountMenuOpen ? (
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
                        <small className="mt-1 block truncate">{roleLabel(role)}</small>
                      </span>
                      <span className="client-account-level-badge">
                        LV.{currentUser.stars || 1}
                      </span>
                    </div>

                    <div className="client-account-finance-stats">
                      <div><strong>{currentTaskCount}</strong><span>当前任务</span></div>
                      <div><strong>{currentUser.completed}</strong><span>已完成</span></div>
                      <div><strong>{formatMoney(availableBalance)}</strong><span>钱包余额</span></div>
                      <div><strong>{formatMoney(withdrawnTotal)}</strong><span>已提现</span></div>
                    </div>

                    <div className="client-account-popover__content">
                      <AccountManagePanel shared={shared} />

                      <WalletManagePanel
                        shared={shared}
                        withdrawalItems={withdrawalItems}
                        timeZone={timeZone}
                      />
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
    </div>
  );
}

export default ClientPortal;
