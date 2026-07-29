"use client";

import {
  applications as sharedApplications,
  auditLogs as sharedAuditEvents,
  bills as sharedBills,
  creators as sharedCreators,
  invitations as sharedInvitations,
  riskEvents as sharedRiskEvents,
  submissionVersions as sharedSubmissions,
  tasks as sharedTasks,
  wallets as sharedWallets,
  withdrawals as sharedWithdrawals,
} from "@/lib/mock-data";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  Bell,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  Copy,
  CreditCard,
  Download,
  Eye,
  Archive,
  FileCheck2,
  FileClock,
  FileText,
  Filter,
  Flag,
  Gauge,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LoaderCircle,
  LockKeyhole,
  Menu,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
  UserCog,
  Users,
  WalletCards,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export type AdminRole =
  | "creator"
  | "operations"
  | "content_reviewer"
  | "finance"
  | "risk"
  | "super_admin";

export interface AdminMockFlags {
  paymentOutcome?: "success" | "timeout" | "failed" | "unknown";
  payoutResult?: "success" | "timeout" | "failed" | "unknown";
  chainResult?: "success" | "timeout" | "failed" | "unknown";
  duplicateCallback?: boolean;
  invitationRace?: boolean;
  walletRisk?: "low" | "medium" | "high";
  kycResult?: "passed" | "review" | "failed";
  permissionDenied?: boolean;
  [key: string]: unknown;
}

export interface AdminAuditEvent {
  id: string;
  at: string;
  operator: string;
  role: AdminRole;
  action: string;
  target: string;
  result: "成功" | "拒绝" | "幂等拦截";
  detail?: string;
}

export interface AdminPortalProps {
  role?: AdminRole | string;
  mockFlags?: AdminMockFlags;
  onAudit?: (event: AdminAuditEvent) => void;
  externalAudits?: readonly AdminAuditEvent[];
}

type PageId =
  | "dashboard"
  | "tasks"
  | "users"
  | "settlement"
  | "risk"
  | "permissions";

type TaskManagementTab = "tasks" | "assignment" | "review";

type Permission =
  | "task.write"
  | "candidate.assign"
  | "review.decide"
  | "rating.request"
  | "settlement.pay"
  | "risk.manage"
  | "permission.manage"
  | "audit.export";

type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger" | "purple";
type ToastState = { tone: "success" | "danger" | "info"; title: string; detail?: string };

interface TaskRow {
  id: string;
  title: string;
  summary: string;
  fullBrief: string;
  type: string;
  contentType: string;
  status: string;
  reward: number;
  deadline: string;
  deliveryAt: string;
  applicants: number;
  minStars: number;
  maxRevisions: number;
  format: string;
  assignedTo?: string;
}

interface CreatorRow {
  id: string;
  name: string;
  stars: number;
  completed: number;
  onTimeRate: number;
  firstPassRate: number;
  revisionRate: number;
  accountStatus: string;
  kycStatus: string;
  regionEligible: boolean;
  restrictionReason?: string;
}

interface ApplicationRow {
  id: string;
  taskId: string;
  creatorId: string;
  status: string;
  statement: string;
  appliedAt: string;
}

interface CandidateRow extends CreatorRow {
  applicationId: string;
  taskId: string;
  statement: string;
  appliedAt: string;
}

interface WithdrawalRow {
  id: string;
  creatorId: string;
  amount: number;
  network: string;
  status: string;
  walletMasked: string;
  riskResult: string;
  txHash?: string;
}

interface ReviewForm {
  action: "approve" | "revise" | "reject";
  reason: string;
  category: string;
  deadline: string;
  score: string;
}

interface TaskForm {
  title: string;
  summary: string;
  taskType: string;
  contentType: string;
  fullBrief: string;
  reward: string;
  applicationDeadline: string;
  deliveryAt: string;
  maxRevisions: string;
  minStars: string;
  format: string;
  rightsVersion: string;
  ndaVersion: string;
  assignmentMode: string;
}

const navigation: Array<{
  id: PageId;
  label: string;
  description: string;
  icon: LucideIcon;
  roles: AdminRole[];
}> = [
  {
    id: "dashboard",
    label: "运营看板",
    description: "全局效率与风险",
    icon: LayoutDashboard,
    roles: ["operations", "content_reviewer", "finance", "risk", "super_admin"],
  },
  {
    id: "tasks",
    label: "任务管理",
    description: "创建、分配与内容审核",
    icon: ListChecks,
    roles: ["operations", "content_reviewer", "super_admin"],
  },
  {
    id: "users",
    label: "用户与星级",
    description: "履约档案与审批",
    icon: Users,
    roles: ["risk", "super_admin"],
  },
  {
    id: "settlement",
    label: "结算中心",
    description: "提现复核与模拟链上",
    icon: CircleDollarSign,
    roles: ["finance", "super_admin"],
  },
  {
    id: "risk",
    label: "风控与合规",
    description: "KYC、钱包与访问异常",
    icon: ShieldAlert,
    roles: ["risk", "super_admin"],
  },
  {
    id: "permissions",
    label: "权限与审计",
    description: "矩阵、事件与证据",
    icon: LockKeyhole,
    roles: ["super_admin"],
  },
];

const roleLabels: Record<AdminRole, string> = {
  creator: "创作者",
  operations: "任务运营",
  content_reviewer: "内容审核",
  finance: "财务结算",
  risk: "账号风控",
  super_admin: "超级管理员",
};

const capabilityRoles: Record<Permission, AdminRole[]> = {
  "task.write": ["operations", "super_admin"],
  "candidate.assign": ["operations", "super_admin"],
  "review.decide": ["content_reviewer", "super_admin"],
  "rating.request": ["super_admin"],
  "settlement.pay": ["finance", "super_admin"],
  "risk.manage": ["risk", "super_admin"],
  "permission.manage": ["super_admin"],
  "audit.export": ["super_admin"],
};

const cancellableTaskStatuses = new Set([
  "草稿",
  "待发布审核",
  "邀请中",
  "申请中",
  "待选人",
]);

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold outline-none transition duration-150 focus-visible:ring-2 focus-visible:ring-[#16765b] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";
const buttonStyles = {
  primary: `${buttonBase} bg-[#145c49] text-white shadow-[0_1px_2px_rgba(15,23,42,.16)] hover:bg-[#0f4d3c]`,
  secondary: `${buttonBase} border border-[#d7ddd9] bg-white text-[#26352f] hover:-translate-y-px hover:bg-[#f6f8f7]`,
  quiet: `${buttonBase} px-3 text-[#52615b] hover:bg-[#edf1ef] hover:text-[#1d2e27]`,
  danger: `${buttonBase} bg-[#b42318] text-white hover:bg-[#912018]`,
  warning: `${buttonBase} border border-[#e7c56d] bg-[#fff9e9] text-[#7a4d00] hover:bg-[#fff4d2]`,
};
const inputClass =
  "min-h-11 w-full rounded-xl border border-[#d7ddd9] bg-white px-3.5 text-sm text-[#1c2b25] outline-none transition placeholder:text-[#8b9691] focus:border-[#16765b] focus:ring-2 focus:ring-[#16765b]/15";
const cardClass = "rounded-2xl border border-[#dfe4e1] bg-white shadow-[0_1px_2px_rgba(15,23,42,.035)]";
const ZIP_DELIVERY_FORMAT = "单个 ZIP 压缩包（.zip）";

const fallbackTasks: TaskRow[] = [
  {
    id: "TASK-2407",
    title: "城市味觉纪录片短片",
    summary: "为海外华人餐饮品牌制作 60 秒叙事短片。",
    fullBrief: "完整剧本：以海外华人餐桌记忆为主线，按指定分镜完成创作；品牌名称与人物关系仅限已领取创作者在线查看。",
    type: "视频",
    contentType: "原创题材",
    status: "待选人",
    reward: 860,
    deadline: "2026-08-02T10:00:00Z",
    deliveryAt: "2026-08-10T10:00:00Z",
    applicants: 18,
    minStars: 3,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
  },
  {
    id: "TASK-2398",
    title: "汉字文化动态海报",
    summary: "基于既有脚本完成竖版动态视觉。",
    fullBrief: "完整剧本：依据汉字演变叙事顺序完成竖版动态创作，所有镜头、字幕与声音资产需按清单整理。",
    type: "动效",
    contentType: "剧本二创",
    status: "创作中",
    reward: 520,
    deadline: "2026-07-29T10:00:00Z",
    deliveryAt: "2026-08-05T10:00:00Z",
    applicants: 9,
    minStars: 4,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
    assignedTo: "CR-005",
  },
];

const fallbackCreators: CreatorRow[] = [
  {
    id: "CR-005",
    name: "林知遥",
    stars: 5,
    completed: 48,
    onTimeRate: 98,
    firstPassRate: 88,
    revisionRate: 12,
    accountStatus: "正常",
    kycStatus: "已通过",
    regionEligible: true,
  },
  {
    id: "CR-003",
    name: "周宁",
    stars: 3,
    completed: 17,
    onTimeRate: 92,
    firstPassRate: 71,
    revisionRate: 29,
    accountStatus: "正常",
    kycStatus: "已通过",
    regionEligible: true,
  },
  {
    id: "CR-001",
    name: "陈一",
    stars: 1,
    completed: 3,
    onTimeRate: 67,
    firstPassRate: 50,
    revisionRate: 50,
    accountStatus: "限制提现",
    kycStatus: "人工复核",
    regionEligible: true,
  },
];

const fallbackWithdrawals: WithdrawalRow[] = [
  {
    id: "WD-1084",
    creatorId: "CR-005",
    amount: 1260,
    network: "Polygon (Mock)",
    status: "提现审核中",
    walletMasked: "0x91a7••••2F8c",
    riskResult: "低风险",
  },
  {
    id: "WD-1081",
    creatorId: "CR-003",
    amount: 760,
    network: "Base (Mock)",
    status: "风险冻结",
    walletMasked: "0x77c2••••91B0",
    riskResult: "高风险",
  },
];

const initialTaskForm: TaskForm = {
  title: "",
  summary: "",
  taskType: "视频设计",
  contentType: "原创题材",
  fullBrief: "",
  reward: "680",
  applicationDeadline: "2026-08-04T18:00",
  deliveryAt: "2026-08-12T18:00",
  maxRevisions: "2",
  minStars: "3",
  format: ZIP_DELIVERY_FORMAT,
  rightsVersion: "权利转让条款 v2.3",
  ndaVersion: "保密协议 v3.1",
  assignmentMode: "公开申请后运营选人",
};

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function normalizeRole(role?: string): AdminRole {
  const normalized = (role ?? "operations").toLowerCase();
  if (normalized.includes("super") || normalized.includes("超级")) return "super_admin";
  if (normalized.includes("review") || normalized.includes("审核")) return "content_reviewer";
  if (normalized.includes("finance") || normalized.includes("财务")) return "finance";
  if (normalized.includes("risk") || normalized.includes("风控")) return "risk";
  if (normalized.includes("operation") || normalized.includes("operator") || normalized.includes("运营")) {
    return "operations";
  }
  return "creator";
}

function readString(record: Record<string, unknown>, key: string, fallback = "") {
  const value = record[key];
  return typeof value === "string" ? value : fallback;
}

function readNumber(record: Record<string, unknown>, key: string, fallback = 0) {
  const value = record[key];
  return typeof value === "number" ? value : fallback;
}

function readRecord(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function normalizeStatus(status: string) {
  const dictionary: Record<string, string> = {
    draft: "草稿",
    pending_publish_review: "待发布审核",
    pending_review: "待发布审核",
    inviting: "邀请中",
    accepting_applications: "申请中",
    applying: "申请中",
    pending_selection: "待选人",
    selecting: "待选人",
    assigned: "已分配",
    in_progress: "创作中",
    creating: "创作中",
    submitted: "已提交",
    under_review: "审核中",
    reviewing: "审核中",
    revision: "返修中",
    approved: "已通过",
    failed: "失败",
    cancelled: "已取消",
    appealing: "申诉中",
    appeal: "申诉中",
    completed: "已完成",
    review: "提现审核中",
    pending: "提现审核中",
    risk_frozen: "风险冻结",
    risk_hold: "风险冻结",
    on_chain: "链上处理中",
    processing: "链上处理中",
    arrived: "已到账",
    paid: "已到账",
    failed_pending: "失败待处理",
    exception: "失败待处理",
    unverified: "未验证",
    normal: "正常",
    orders_restricted: "限制接单",
    withdrawals_restricted: "限制提现",
    manual_review: "人工复核",
    frozen: "冻结",
    closed: "注销",
    not_started: "未验证",
    passed: "已通过",
    low: "低风险",
    medium: "中风险",
    high: "高风险",
    blocked: "高风险",
  };
  return dictionary[status] ?? status;
}

function normalizeKycStatus(status: string) {
  const dictionary: Record<string, string> = {
    not_started: "未验证",
    pending: "待验证",
    passed: "已通过",
    failed: "未通过",
    manual_review: "人工复核",
  };
  return dictionary[status] ?? status;
}

function normalizeTaskType(value: string) {
  const types: Record<string, string> = {
    short_video: "视频设计",
    key_visual: "主视觉",
    storyboard: "分镜设计",
    brand_identity: "品牌视觉",
  };
  return types[value] ?? value;
}

function normalizePercent(value: number) {
  if (value <= 1 && value > 0) return Math.round(value * 100);
  return Math.round(value);
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 2,
  }).format(value)} USDC`;
}

function formatDate(value?: string, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

function formatUtcDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function getStatusTone(status: string): BadgeTone {
  if (/失败|拒绝|冻结|高风险|取消|受限/.test(status)) return "danger";
  if (/待|返修|邀请|超时|未知|复核/.test(status)) return "warning";
  if (/完成|通过|到账|正常|成功|已分配/.test(status)) return "success";
  if (/创作|审核|提交|处理中/.test(status)) return "info";
  return "neutral";
}

function Badge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: "border-[#dfe4e1] bg-[#f5f7f6] text-[#53605b]",
    info: "border-[#b9d8ea] bg-[#edf7fc] text-[#176383]",
    success: "border-[#b9ddce] bg-[#edf8f3] text-[#176548]",
    warning: "border-[#efd999] bg-[#fff8e6] text-[#7a5108]",
    danger: "border-[#efc1bd] bg-[#fff1f0] text-[#a22a22]",
    purple: "border-[#d8c9ec] bg-[#f7f1fc] text-[#694494]",
  };
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5",
        tones[tone],
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#187158]">
            {eyebrow}
          </p>
        )}
        <h2 className="text-xl font-bold tracking-[-0.025em] text-[#17231e]">{title}</h2>
        {description && <p className="mt-1 max-w-3xl text-sm leading-6 text-[#68746f]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone?: "default" | "warning" | "danger";
}) {
  return (
    <article className={cn(cardClass, "min-w-0 p-4 sm:p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-xl",
            tone === "danger"
              ? "bg-[#fff0ee] text-[#b42318]"
              : tone === "warning"
                ? "bg-[#fff6dc] text-[#8b5b09]"
                : "bg-[#eaf4f0] text-[#17664f]",
          )}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </div>
        <Badge tone="neutral">MOCK</Badge>
      </div>
      <p className="mt-4 text-[13px] font-medium text-[#6a7671]">{label}</p>
      <p className="mt-1 text-[28px] font-bold tracking-[-0.04em] text-[#17231e]">{value}</p>
      <p className="mt-1 text-xs text-[#75817c]">{detail}</p>
    </article>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-[#3e4d47]">
        {label}
        {required && <span className="text-[#b42318]">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-5 text-[#7a8681]">{hint}</span>}
    </label>
  );
}

function Modal({
  open,
  title,
  description,
  width = "max-w-xl",
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  description?: string;
  width?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0f1a16]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-dialog-title"
        className={cn(
          "flex max-h-[92vh] w-full flex-col rounded-t-3xl border border-[#d9dfdb] bg-white shadow-[0_24px_80px_rgba(8,20,15,.24)] sm:rounded-2xl",
          width,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#e5e9e7] px-5 py-4 sm:px-6">
          <div>
            <h2 id="admin-dialog-title" className="text-lg font-bold tracking-[-0.02em] text-[#17231e]">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm leading-5 text-[#6c7873]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#617069] outline-none hover:bg-[#f0f3f1] focus-visible:ring-2 focus-visible:ring-[#16765b]"
            aria-label="关闭弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <footer className="border-t border-[#e5e9e7] px-5 py-4 sm:px-6">{footer}</footer>}
      </section>
    </div>
  );
}

function Unauthorized({
  page,
  role,
  onAttempt,
}: {
  page: string;
  role: AdminRole;
  onAttempt: () => void;
}) {
  return (
    <div className={cn(cardClass, "flex min-h-[520px] items-center justify-center p-6 text-center")}>
      <div className="max-w-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0ee] text-[#b42318]">
          <LockKeyhole className="h-6 w-6" aria-hidden="true" />
        </div>
        <Badge tone="danger">
          <ShieldAlert className="h-3.5 w-3.5" />
          RBAC 已拦截
        </Badge>
        <h2 className="mt-4 text-xl font-bold text-[#17231e]">当前角色无权访问「{page}」</h2>
        <p className="mt-2 text-sm leading-6 text-[#6b7772]">
          {roleLabels[role]}未获得此资源的查看或操作权限。切换演示角色后可查看页面；本次拒绝会写入审计日志。
        </p>
        <button type="button" className={cn(buttonStyles.secondary, "mt-5")} onClick={onAttempt}>
          <Flag className="h-4 w-4" />
          记录一次越权演示
        </button>
      </div>
    </div>
  );
}

export function AdminPortal({
  role: roleProp = "operations",
  mockFlags = {},
  onAudit,
  externalAudits = [],
}: AdminPortalProps) {
  const role = normalizeRole(roleProp);
  const userTimeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai";
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [liveAudits, setLiveAudits] = useState<AdminAuditEvent[]>([]);
  const nextAuditId = useRef(externalAudits.length + 1);

  const sourceTasks = sharedTasks as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceBills = sharedBills as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceCreators = sharedCreators as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceApplications = sharedApplications as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceWithdrawals = sharedWithdrawals as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceWallets = sharedWallets as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceRiskEvents = sharedRiskEvents as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceSubmissions = sharedSubmissions as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceInvitations = sharedInvitations as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceAudits = sharedAuditEvents as unknown as ReadonlyArray<Record<string, unknown>>;

  const normalizedTasks = useMemo<TaskRow[]>(() => {
    if (!sourceTasks.length) return fallbackTasks;
    return sourceTasks.map((task, index) => ({
      id: readString(task, "id", `TASK-${2400 + index}`),
      title: readString(task, "title", "未命名任务"),
      summary: readString(task, "summary", readString(task, "publicSummary", "暂无公开摘要")),
      fullBrief: readString(
        task,
        "fullBrief",
        readString(task, "fullScript", "完整剧本由运营录入，仅向已领取且权限有效的创作者开放。"),
      ),
      type: normalizeTaskType(readString(task, "type", readString(task, "taskType", "视觉设计"))),
      contentType:
        readString(task, "contentType", readString(task, "category")) === "adaptation"
          ? "剧本二创"
          : "原创题材",
      status: normalizeStatus(readString(task, "status", "草稿")),
      reward: readNumber(task, "reward", readNumber(readRecord(task, "reward"), "amount", 0)),
      deadline: readString(task, "deadline", readString(task, "applicationDeadline")),
      deliveryAt: readString(task, "deliveryAt", readString(task, "deliveryDeadline")),
      applicants: readNumber(task, "applicants", readNumber(task, "applicationCount", 0)),
      minStars: readNumber(task, "minStars", readNumber(task, "minimumRating", 0)),
      maxRevisions: readNumber(task, "maxRevisions", 2),
      format: ZIP_DELIVERY_FORMAT,
      assignedTo: readString(task, "assignedTo", readString(task, "assignedCreatorId")) || undefined,
    }));
  }, [sourceTasks]);

  const normalizedCreators = useMemo<CreatorRow[]>(() => {
    if (!sourceCreators.length) return fallbackCreators;
    return sourceCreators.map((creator, index) => {
      const performance = readRecord(creator, "performance");
      return {
        id: readString(creator, "id", `CR-${String(index + 1).padStart(3, "0")}`),
        name: readString(creator, "name", readString(creator, "displayName", `创作者 ${index + 1}`)),
        stars: readNumber(creator, "stars", readNumber(creator, "rating", 0)),
        completed: readNumber(creator, "completed", readNumber(performance, "completed", 0)),
        onTimeRate: normalizePercent(
          readNumber(creator, "onTimeRate", readNumber(performance, "onTimeRate", 0)),
        ),
        firstPassRate: normalizePercent(
          readNumber(creator, "firstPassRate", readNumber(performance, "firstPassRate", 0)),
        ),
        revisionRate: normalizePercent(
          readNumber(creator, "revisionRate", readNumber(performance, "revisionRate", 0)),
        ),
        accountStatus: normalizeStatus(readString(creator, "accountStatus", "正常")),
        kycStatus: normalizeKycStatus(readString(creator, "kycStatus", "未验证")),
        regionEligible:
          typeof creator.regionEligible === "boolean" ? creator.regionEligible : true,
        restrictionReason: readString(creator, "restrictionReason") || undefined,
      };
    });
  }, [sourceCreators]);

  const normalizedApplications = useMemo<ApplicationRow[]>(
    () =>
      sourceApplications.map((application, index) => ({
        id: readString(application, "id", `APPLICATION-${index + 1}`),
        taskId: readString(application, "taskId"),
        creatorId: readString(application, "creatorId"),
        status: readString(application, "status"),
        statement: readString(application, "statement", "未填写申请说明"),
        appliedAt: readString(application, "appliedAt"),
      })),
    [sourceApplications],
  );

  const normalizedWithdrawals = useMemo<WithdrawalRow[]>(() => {
    if (!sourceWithdrawals.length) return fallbackWithdrawals;
    return sourceWithdrawals.map((withdrawal, index) => {
      const amount = readRecord(withdrawal, "amount");
      const compliance = readRecord(withdrawal, "compliance");
      const walletId = readString(withdrawal, "walletId", `wallet-${index + 1}`);
      const wallet = sourceWallets.find((item) => readString(item, "id") === walletId);
      return {
        id: readString(withdrawal, "id", `WD-${1080 + index}`),
        creatorId: readString(withdrawal, "creatorId", "—"),
        amount: readNumber(withdrawal, "amount", readNumber(amount, "amount", 0)),
        network: readString(
          withdrawal,
          "network",
          wallet ? `${readString(wallet, "network", "Mock Network")} (Mock)` : "Mock Network",
        ),
        status: normalizeStatus(readString(withdrawal, "status", "提现审核中")),
        walletMasked: readString(
          withdrawal,
          "walletMasked",
          wallet
            ? readString(wallet, "maskedAddress", `${walletId.slice(0, 10)}••••${walletId.slice(-4)}`)
            : `${walletId.slice(0, 10)}••••${walletId.slice(-4)}`,
        ),
        riskResult: normalizeStatus(
          readString(
            withdrawal,
            "riskResult",
            readString(compliance, "walletRisk", wallet ? readString(wallet, "riskLevel", "low") : "low"),
          ),
        ),
        txHash:
          readString(withdrawal, "txHash", readString(withdrawal, "transactionHash")) || undefined,
      };
    });
  }, [sourceWallets, sourceWithdrawals]);

  const [taskRows, setTaskRows] = useState<TaskRow[]>(normalizedTasks);
  const [taskManagementTab, setTaskManagementTab] = useState<TaskManagementTab>("tasks");
  const [taskQuery, setTaskQuery] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("全部状态");
  const [taskPage, setTaskPage] = useState(1);
  const [taskDialog, setTaskDialog] = useState<"form" | "preview" | null>(null);
  const [taskForm, setTaskForm] = useState<TaskForm>(initialTaskForm);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [cancelTaskId, setCancelTaskId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [taskFormError, setTaskFormError] = useState("");
  const [taskPublishAcknowledged, setTaskPublishAcknowledged] = useState(false);

  const [candidateTab, setCandidateTab] = useState<"applicants" | "invites">("applicants");
  const [inviteSelection, setInviteSelection] = useState<string[]>([]);
  const [inviteSent, setInviteSent] = useState(false);
  const [inviteWinner, setInviteWinner] = useState<string | null>(null);
  const [candidateConfirm, setCandidateConfirm] = useState<CandidateRow | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string | null>(null);

  const [reviewAction, setReviewAction] = useState<ReviewForm["action"] | null>(null);
  const [reviewForm, setReviewForm] = useState<ReviewForm>({
    action: "approve",
    reason: "",
    category: "",
    deadline: "",
    score: "4.5",
  });
  const [reviewError, setReviewError] = useState("");
  const [reviewOutcome, setReviewOutcome] = useState("待审核");

  const [selectedCreatorId, setSelectedCreatorId] = useState(normalizedCreators[0]?.id ?? "");
  const [ratingModal, setRatingModal] = useState(false);
  const [ratingValue, setRatingValue] = useState("4");
  const [ratingReason, setRatingReason] = useState("");
  const [ratingRequest, setRatingRequest] = useState<{
    creatorId: string;
    before: number;
    after: number;
    reason: string;
  } | null>(null);

  const [paymentRequest, setPaymentRequest] = useState<WithdrawalRow | null>(null);
  const [paymentAcknowledged, setPaymentAcknowledged] = useState(false);
  const [payoutStates, setPayoutStates] = useState<Record<string, string>>({});
  const [payoutBusy, setPayoutBusy] = useState<string | null>(null);

  const [riskAction, setRiskAction] = useState<{
    creator: CreatorRow;
    action: "冻结接单" | "冻结提现" | "冻结账号" | "解除限制";
  } | null>(null);
  const [riskReason, setRiskReason] = useState("");
  const [riskRestrictions, setRiskRestrictions] = useState<Record<string, string>>({});

  const [auditQuery, setAuditQuery] = useState("");
  const [auditType, setAuditType] = useState("全部事件");
  const [auditOperator, setAuditOperator] = useState("全部人员");
  const [auditTimeRange, setAuditTimeRange] = useState("全部时间");
  const [showAuditUtc, setShowAuditUtc] = useState(false);
  const [exportModal, setExportModal] = useState(false);
  const [exportAcknowledged, setExportAcknowledged] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const recordAudit = (
    action: string,
    target: string,
    result: AdminAuditEvent["result"] = "成功",
    detail?: string,
  ) => {
    const event: AdminAuditEvent = {
      id: `AUD-LIVE-${String(nextAuditId.current++).padStart(3, "0")}`,
      at: "2026-07-28T16:00:00+08:00",
      operator: `DEMO-${roleLabels[role]}`,
      role,
      action,
      target,
      result,
      detail,
    };
    setLiveAudits((current) => [event, ...current]);
    onAudit?.(event);
  };

  const hasPermission = (permission: Permission) =>
    capabilityRoles[permission].includes(role) && mockFlags.permissionDenied !== true;

  const deny = (action: string, target: string, detail = "RBAC policy denied") => {
    setToast({
      tone: "danger",
      title: "越权操作已拒绝",
      detail:
        mockFlags.permissionDenied === true
          ? `“${action}”已被开发者面板的 Mock 越权策略拒绝，事件已记录。`
          : `${roleLabels[role]}没有执行“${action}”的权限，事件已记录。`,
    });
    recordAudit(action, target, "拒绝", detail);
  };

  const attempt = (permission: Permission, action: string, target: string, callback: () => void) => {
    if (!hasPermission(permission)) {
      deny(
        action,
        target,
        mockFlags.permissionDenied === true ? "MOCK_FORCED_PERMISSION_DENIED" : "RBAC policy denied",
      );
      return;
    }
    callback();
  };

  const pageMeta = navigation.find((item) => item.id === activePage) ?? navigation[0];
  const pageAllowed = pageMeta.roles.includes(role);
  const selectedCreator =
    normalizedCreators.find((creator) => creator.id === selectedCreatorId) ?? normalizedCreators[0];

  const candidateEligibilityReasons = (creator: CreatorRow, task: TaskRow) => {
    const reasons: string[] = [];
    if (task.status !== "待选人") reasons.push(`任务状态为${task.status}`);
    if (task.assignedTo) reasons.push("任务已有执行者");
    if (/冻结|注销/.test(creator.accountStatus)) reasons.push(`账号${creator.accountStatus}`);
    if (/限制接单|未验证/.test(creator.accountStatus)) reasons.push(`账号${creator.accountStatus}`);
    if (creator.kycStatus !== "已通过") reasons.push(`KYC ${creator.kycStatus}`);
    if (!creator.regionEligible || mockFlags.region === "restricted") reasons.push("所在地区受限");
    if (creator.stars < task.minStars) {
      reasons.push(`星级不足（需 ${task.minStars} 星）`);
    }
    if (/冻结接单|冻结账号/.test(riskRestrictions[creator.id] ?? "")) {
      reasons.push(`当前风控处置：${riskRestrictions[creator.id]}`);
    }
    if (mockFlags.kycResult && mockFlags.kycResult !== "passed") {
      reasons.push(mockFlags.kycResult === "review" ? "Mock KYC 人工复核" : "Mock KYC 未通过");
    }
    return [...new Set(reasons)];
  };

  const showPage = () => {
    if (!pageAllowed) {
      return (
        <Unauthorized
          page={pageMeta.label}
          role={role}
          onAttempt={() => deny(`访问${pageMeta.label}`, `PAGE:${activePage}`)}
        />
      );
    }

    switch (activePage) {
      case "dashboard":
        return renderDashboard();
      case "tasks":
        return renderTaskManagement();
      case "users":
        return renderUsers();
      case "settlement":
        return renderSettlement();
      case "risk":
        return renderRisk();
      case "permissions":
        return renderPermissions();
      default:
        return null;
    }
  };

  function renderDashboard() {
    const publishedTasks = taskRows.filter(
      (task) => !["草稿", "待发布审核", "已取消"].includes(task.status),
    );
    const productionStatuses = new Set(["已分配", "创作中", "返修中"]);
    const reviewStatuses = new Set(["已提交", "审核中"]);
    const activeStatuses = new Set([
      "邀请中",
      "申请中",
      "待选人",
      "已分配",
      "创作中",
      "已提交",
      "审核中",
      "返修中",
      "申诉中",
    ]);
    const productionTasks = taskRows.filter((task) => productionStatuses.has(task.status));
    const pendingReviewTasks = taskRows.filter((task) => reviewStatuses.has(task.status));
    const activeTasks = taskRows.filter((task) => activeStatuses.has(task.status)).slice(0, 6);
    const pendingSettlementAmount = sourceBills.reduce((sum, bill) => {
      const status = readString(bill, "status");
      if (["arrived", "not_generated"].includes(status)) return sum;
      return sum + readNumber(readRecord(bill, "amount"), "amount", readNumber(bill, "amount", 0));
    }, 0);
    const settledAmount = normalizedWithdrawals
      .filter((withdrawal) => withdrawal.status === "已到账")
      .reduce((sum, withdrawal) => sum + withdrawal.amount, 0);
    const creatorsWithHistory = normalizedCreators.filter((creator) => creator.completed > 0);
    const average = (values: number[]) =>
      values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
    const onTimeRate = average(creatorsWithHistory.map((creator) => creator.onTimeRate));
    const firstPassRate = average(creatorsWithHistory.map((creator) => creator.firstPassRate));
    const revisionRate = average(creatorsWithHistory.map((creator) => creator.revisionRate));
    const completedTasks = publishedTasks.filter((task) => ["已完成", "已通过"].includes(task.status)).length;
    const failedTasks = publishedTasks.filter((task) => task.status === "失败").length;
    const completionRate =
      completedTasks + failedTasks > 0
        ? Math.round((completedTasks / (completedTasks + failedTasks)) * 100)
        : 0;
    const qualityScore = Math.round(
      onTimeRate * 0.4 + firstPassRate * 0.4 + (100 - revisionRate) * 0.2,
    );
    const creatorName = (creatorId?: string) =>
      normalizedCreators.find((creator) => creator.id === creatorId)?.name ??
      (creatorId ? creatorId : "待分配");

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Global operations"
          title="运营看板"
          description="聚焦任务规模、制作与审核进度、结算金额和履约质量。所有数值均为本地 Mock 数据。"
          action={
            <button
              type="button"
              className={buttonStyles.secondary}
              onClick={() =>
                setToast({ tone: "info", title: "Mock 指标已刷新", detail: "未请求任何生产数据源。" })
              }
            >
              <RefreshCcw className="h-4 w-4" />
              刷新指标
            </button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            label="已发布任务"
            value={String(publishedTasks.length)}
            detail={`全部任务 ${taskRows.length} 项`}
            icon={FileCheck2}
          />
          <MetricCard
            label="正在制作"
            value={String(productionTasks.length)}
            detail="含已分配、创作与返修"
            icon={Pencil}
          />
          <MetricCard
            label="待审核任务"
            value={String(pendingReviewTasks.length)}
            detail="含已提交与审核中"
            icon={ClipboardCheck}
            tone="warning"
          />
          <MetricCard
            label="待结算金额"
            value={formatMoney(pendingSettlementAmount)}
            detail="含待生效与风险冻结"
            icon={WalletCards}
            tone="warning"
          />
          <MetricCard
            label="已结算金额"
            value={formatMoney(settledAmount)}
            detail="以模拟到账记录计"
            icon={CheckCircle2}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.45fr_.55fr]">
          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
              <div>
                <h3 className="font-bold text-[#1b2923]">当前正在进行的任务</h3>
                <p className="mt-0.5 text-xs text-[#75817c]">从邀请、选人到创作、审核与申诉的在途任务</p>
              </div>
              <button
                type="button"
                className={buttonStyles.quiet}
                onClick={() => {
                  setActivePage("tasks");
                  setTaskManagementTab("tasks");
                }}
              >
                进入任务管理
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                  <tr>
                    <th className="px-5 py-3">任务</th>
                    <th className="px-4 py-3">当前阶段</th>
                    <th className="px-4 py-3">执行者</th>
                    <th className="px-4 py-3">交付时间</th>
                    <th className="px-5 py-3 text-right">报酬</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0ee]">
                  {activeTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-[#fafcfb]">
                      <td className="max-w-[260px] px-5 py-4">
                        <button
                          type="button"
                          className="text-left font-semibold text-[#1d2e27] outline-none hover:text-[#14634d] focus-visible:underline"
                          onClick={() => {
                            setActivePage("tasks");
                            setTaskManagementTab(
                              reviewStatuses.has(task.status) ? "review" : "assignment",
                            );
                          }}
                        >
                          {task.title}
                        </button>
                        <p className="mt-1 text-xs text-[#7b8782]">{task.id}</p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={getStatusTone(task.status)} dot>
                          {task.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-[#53615b]">{creatorName(task.assignedTo)}</td>
                      <td className="px-4 py-4 text-[#53615b]">{formatDate(task.deliveryAt, true)}</td>
                      <td className="px-5 py-4 text-right font-semibold text-[#25372f]">
                        {formatMoney(task.reward)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={cn(cardClass, "p-5")}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-[#1b2923]">履约质量</h3>
                <p className="mt-0.5 text-xs text-[#75817c]">近 30 天 · Mock 样本</p>
              </div>
              <Gauge className="h-5 w-5 text-[#2e8068]" />
            </div>
            <div className="mt-6 space-y-5">
              {[
                { label: "任务完成率", value: completionRate, note: "完成 / 终止任务" },
                { label: "按时交付率", value: onTimeRate, note: `${creatorsWithHistory.length} 人样本` },
                { label: "一次通过率", value: firstPassRate, note: "履约历史均值" },
                { label: "综合质量指数", value: qualityScore, note: "规则 v3.2" },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#42514a]">{item.label}</span>
                    <span className="text-[#6d7974]">
                      <strong className="text-[#21322b]">{item.value}%</strong> · {item.note}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#edf1ef]">
                    <div
                      className="h-full rounded-full bg-[#23745c]"
                      style={{ width: `${item.value}%` }}
                      aria-label={`${item.label} ${item.value}%`}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-[#e0e6e3] bg-[#f7f9f8] p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[#43524b]">平均返修率</span>
                <strong className="text-[#24332d]">{revisionRate}%</strong>
              </div>
              <p className="mt-1 text-xs leading-5 text-[#74807b]">
                返修率为反向指标；综合质量指数由按时率、一次通过率与返修率加权计算。
              </p>
            </div>
          </section>
        </div>

        <section className={cn(cardClass, "overflow-hidden")}>
          <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
            <div>
              <h3 className="font-bold text-[#1b2923]">需处置事件</h3>
              <p className="mt-0.5 text-xs text-[#75817c]">跨团队仅展示必要信息，风险阈值不外露</p>
            </div>
            <button type="button" className={buttonStyles.quiet} onClick={() => setActivePage("risk")}>
              查看全部
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid divide-y divide-[#edf0ee] md:grid-cols-3 md:divide-x md:divide-y-0">
            {[
              {
                icon: ShieldAlert,
                title: "高风险钱包待复核",
                detail: "WD-1081 · 提现已自动冻结",
                tone: "danger" as BadgeTone,
              },
              {
                icon: BookOpenCheck,
                title: "异常剧本访问",
                detail: "8 分钟内跨地区访问 3 次",
                tone: "warning" as BadgeTone,
              },
              {
                icon: Clock3,
                title: "审核 SLA 临近",
                detail: "SUB-2041 · 剩余 42 分钟",
                tone: "info" as BadgeTone,
              },
            ].map((event) => {
              const Icon = event.icon;
              return (
                <div key={event.title} className="flex gap-3 p-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f5f3] text-[#50615a]">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#24332d]">{event.title}</p>
                      <Badge tone={event.tone}>MOCK</Badge>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#75817c]">{event.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  function renderTaskManagement() {
    const tabs: Array<{
      id: TaskManagementTab;
      label: string;
      description: string;
      icon: LucideIcon;
    }> = [
      { id: "tasks", label: "任务列表与创建", description: "建档、预览和发布", icon: ListChecks },
      { id: "assignment", label: "分配与选人", description: "任务池申请或定向邀请", icon: UserCheck },
      { id: "review", label: "内容审核", description: "版本、评分和审核结论", icon: ClipboardCheck },
    ];

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Task lifecycle"
          title="任务管理"
          description="在同一工作区完成任务创建、分配方式选择、申请者选定和内容审核；具体操作仍按角色权限隔离。"
          action={
            <Badge tone="neutral">
              <LockKeyhole className="h-3.5 w-3.5" />
              当前角色：{roleLabels[role]}
            </Badge>
          }
        />

        <div
          className="grid gap-2 rounded-2xl border border-[#dfe5e2] bg-[#f7f9f8] p-2 md:grid-cols-3"
          role="tablist"
          aria-label="任务管理流程"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = taskManagementTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`task-management-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`task-management-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTaskManagementTab(tab.id)}
                className={cn(
                  "flex min-h-16 items-center gap-3 rounded-xl px-4 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[#16765b] focus-visible:ring-offset-2",
                  selected
                    ? "border border-[#cbd8d2] bg-white text-[#174f3f] shadow-sm"
                    : "text-[#637069] hover:bg-white/70 hover:text-[#2b3c34]",
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    selected ? "bg-[#e7f3ee] text-[#17634d]" : "bg-[#e9eeeb] text-[#66756e]",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold">{tab.label}</span>
                  <span className="mt-0.5 block text-xs text-[#7a8781]">{tab.description}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          id={`task-management-panel-${taskManagementTab}`}
          role="tabpanel"
          aria-labelledby={`task-management-tab-${taskManagementTab}`}
        >
          {taskManagementTab === "tasks" && renderTaskList()}
          {taskManagementTab === "assignment" && renderCandidates(true)}
          {taskManagementTab === "review" && renderReview(true)}
        </div>
      </div>
    );
  }

  function renderTaskList() {
    const filtered = taskRows.filter((task) => {
      const matchesQuery =
        !taskQuery ||
        task.title.toLowerCase().includes(taskQuery.toLowerCase()) ||
        task.id.toLowerCase().includes(taskQuery.toLowerCase());
      const matchesStatus = taskStatusFilter === "全部状态" || task.status === taskStatusFilter;
      return matchesQuery && matchesStatus;
    });
    const pageRows = filtered.slice((taskPage - 1) * 5, taskPage * 5);
    const pages = Math.max(1, Math.ceil(filtered.length / 5));

    const openCreate = () =>
      attempt("task.write", "创建任务", "TASK:NEW", () => {
        setEditingTaskId(null);
        setTaskForm(initialTaskForm);
        setTaskFormError("");
        setTaskPublishAcknowledged(false);
        setTaskDialog("form");
      });

    const openEdit = (task: TaskRow) =>
      attempt("task.write", "编辑任务", task.id, () => {
        setEditingTaskId(task.id);
        setTaskForm({
          ...initialTaskForm,
          title: task.title,
          summary: task.summary,
          fullBrief: task.fullBrief,
          taskType: task.type,
          contentType: task.contentType,
          reward: String(task.reward),
          minStars: String(task.minStars),
          maxRevisions: String(task.maxRevisions),
          format: ZIP_DELIVERY_FORMAT,
          applicationDeadline: task.deadline.slice(0, 16),
          deliveryAt: task.deliveryAt.slice(0, 16),
        });
        setTaskFormError("");
        setTaskPublishAcknowledged(false);
        setTaskDialog("form");
      });

    const copyTask = (task: TaskRow) =>
      attempt("task.write", "复制任务", task.id, () => {
        const copied: TaskRow = {
          ...task,
          id: `TASK-DEMO-${String(taskRows.length + 1).padStart(3, "0")}`,
          title: `${task.title}（副本）`,
          status: "草稿",
          applicants: 0,
          assignedTo: undefined,
        };
        setTaskRows((current) => [copied, ...current]);
        setToast({ tone: "success", title: "已创建任务副本", detail: "副本保持草稿状态，尚未发布。" });
        recordAudit("复制任务", task.id, "成功", `new=${copied.id}`);
      });

    return (
      <div className="space-y-6">
        <section className={cn(cardClass, "flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between")}>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-[#1d2e27]">任务列表与创建</h2>
              <Badge tone="purple">ZIP-only</Badge>
            </div>
            <p className="mt-1 text-sm leading-6 text-[#6f7b76]">
              创建时可选择公开任务池或定向邀请；所有任务均需录入完整剧本并以单个 ZIP 压缩包交付。
            </p>
          </div>
          <div className="shrink-0">
            <button type="button" className={buttonStyles.primary} onClick={openCreate}>
              {hasPermission("task.write") ? (
                <Plus className="h-4 w-4" />
              ) : (
                <LockKeyhole className="h-4 w-4" />
              )}
              创建任务
            </button>
          </div>
        </section>

        <section className={cn(cardClass, "overflow-hidden")}>
          <div className="flex flex-col gap-3 border-b border-[#e5e9e7] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
              <input
                value={taskQuery}
                onChange={(event) => {
                  setTaskQuery(event.target.value);
                  setTaskPage(1);
                }}
                className={cn(inputClass, "pl-10")}
                placeholder="搜索任务标题或编号"
                aria-label="搜索任务"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={taskStatusFilter}
                onChange={(event) => {
                  setTaskStatusFilter(event.target.value);
                  setTaskPage(1);
                }}
                className={cn(inputClass, "w-auto min-w-36 pr-8")}
                aria-label="筛选任务状态"
              >
                {["全部状态", "草稿", "待选人", "邀请中", "创作中", "返修中", "已完成"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              <button type="button" className={buttonStyles.secondary}>
                <Filter className="h-4 w-4" />
                更多筛选
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                <tr>
                  <th className="px-5 py-3">任务</th>
                  <th className="px-4 py-3">类型</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-4 py-3">报酬</th>
                  <th className="px-4 py-3">申请 / 门槛</th>
                  <th className="px-4 py-3">交付时间</th>
                  <th className="px-5 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ee]">
                {pageRows.map((task) => (
                  <tr key={task.id} className="hover:bg-[#fafcfb]">
                    <td className="max-w-[310px] px-5 py-4">
                      <button
                        type="button"
                        className="block text-left font-semibold text-[#1d2e27] outline-none hover:text-[#14634d] focus-visible:underline"
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setTaskForm({
                            ...initialTaskForm,
                            title: task.title,
                            summary: task.summary,
                            fullBrief: task.fullBrief,
                            taskType: task.type,
                            contentType: task.contentType,
                            reward: String(task.reward),
                            applicationDeadline: task.deadline.slice(0, 16),
                            deliveryAt: task.deliveryAt.slice(0, 16),
                            maxRevisions: String(task.maxRevisions),
                            minStars: String(task.minStars),
                            format: ZIP_DELIVERY_FORMAT,
                          });
                          setTaskPublishAcknowledged(false);
                          setTaskDialog("preview");
                        }}
                      >
                        {task.title}
                      </button>
                      <p className="mt-1 truncate text-xs text-[#7b8782]">
                        {task.id} · {task.summary}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[#53615b]">
                      <p>{task.type}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <Badge tone="purple">{task.contentType}</Badge>
                        <Badge tone="neutral">ZIP-only</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={getStatusTone(task.status)} dot>
                        {task.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 font-semibold text-[#25372f]">{formatMoney(task.reward)}</td>
                    <td className="px-4 py-4 text-[#53615b]">
                      {task.applicants} 人 / {task.minStars || "不限"} 星
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-[#34443d]">{formatDate(task.deliveryAt, true)}</p>
                      <p className="mt-1 text-xs text-[#7b8782]">当地时区</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          className={buttonStyles.quiet}
                          onClick={() => openEdit(task)}
                          aria-label={`编辑 ${task.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                          编辑
                        </button>
                        <button
                          type="button"
                          className={buttonStyles.quiet}
                          onClick={() => copyTask(task)}
                          aria-label={`复制 ${task.title}`}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className={cn(buttonStyles.quiet, "text-[#a32b25] hover:bg-[#fff1ef]")}
                          disabled={!cancellableTaskStatuses.has(task.status)}
                          title={
                            cancellableTaskStatuses.has(task.status)
                              ? "取消任务"
                              : `“${task.status}”状态不可直接取消`
                          }
                          onClick={() =>
                            attempt("task.write", "取消任务", task.id, () => {
                              if (!cancellableTaskStatuses.has(task.status)) {
                                setToast({
                                  tone: "danger",
                                  title: "当前状态不可直接取消",
                                  detail: `任务已处于“${task.status}”，应进入异常处置流程。`,
                                });
                                recordAudit("取消任务", task.id, "拒绝", `STATUS_NOT_CANCELLABLE:${task.status}`);
                                return;
                              }
                              setCancelReason("");
                              setCancelTaskId(task.id);
                            })
                          }
                          aria-label={`取消 ${task.title}`}
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!pageRows.length && (
            <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">
              <Inbox className="h-8 w-8 text-[#9aa49f]" />
              <p className="mt-3 font-semibold text-[#33443c]">没有匹配的任务</p>
              <p className="mt-1 text-sm text-[#7b8782]">调整关键词或筛选条件后重试。</p>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-[#e5e9e7] px-5 py-3">
            <p className="text-xs text-[#77837e]">
              共 {filtered.length} 项 · 第 {taskPage}/{pages} 页
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                className={cn(buttonStyles.secondary, "min-h-9 px-3")}
                disabled={taskPage <= 1}
                onClick={() => setTaskPage((value) => Math.max(1, value - 1))}
                aria-label="上一页"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={cn(buttonStyles.secondary, "min-h-9 px-3")}
                disabled={taskPage >= pages}
                onClick={() => setTaskPage((value) => Math.min(pages, value + 1))}
                aria-label="下一页"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  function renderCandidates(embedded = false) {
    const candidateTask = taskRows.find((task) =>
      normalizedApplications.some(
        (application) => application.taskId === task.id && application.status === "pending",
      ),
    );
    const pendingApplications = candidateTask
      ? normalizedApplications.filter(
          (application) => application.taskId === candidateTask.id && application.status === "pending",
        )
      : [];
    const candidates: CandidateRow[] = pendingApplications.flatMap((application) => {
      const creator = normalizedCreators.find((item) => item.id === application.creatorId);
      return creator
        ? [
            {
              ...creator,
              applicationId: application.id,
              taskId: application.taskId,
              statement: application.statement,
              appliedAt: application.appliedAt,
            },
          ]
        : [];
    });
    const inviteCandidates = normalizedCreators;
    const directedTask =
      taskRows.find((task) => task.status === "邀请中") ??
      taskRows.find((task) => ["草稿", "待发布审核"].includes(task.status)) ??
      taskRows[0];
    const inviteCount = sourceInvitations.length || 3;
    return (
      <div className="space-y-6">
        <section className={cn(cardClass, "flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between")}>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-[#1d2e27]">分配与选人</h2>
              {embedded && <Badge tone="neutral">任务管理内</Badge>}
            </div>
            <p className="mt-1 text-sm leading-6 text-[#6f7b76]">
              公开任务由运营唯一选人；定向邀请使用 Mock 原子锁，首位接受者成功后其余邀请立即失效。
            </p>
          </div>
          <div className="shrink-0">
            <div className="inline-flex rounded-xl border border-[#d8dedb] bg-white p-1">
              <button
                type="button"
                onClick={() => setCandidateTab("applicants")}
                className={cn(
                  "min-h-9 rounded-lg px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#16765b]",
                  candidateTab === "applicants" ? "bg-[#e8f2ee] text-[#125d48]" : "text-[#65716c]",
                )}
              >
                公开申请
              </button>
              <button
                type="button"
                onClick={() => setCandidateTab("invites")}
                className={cn(
                  "min-h-9 rounded-lg px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#16765b]",
                  candidateTab === "invites" ? "bg-[#e8f2ee] text-[#125d48]" : "text-[#65716c]",
                )}
              >
                定向邀请
              </button>
            </div>
          </div>
        </section>

        {candidateTab === "applicants" ? (
          <>
            <section className={cn(cardClass, "p-5")}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf4f0] text-[#17664f]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#1d2e27]">
                        {candidateTask ? `${candidateTask.id} · ${candidateTask.title}` : "暂无待选人的公开任务"}
                      </h3>
                      <Badge tone={selectedAssignee ? "success" : "warning"}>
                        {selectedAssignee ? "已唯一分配" : "待选人"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-[#6f7b76]">
                      {candidateTask
                        ? `公开申请 · 报酬 ${formatMoney(candidateTask.reward)} · 最低 ${candidateTask.minStars} 星 · ${candidates.length} 位有效申请者`
                        : "仅展示 applications 中状态为 pending 的真实 Mock 申请记录"}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-[#dce4e0] bg-[#f7faf8] px-4 py-2.5 text-xs text-[#53625b]">
                  <span className="font-bold text-[#21342b]">唯一约束：</span>
                  {selectedAssignee ? `已锁定 ${selectedAssignee}` : "尚未选定执行者"}
                </div>
              </div>
            </section>

            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[930px] text-left text-sm">
                  <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                    <tr>
                      <th className="px-5 py-3">申请者</th>
                      <th className="px-4 py-3">星级</th>
                      <th className="px-4 py-3">完成量</th>
                      <th className="px-4 py-3">按时率</th>
                      <th className="px-4 py-3">一次通过</th>
                      <th className="px-4 py-3">返修率</th>
                      <th className="px-4 py-3">违规摘要</th>
                      <th className="px-5 py-3 text-right">选人</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0ee]">
                    {candidates.map((creator) => {
                      const isSelected = selectedAssignee === creator.id;
                      const lockedOut = Boolean(selectedAssignee && !isSelected);
                      const eligibilityReasons = candidateTask
                        ? candidateEligibilityReasons(creator, candidateTask)
                        : ["未找到对应任务"];
                      const ineligible = eligibilityReasons.length > 0;
                      return (
                        <tr
                          key={creator.id}
                          className={cn(
                            "transition",
                            isSelected ? "bg-[#edf8f3]" : lockedOut ? "bg-[#fafbfa] opacity-55" : "hover:bg-[#fafcfb]",
                          )}
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e9eeeb] text-xs font-bold text-[#3c5148]">
                                {creator.name.slice(0, 1)}
                              </div>
                              <div>
                                <p className="font-semibold text-[#22332b]">{creator.name}</p>
                                <p className="mt-0.5 text-xs text-[#7b8782]">
                                  {creator.id} · 申请 {formatDate(creator.appliedAt, true)}
                                </p>
                                <p className="mt-1 max-w-xs text-xs leading-5 text-[#64716b]">{creator.statement}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1 font-semibold text-[#403c24]">
                              <Star className="h-4 w-4 fill-[#c9901b] text-[#c9901b]" />
                              {creator.stars || "未评级"}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-[#53615b]">{creator.completed}</td>
                          <td className="px-4 py-4 text-[#53615b]">{creator.onTimeRate}%</td>
                          <td className="px-4 py-4 text-[#53615b]">{creator.firstPassRate}%</td>
                          <td className="px-4 py-4 text-[#53615b]">{creator.revisionRate}%</td>
                          <td className="px-4 py-4">
                            <Badge tone={ineligible ? "danger" : "success"}>
                              {ineligible ? eligibilityReasons.join("；") : "资格校验通过"}
                            </Badge>
                            {creator.restrictionReason && (
                              <p className="mt-1 max-w-52 text-xs leading-5 text-[#8b4a42]">
                                {creator.restrictionReason}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            {isSelected ? (
                              <Badge tone="success">
                                <Check className="h-3.5 w-3.5" />
                                已选定
                              </Badge>
                            ) : (
                              <button
                                type="button"
                                className={cn(buttonStyles.secondary, "min-h-9 px-3")}
                                disabled={lockedOut || ineligible}
                                title={ineligible ? eligibilityReasons.join("；") : undefined}
                                onClick={() =>
                                  attempt("candidate.assign", "选定执行者", creator.id, () =>
                                    setCandidateConfirm(creator),
                                  )
                                }
                              >
                                {hasPermission("candidate.assign") ? (
                                  <UserCheck className="h-4 w-4" />
                                ) : (
                                  <LockKeyhole className="h-4 w-4" />
                                )}
                                选定
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {!candidates.length && (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-sm text-[#6f7b76]">
                          当前任务没有 status=pending 的申请记录，不会从创作者目录补造候选人。
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className={cn(cardClass, "p-5")}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#1d2e27]">
                      {directedTask?.id ?? "TASK-MOCK"} · {directedTask?.title ?? "定向邀请任务"}
                    </h3>
                    <Badge tone={inviteWinner ? "success" : "purple"}>{inviteWinner ? "已锁定" : "邀请中"}</Badge>
                    <Badge tone="neutral">{inviteCount} 条 MOCK 邀请</Badge>
                  </div>
                  <p className="mt-1 text-sm text-[#6f7b76]">
                    邀请过期：8 月 1 日 18:00 · 全部过期后自动进入公开任务池
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonStyles.secondary}
                    disabled={!inviteSent || Boolean(inviteWinner)}
                    onClick={() =>
                      attempt("candidate.assign", "邀请原子锁定", directedTask?.id ?? "TASK-MOCK", () => {
                        const winner = inviteSelection[0] ?? inviteCandidates[0]?.id;
                        if (!winner) return;
                        setInviteWinner(winner);
                        setToast({
                          tone: "success",
                          title: `${winner} 获得任务`,
                          detail: "Mock 原子锁成功，其余邀请已立即失效。",
                        });
                        recordAudit(
                          "邀请原子锁定",
                          directedTask?.id ?? "TASK-MOCK",
                          "成功",
                          `winner=${winner}`,
                        );
                      })
                    }
                  >
                    <Activity className="h-4 w-4" />
                    模拟首位接受
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    disabled={!inviteSelection.length || inviteSent}
                    onClick={() =>
                      attempt("candidate.assign", "批量发送邀请", directedTask?.id ?? "TASK-MOCK", () => {
                        setInviteSent(true);
                        setToast({
                          tone: "success",
                          title: `已发送 ${inviteSelection.length} 条 Mock 邀请`,
                          detail: "未发送真实邮件、短信或站外通知。",
                        });
                        recordAudit(
                          "批量发送邀请",
                          directedTask?.id ?? "TASK-MOCK",
                          "成功",
                          `creators=${inviteSelection.join(",")}`,
                        );
                      })
                    }
                  >
                    <Send className="h-4 w-4" />
                    批量邀请
                  </button>
                </div>
              </div>
              {inviteWinner && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#b9ddce] bg-[#edf8f3] p-4 text-sm">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#176548]" />
                  <div>
                    <p className="font-bold text-[#175a43]">原子锁已生效：{inviteWinner} 首位接受</p>
                    <p className="mt-1 text-[#3d6e5d]">
                      其他 {Math.max(0, inviteSelection.length - 1)} 位创作者的邀请已标记“任务已被其他用户领取”，无法再次接受。
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                    <tr>
                      <th className="w-14 px-5 py-3">
                        <span className="sr-only">选择</span>
                      </th>
                      <th className="px-4 py-3">创作者</th>
                      <th className="px-4 py-3">星级 / 履约</th>
                      <th className="px-4 py-3">KYC</th>
                      <th className="px-4 py-3">邀请状态</th>
                      <th className="px-5 py-3">过期时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0ee]">
                    {inviteCandidates.map((creator) => {
                      const checked = inviteSelection.includes(creator.id);
                      const isWinner = inviteWinner === creator.id;
                      return (
                        <tr key={creator.id} className={cn(isWinner && "bg-[#edf8f3]")}>
                          <td className="px-5 py-4">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={inviteSent}
                              onChange={() =>
                                setInviteSelection((current) =>
                                  checked
                                    ? current.filter((id) => id !== creator.id)
                                    : [...current, creator.id],
                                )
                              }
                              className="h-4 w-4 rounded border-[#bcc7c1] accent-[#16644e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16765b]"
                              aria-label={`选择 ${creator.name}`}
                            />
                          </td>
                          <td className="px-4 py-4">
                            <p className="font-semibold text-[#22332b]">{creator.name}</p>
                            <p className="mt-0.5 text-xs text-[#7b8782]">{creator.id}</p>
                          </td>
                          <td className="px-4 py-4 text-[#53615b]">
                            {creator.stars || "未评级"} 星 · {creator.onTimeRate}% 按时
                          </td>
                          <td className="px-4 py-4">
                            <Badge tone={getStatusTone(creator.kycStatus)}>{creator.kycStatus}</Badge>
                          </td>
                          <td className="px-4 py-4">
                            <Badge
                              tone={
                                isWinner
                                  ? "success"
                                  : inviteWinner && checked
                                    ? "danger"
                                    : inviteSent && checked
                                      ? "warning"
                                      : "neutral"
                              }
                            >
                              {isWinner
                                ? "已接受 · 获得任务"
                                : inviteWinner && checked
                                  ? "已失效"
                                  : inviteSent && checked
                                    ? "待接受"
                                    : "未邀请"}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 text-[#53615b]">8 月 1 日 18:00</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    );
  }

  function renderReview(embedded = false) {
    const submissionCount = sourceSubmissions.length || 3;
    const reviewLocked = reviewOutcome !== "待审核";
    const openReview = (action: ReviewForm["action"]) => {
      if (reviewLocked) {
        setToast({
          tone: "info",
          title: "审核结论已锁定",
          detail: "当前版本已提交结论，不能重复覆盖；新版本提交后才会重新进入待审核。",
        });
        recordAudit(`重复内容审核·${action}`, "SUB-2041", "幂等拦截", `existing=${reviewOutcome}`);
        return;
      }
      attempt("review.decide", `内容审核·${action}`, "SUB-2041", () => {
        setReviewForm({
          action,
          reason: "",
          category: "",
          deadline: action === "revise" ? "2026-08-02T18:00" : "",
          score: action === "approve" ? "4.5" : "",
        });
        setReviewError("");
        setReviewAction(action);
      });
    };

    return (
      <div className="space-y-6">
        <section className={cn(cardClass, "flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between")}>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-[#1d2e27]">内容审核</h2>
              {embedded && <Badge tone="neutral">任务管理内</Badge>}
            </div>
            <p className="mt-1 text-sm leading-6 text-[#6f7b76]">
              对照完整剧本审阅每个 ZIP 作品版本及 Mock 解包清单。审核结论与付款权限严格分离。
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge tone="warning">{submissionCount} 项待处理 · MOCK</Badge>
            <span className="text-xs text-[#718079]">SLA 剩余 42 分钟</span>
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,.6fr)]">
          <div className="space-y-5">
            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="flex flex-col gap-3 border-b border-[#e4e9e6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#1d2e27]">SUB-2041 · 版本 v3</h3>
                    <Badge tone={getStatusTone(reviewOutcome)}>{reviewOutcome}</Badge>
                    <Badge tone="neutral">ZIP 扫描与清单校验通过 · MOCK</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#74807b]">提交人 CR-003 · 8 月 1 日 14:32 · SHA-256 8ac4…91ef</p>
                </div>
                <button
                  type="button"
                  className={buttonStyles.secondary}
                  onClick={() =>
                    setToast({
                      tone: "info",
                      title: "ZIP 解包预览为本地 Mock",
                      detail: "仅展示模拟文件清单，不读取真实压缩包，也不会执行其中任何文件。",
                    })
                  }
                >
                  <Eye className="h-4 w-4" />
                  查看解包清单
                </button>
              </div>
              <div className="bg-[#edf0ee] p-4 sm:p-6">
                <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-[#cdd7d2] bg-white shadow-sm">
                  <div className="flex flex-col gap-4 border-b border-[#e0e6e3] bg-[#26342e] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                        <Archive className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-semibold">SUB-2041-v3.zip</p>
                        <p className="mt-1 text-xs text-white/65">84.6 MB · 单个 ZIP 压缩包 · SHA-256 8ac4…91ef</p>
                      </div>
                    </div>
                    <Badge tone="success">Mock 扫描与解包通过</Badge>
                  </div>
                  <div className="divide-y divide-[#edf1ef]">
                    {[
                      ["final/video.mp4", "最终成片 · 58.2 MB"],
                      ["source/project-files.zip", "创作源文件包 · 24.8 MB"],
                      ["documents/素材授权与字体清单.pdf", "合规说明 · 1.2 MB"],
                      ["documents/提交说明.txt", "版本说明 · 4 KB"],
                    ].map(([path, meta]) => (
                      <div key={path} className="flex items-center gap-3 px-5 py-3.5">
                        <FileText className="h-4 w-4 shrink-0 text-[#648075]" />
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-semibold text-[#2b4037]">{path}</p>
                          <p className="mt-0.5 text-xs text-[#76837d]">{meta}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#e0e6e3] bg-[#f7faf8] px-5 py-3 text-[11px] text-[#68766f]">
                    DEMO ARCHIVE MANIFEST · NOT A REAL FILE · 未执行压缩包内容
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 border-t border-[#e4e9e6] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <p className="text-xs leading-5 text-[#6f7b76]">
                  当前审核人仅能提交内容结论，无法修改钱包、星级或执行付款。
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonStyles.secondary}
                    disabled={reviewLocked}
                    onClick={() => openReview("revise")}
                  >
                    <RefreshCcw className="h-4 w-4" />
                    要求返修
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.warning}
                    disabled={reviewLocked}
                    onClick={() => openReview("reject")}
                  >
                    <XCircle className="h-4 w-4" />
                    拒绝
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    disabled={reviewLocked}
                    onClick={() => openReview("approve")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    审核通过
                  </button>
                </div>
              </div>
            </section>

            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="border-b border-[#e5e9e7] px-5 py-4">
                <h3 className="font-bold text-[#1d2e27]">版本时间线</h3>
              </div>
              <div className="divide-y divide-[#edf0ee]">
                {[
                  { version: "v3", time: "8 月 1 日 14:32", note: "ZIP 包：根据返修意见调整字幕安全区", current: true },
                  { version: "v2", time: "7 月 31 日 09:18", note: "ZIP 包审核返修：品牌露出时间不足", current: false },
                  { version: "v1", time: "7 月 29 日 20:06", note: "首次提交 ZIP，扫描与清单校验通过", current: false },
                ].map((version) => (
                  <div key={version.version} className="flex gap-3 px-5 py-4">
                    <div
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        version.current ? "bg-[#17664f] text-white" : "bg-[#edf1ef] text-[#596760]",
                      )}
                    >
                      {version.version}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#2c3d35]">{version.note}</p>
                        {version.current && <Badge tone="success">当前版本</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-[#7a8681]">{version.time} · 历史版本只读保留</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <section className={cn(cardClass, "p-5")}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1d2e27]">任务要求</h3>
                <Badge tone="info">TASK-2398</Badge>
              </div>
              <dl className="mt-4 space-y-4 text-sm">
                {[
                  ["交付格式", ZIP_DELIVERY_FORMAT],
                  ["ZIP 包内成果", "最终成片、创作源文件、素材与字体授权清单"],
                  ["成片要求", "55–65 秒 · H.264 · 1080 × 1920"],
                  ["最大返修", "2 次（当前 1/2）"],
                  ["权利条款", "权利转让 v2.3"],
                  ["保密条款", "NDA v3.1"],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-xs font-medium text-[#78847f]">{term}</dt>
                    <dd className="mt-1 font-semibold leading-5 text-[#35463e]">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rounded-2xl border border-[#efd999] bg-[#fff9e9] p-5">
              <div className="flex gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8b5b09]" />
                <div>
                  <h3 className="font-bold text-[#65420b]">职责隔离提醒</h3>
                  <p className="mt-1 text-sm leading-6 text-[#795716]">
                    内容审核结论会影响账单生成，但你不能执行付款。付款必须由财务角色独立复核。
                  </p>
                  <button
                    type="button"
                    className={cn(buttonStyles.secondary, "mt-3 border-[#e6cc87] bg-white/70")}
                    onClick={() => deny("模拟执行付款", "WD-1084")}
                  >
                    <LockKeyhole className="h-4 w-4" />
                    演示越权付款
                  </button>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  function renderUsers() {
    if (!selectedCreator) return null;
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Trust profile"
          title="用户与星级管理"
          description="星级由履约指标和规则版本计算。人工调整只能发起审批，不能直接写入结果。"
        />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,.72fr)_minmax(380px,1.28fr)]">
          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="border-b border-[#e5e9e7] p-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
                <input className={cn(inputClass, "pl-10")} placeholder="搜索用户编号或姓名" />
              </div>
            </div>
            <div className="max-h-[620px] divide-y divide-[#edf0ee] overflow-y-auto">
              {normalizedCreators.map((creator) => (
                <button
                  type="button"
                  key={creator.id}
                  onClick={() => setSelectedCreatorId(creator.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-4 text-left outline-none transition hover:bg-[#f7faf8] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16765b]",
                    selectedCreator.id === creator.id && "bg-[#edf6f2]",
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dfe9e4] text-sm font-bold text-[#315347]">
                    {creator.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold text-[#24342d]">{creator.name}</p>
                      <span className="flex items-center gap-0.5 text-xs font-bold text-[#8a6210]">
                        <Star className="h-3.5 w-3.5 fill-[#cc951f] text-[#cc951f]" />
                        {creator.stars || "—"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#7a8681]">{creator.id} · {creator.completed} 项完成</p>
                  </div>
                  <Badge tone={getStatusTone(creator.accountStatus)}>{creator.accountStatus}</Badge>
                </button>
              ))}
            </div>
          </section>

          <div className="space-y-5">
            <section className={cn(cardClass, "p-5")}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e5eee9] text-lg font-bold text-[#264c3e]">
                    {selectedCreator.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-[#1d2e27]">{selectedCreator.name}</h3>
                      <Badge tone={getStatusTone(selectedCreator.accountStatus)}>
                        {selectedCreator.accountStatus}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-[#718079]">
                      {selectedCreator.id} · KYC {selectedCreator.kycStatus}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={buttonStyles.secondary}
                  onClick={() =>
                    attempt("rating.request", "发起星级调整", selectedCreator.id, () => {
                      setRatingValue(String(Math.max(1, selectedCreator.stars || 1)));
                      setRatingReason("");
                      setRatingModal(true);
                    })
                  }
                >
                  {hasPermission("rating.request") ? (
                    <SlidersHorizontal className="h-4 w-4" />
                  ) : (
                    <LockKeyhole className="h-4 w-4" />
                  )}
                  发起星级调整
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
                {[
                  ["当前星级", `${selectedCreator.stars || "未评级"} 星`],
                  ["完成量", `${selectedCreator.completed} 项`],
                  ["按时率", `${selectedCreator.onTimeRate}%`],
                  ["一次通过", `${selectedCreator.firstPassRate}%`],
                  ["返修率", `${selectedCreator.revisionRate}%`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-[#e1e6e3] bg-[#fafcfb] p-3">
                    <p className="text-[11px] font-medium text-[#7a8681]">{label}</p>
                    <p className="mt-1.5 text-base font-bold text-[#26372f]">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            {ratingRequest && ratingRequest.creatorId === selectedCreator.id && (
              <section className="rounded-2xl border border-[#d8c9ec] bg-[#faf6fd] p-5">
                <div className="flex items-start gap-3">
                  <FileClock className="mt-0.5 h-5 w-5 shrink-0 text-[#704b91]" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#50356d]">星级调整审批中</h3>
                      <Badge tone="purple">未生效</Badge>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[#684e7e]">
                      {ratingRequest.before || "未评级"} 星 → {ratingRequest.after} 星 · {ratingRequest.reason}
                    </p>
                    <p className="mt-1 text-xs text-[#806a90]">申请人 DEMO-超级管理员 · 等待独立审批人处理</p>
                  </div>
                </div>
              </section>
            )}

            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
                <div>
                  <h3 className="font-bold text-[#1d2e27]">星级变化与解释</h3>
                  <p className="mt-0.5 text-xs text-[#75817c]">计算规则 v1.7 · 仅展示可理解原因</p>
                </div>
                <Badge tone="neutral">MOCK</Badge>
              </div>
              <div className="divide-y divide-[#edf0ee]">
                {[
                  {
                    time: "2026-07-16",
                    result: "4 → 5 星",
                    reason: "连续 12 项按时交付，质量评分稳定高于 4.6",
                    tone: "success" as BadgeTone,
                  },
                  {
                    time: "2026-05-08",
                    result: "3 → 4 星",
                    reason: "一次通过率提升且无有效违规",
                    tone: "success" as BadgeTone,
                  },
                  {
                    time: "2026-02-19",
                    result: "维持 3 星",
                    reason: "一次逾期已纳入近期履约窗口",
                    tone: "warning" as BadgeTone,
                  },
                ].map((change) => (
                  <div key={change.time} className="grid gap-2 px-5 py-4 sm:grid-cols-[110px_90px_1fr] sm:items-center">
                    <span className="text-xs text-[#7a8681]">{change.time}</span>
                    <Badge tone={change.tone}>{change.result}</Badge>
                    <span className="text-sm text-[#44534c]">{change.reason}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  function renderSettlement() {
    const paymentOutcome =
      mockFlags.paymentOutcome ?? mockFlags.payoutResult ?? mockFlags.chainResult ?? "success";
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Financial settlement"
          title="结算中心"
          description="复核应付、合规结果和提现申请。链上交易仅模拟，重复执行受幂等键保护。"
          action={
            <div className="flex items-center gap-2 rounded-xl border border-[#d8e2dd] bg-white px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#1e7a5d]" />
              <span className="text-xs font-semibold text-[#3b5148]">支付结果：{paymentOutcome.toUpperCase()}</span>
              <Badge tone="neutral">MOCK</Badge>
            </div>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="待生效账单" value="$3,420" detail="申诉期内 4 笔" icon={FileClock} />
          <MetricCard label="可提现余额" value="$12,680" detail="24 位创作者" icon={WalletCards} />
          <MetricCard
            label="提现审核中"
            value={String(normalizedWithdrawals.length || 3)}
            detail="最久等待 2.1 小时"
            icon={Clock3}
            tone="warning"
          />
          <MetricCard label="风险冻结" value="$760" detail="高风险钱包 1 笔" icon={ShieldAlert} tone="danger" />
        </div>

        <section className={cn(cardClass, "overflow-hidden")}>
          <div className="flex flex-col gap-3 border-b border-[#e5e9e7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-bold text-[#1d2e27]">提现申请</h3>
              <p className="mt-0.5 text-xs text-[#75817c]">钱包地址仅显示脱敏值；不接受私钥或助记词</p>
            </div>
            <div className="flex gap-2">
              <select className={cn(inputClass, "w-auto min-w-36")} aria-label="提现状态筛选">
                <option>全部状态</option>
                <option>提现审核中</option>
                <option>风险冻结</option>
                <option>链上处理中</option>
              </select>
              <button type="button" className={buttonStyles.secondary}>
                <Filter className="h-4 w-4" />
                筛选
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                <tr>
                  <th className="px-5 py-3">申请 / 用户</th>
                  <th className="px-4 py-3">网络 / 钱包</th>
                  <th className="px-4 py-3">金额</th>
                  <th className="px-4 py-3">KYC</th>
                  <th className="px-4 py-3">风险结果</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-5 py-3 text-right">财务操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ee]">
                {normalizedWithdrawals.map((withdrawal) => {
                  const state = payoutStates[withdrawal.id] ?? withdrawal.status;
                  const activeRestriction = riskRestrictions[withdrawal.creatorId] ?? "";
                  const restrictionCleared = activeRestriction === "已解除限制";
                  const withdrawalRestricted =
                    /冻结提现|冻结账号/.test(activeRestriction);
                  const highRisk =
                    !restrictionCleared &&
                    (/高风险|冻结|high/i.test(withdrawal.riskResult) ||
                      mockFlags.walletRisk === "high");
                  const riskBlocked = highRisk || withdrawalRestricted;
                  const kycBlocked =
                    Boolean(mockFlags.kycResult) &&
                    mockFlags.kycResult !== "passed";
                  const attempted = Boolean(payoutStates[withdrawal.id]);
                  const alreadyProcessed =
                    /已到账|链上处理中/.test(state) || Boolean(withdrawal.txHash);
                  return (
                    <tr key={withdrawal.id} className="hover:bg-[#fafcfb]">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#26372f]">{withdrawal.id}</p>
                        <p className="mt-1 text-xs text-[#7a8681]">{withdrawal.creatorId}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-[#3d4e46]">{withdrawal.network}</p>
                        <p className="mt-1 font-mono text-xs text-[#6e7a75]">{withdrawal.walletMasked}</p>
                      </td>
                      <td className="px-4 py-4 font-bold text-[#22352c]">{formatMoney(withdrawal.amount)}</td>
                      <td className="px-4 py-4">
                        <Badge
                          tone={
                            mockFlags.kycResult === "failed"
                              ? "danger"
                              : mockFlags.kycResult === "review"
                                ? "warning"
                                : "success"
                          }
                        >
                          {mockFlags.kycResult === "failed"
                            ? "失败 · MOCK"
                            : mockFlags.kycResult === "review"
                              ? "待复核 · MOCK"
                              : "通过 · MOCK"}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={riskBlocked ? "danger" : "success"}>
                          {withdrawalRestricted
                            ? `${activeRestriction} · 拦截`
                            : highRisk
                              ? "高风险 · 拦截"
                              : restrictionCleared
                                ? "人工解除限制 · MOCK"
                                : `${withdrawal.riskResult} · MOCK`}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={getStatusTone(state)} dot>
                          {state}
                        </Badge>
                        {withdrawal.txHash && (
                          <p className="mt-1 font-mono text-[10px] text-[#7a8681]">
                            {withdrawal.txHash.slice(0, 14)}…
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {payoutBusy === withdrawal.id ? (
                          <button type="button" className={cn(buttonStyles.secondary, "min-h-9 px-3")} disabled>
                            <LoaderCircle className="h-4 w-4 animate-spin" />
                            模拟提交中
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={cn(
                              riskBlocked || kycBlocked
                                ? buttonStyles.warning
                                : buttonStyles.primary,
                              "min-h-9 px-3",
                            )}
                            disabled={alreadyProcessed}
                            onClick={() => {
                              if (alreadyProcessed) {
                                recordAudit(
                                  "重复付款请求",
                                  withdrawal.id,
                                  "幂等拦截",
                                  "PERSISTED_WITHDRAWAL_ALREADY_PROCESSED",
                                );
                                return;
                              }
                              if (riskBlocked || kycBlocked) {
                                setToast({
                                  tone: "danger",
                                  title: "付款已被合规策略阻止",
                                  detail: kycBlocked
                                    ? "KYC 尚未通过或仍在人工复核，不能进入模拟付款。"
                                    : withdrawalRestricted
                                      ? `账号当前处置为“${activeRestriction}”，不能执行付款。`
                                      : "该钱包或地区命中高风险 Mock 结果，必须由风控解除限制。",
                                });
                                recordAudit(
                                  "模拟链上付款",
                                  withdrawal.id,
                                  "拒绝",
                                  kycBlocked
                                    ? "KYC_NOT_PASSED"
                                    : withdrawalRestricted
                                      ? "ACCOUNT_WITHDRAWAL_RESTRICTED"
                                      : "HIGH_RISK_WALLET",
                                );
                                return;
                              }
                              attempt("settlement.pay", "模拟链上付款", withdrawal.id, () => {
                                if (attempted) {
                                  setToast({
                                    tone: "info",
                                    title: "重复执行已幂等拦截",
                                    detail: `幂等键 payout:${withdrawal.id} 已存在，不会生成第二笔交易。`,
                                  });
                                  recordAudit("重复付款请求", withdrawal.id, "幂等拦截", "IDEMPOTENCY_KEY_EXISTS");
                                  return;
                                }
                                setPaymentAcknowledged(false);
                                setPaymentRequest(withdrawal);
                              });
                            }}
                          >
                            {alreadyProcessed ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : riskBlocked || kycBlocked ? (
                              <ShieldAlert className="h-4 w-4" />
                            ) : attempted ? (
                              <RefreshCcw className="h-4 w-4" />
                            ) : hasPermission("settlement.pay") ? (
                              <CreditCard className="h-4 w-4" />
                            ) : (
                              <LockKeyhole className="h-4 w-4" />
                            )}
                            {alreadyProcessed
                              ? "已处理 · 禁止重付"
                              : riskBlocked
                                ? "风险冻结"
                                : kycBlocked
                                  ? "KYC 拦截"
                                  : attempted
                                    ? "模拟重复执行"
                                    : "复核并付款"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {(mockFlags.duplicateCallback || Object.keys(payoutStates).length > 0) && (
          <section className="rounded-2xl border border-[#b9ddce] bg-[#edf8f3] p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#176548]" />
              <div>
                <h3 className="font-bold text-[#175a43]">重复回调防护已启用</h3>
                <p className="mt-1 text-sm leading-6 text-[#3e6c5d]">
                  相同提现 ID 与交易哈希的重复 Mock 回调只更新一次状态，不会再次扣减余额或生成付款记录。
                </p>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  function renderRisk() {
    const riskTypeLabels: Record<string, string> = {
      kyc_review: "KYC 信息待复核",
      restricted_region: "地区受限",
      high_risk_wallet: "高风险钱包",
      anomalous_login: "异常登录",
      script_access: "异常剧本访问",
      suspected_leak: "疑似剧本泄密",
      account_frozen: "账号冻结",
      unauthorized_action: "越权操作",
    };
    const riskStatusLabels: Record<string, string> = {
      open: "待处置",
      reviewing: "人工复核",
      resolved: "已解决",
    };
    const centralizedRows = sourceRiskEvents.map((event, index) => ({
      id: readString(event, "id", `RISK-${index + 1}`),
      creatorId: readString(event, "creatorId"),
      title:
        riskTypeLabels[readString(event, "type")] ??
        readString(event, "type", "风险事件"),
      evidence: readString(event, "summary", "Mock 风险证据"),
      severity:
        readString(event, "severity") === "critical"
          ? "高"
          : readString(event, "severity") === "warning"
            ? "中"
            : "低",
      status:
        riskStatusLabels[readString(event, "status")] ??
        readString(event, "status", "待处置"),
    }));
    const restrictedRegionRows = normalizedCreators
      .filter(
        (creator) =>
          !creator.regionEligible &&
          !centralizedRows.some(
            (event) => event.creatorId === creator.id && event.title === "地区受限",
          ),
      )
      .map((creator) => ({
        id: `risk-region-${creator.id}`,
        creatorId: creator.id,
        title: "地区受限",
        evidence: creator.restrictionReason ?? "Mock 地区合规结果不允许接单或提现。",
        severity: "高",
        status: "限制接单",
      }));
    const riskRows = [...centralizedRows, ...restrictedRegionRows];
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Risk & compliance"
          title="风控与合规中心"
          description="处置 KYC、地区、钱包、异常访问和疑似泄密事件。页面不展示内部风控阈值。"
          action={
            <Badge tone="danger">
              <ShieldAlert className="h-3.5 w-3.5" />
              {riskRows.filter((event) => event.status !== "已解决").length} 项需处置 · MOCK
            </Badge>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="KYC 待复核" value="4" detail="其中 1 项已超 24h" icon={UserCog} tone="warning" />
          <MetricCard label="地区受限" value="2" detail="接单与提现已阻止" icon={Flag} tone="danger" />
          <MetricCard label="高风险钱包" value="1" detail="提现已自动冻结" icon={WalletCards} tone="danger" />
          <MetricCard label="异常剧本访问" value="3" detail="2 项等待人工结论" icon={BookOpenCheck} tone="warning" />
        </div>
        <section className={cn(cardClass, "overflow-hidden")}>
          <div className="flex flex-col gap-3 border-b border-[#e5e9e7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-bold text-[#1d2e27]">事件队列</h3>
              <p className="mt-0.5 text-xs text-[#75817c]">操作前必须填写理由，并记录证据与操作者</p>
            </div>
            <div className="flex gap-2">
              <select className={cn(inputClass, "w-auto min-w-32")} aria-label="风险等级">
                <option>全部等级</option>
                <option>高风险</option>
                <option>中风险</option>
              </select>
              <button type="button" className={buttonStyles.secondary}>
                <Filter className="h-4 w-4" />
                筛选
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                <tr>
                  <th className="px-5 py-3">事件</th>
                  <th className="px-4 py-3">账号</th>
                  <th className="px-4 py-3">证据摘要</th>
                  <th className="px-4 py-3">风险</th>
                  <th className="px-4 py-3">当前限制</th>
                  <th className="px-5 py-3 text-right">处置</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ee]">
                {riskRows.map((event) => {
                  const creator = normalizedCreators.find((item) => item.id === event.creatorId);
                  const restriction = riskRestrictions[event.creatorId] ?? event.status;
                  return (
                    <tr key={event.id} className="hover:bg-[#fafcfb]">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#26372f]">{event.title}</p>
                        <p className="mt-1 text-xs text-[#7a8681]">{event.id}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-[#3c4e46]">{creator?.name ?? "系统事件"}</p>
                        <p className="mt-1 text-xs text-[#7a8681]">{event.creatorId || "—"}</p>
                      </td>
                      <td className="max-w-xs px-4 py-4 text-xs leading-5 text-[#5e6c66]">{event.evidence}</td>
                      <td className="px-4 py-4">
                        <Badge tone={event.severity === "高" ? "danger" : "warning"}>{event.severity}风险</Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={getStatusTone(restriction)}>{restriction}</Badge>
                      </td>
                      <td className="px-5 py-4">
                        {creator ? (
                          <div className="flex justify-end gap-1">
                            {(["冻结接单", "冻结提现", "冻结账号", "解除限制"] as const).map((action) => (
                            <button
                              key={action}
                              type="button"
                              className={cn(
                                buttonStyles.quiet,
                                action === "冻结账号" && "text-[#a32b25] hover:bg-[#fff1ef]",
                                action === "解除限制" && "text-[#176548] hover:bg-[#edf8f3]",
                              )}
                              onClick={() =>
                                attempt("risk.manage", action, event.creatorId, () => {
                                  setRiskReason("");
                                  setRiskAction({ creator, action });
                                })
                              }
                            >
                              {action}
                            </button>
                            ))}
                          </div>
                        ) : (
                          <span className="block text-right text-xs text-[#87918d]">仅审计记录</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section className="rounded-2xl border border-[#d8e0dc] bg-[#f5f8f6] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2d6c57]" />
              <div>
                <h3 className="font-bold text-[#263a31]">数据最小化</h3>
                <p className="mt-1 text-sm leading-6 text-[#62716a]">
                  本 Demo 不保存真实证件、制裁筛查数据或钱包风险报告。所有结论均可在开发者面板切换。
                </p>
              </div>
            </div>
            <Badge tone="neutral">NO REAL KYC DATA</Badge>
          </div>
        </section>
      </div>
    );
  }

  function renderPermissions() {
    const auditActionLabels: Record<string, string> = {
      task_published: "任务发布",
      script_viewed: "剧本访问",
      review_decided: "审核结论",
      rating_change_requested: "星级调整",
      wallet_changed: "钱包修改",
      withdrawal_requested: "提现申请",
      withdrawal_submitted: "模拟付款",
      withdrawal_callback: "付款回调",
      account_restricted: "账号限制",
      permission_denied: "越权拒绝",
      sensitive_export: "敏感导出",
    };
    const staticAudits = sourceAudits.map((event, index) => ({
      id: readString(event, "id", `AUD-${1200 + index}`),
      at: readString(
        event,
        "at",
        readString(event, "time", readString(event, "occurredAt", "2026-07-28T08:00:00Z")),
      ),
      operator: readString(
        event,
        "operator",
        readString(event, "actor", readString(event, "actorId", "DEMO-运营 A")),
      ),
      role: readString(event, "role", readString(event, "actorRole", "任务运营")),
      action:
        readString(event, "action") ||
        auditActionLabels[readString(event, "eventType")] ||
        readString(event, "eventType", "任务发布"),
      target:
        readString(event, "target") ||
        readString(event, "entityId") ||
        readString(event, "targetId") ||
        readString(event, "taskId") ||
        readString(event, "creatorId", "—"),
      result: normalizeStatus(readString(event, "result", "成功")),
      detail: readString(
        event,
        "detail",
        readString(event, "summary", readString(event, "reason", "Mock audit evidence")),
      ),
    }));
    const fallbackAudits = [
      {
        id: "AUD-1268",
        at: "2026-07-28T09:42:00Z",
        operator: "DEMO-运营 A",
        role: "任务运营",
        action: "任务发布",
        target: "TASK-2407",
        result: "成功",
        detail: "条款版本 v2.3 / v3.1",
      },
      {
        id: "AUD-1267",
        at: "2026-07-28T09:31:00Z",
        operator: "DEMO-审核 B",
        role: "内容审核",
        action: "模拟执行付款",
        target: "WD-1084",
        result: "拒绝",
        detail: "RBAC policy denied",
      },
      {
        id: "AUD-1262",
        at: "2026-07-28T08:22:00Z",
        operator: "DEMO-财务 A",
        role: "财务结算",
        action: "重复链上回调",
        target: "WD-1079",
        result: "幂等拦截",
        detail: "Callback hash already consumed",
      },
    ];
    const auditRows = [
      ...new Map(
        [
          ...externalAudits,
          ...liveAudits,
          ...(staticAudits.length ? staticAudits : fallbackAudits),
        ].map((event) => [event.id, event] as const),
      ).values(),
    ].filter((event) => {
      const matchesQuery =
        !auditQuery ||
        `${event.action} ${event.target} ${event.detail}`.toLowerCase().includes(auditQuery.toLowerCase());
      const matchesType = auditType === "全部事件" || event.action.includes(auditType);
      const matchesOperator = auditOperator === "全部人员" || event.operator === auditOperator;
      const eventTime = Date.parse(event.at);
      const demoNow = Date.parse("2026-07-29T00:00:00.000Z");
      const ageHours = (demoNow - eventTime) / 3_600_000;
      const matchesTime =
        auditTimeRange === "全部时间" ||
        (auditTimeRange === "最近 24 小时" && ageHours >= 0 && ageHours <= 24) ||
        (auditTimeRange === "最近 7 天" && ageHours >= 0 && ageHours <= 24 * 7);
      return matchesQuery && matchesType && matchesOperator && matchesTime;
    });

    const permissionMatrix = [
      ["任务发布", "管理", "—", "—", "—", "配置"],
      ["申请者选定", "管理", "—", "—", "—", "配置"],
      ["内容审核", "查看", "管理", "查看", "查看", "配置"],
      ["星级调整", "查看", "查看", "—", "查看", "审批"],
      ["模拟付款", "—", "—", "管理", "查看", "配置"],
      ["账号冻结", "—", "—", "—", "管理", "配置"],
      ["敏感导出", "—", "—", "查看", "查看", "二次确认"],
    ];

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Access governance"
          title="权限与审计中心"
          description="角色权限矩阵、敏感操作与不可篡改式 Mock 审计证据。超级管理员操作仍需二次确认。"
          action={
            <button
              type="button"
              className={buttonStyles.secondary}
              onClick={() =>
                attempt("permission.manage", "编辑权限规则", "RBAC:MATRIX", () =>
                  setToast({
                    tone: "info",
                    title: "权限编辑为只读演示",
                    detail: "当前原型不会修改真实身份或访问策略。",
                  }),
                )
              }
            >
              <UserCog className="h-4 w-4" />
              配置角色
            </button>
          }
        />
        <section className={cn(cardClass, "overflow-hidden")}>
          <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
            <div>
              <h3 className="font-bold text-[#1d2e27]">角色与权限矩阵</h3>
              <p className="mt-0.5 text-xs text-[#75817c]">职责隔离基线 · 规则版本 RBAC v2.6</p>
            </div>
            <Badge tone="purple">SUPER ADMIN VIEW</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-xs font-bold text-[#5f6c66]">
                <tr>
                  <th className="px-5 py-3">资源 / 动作</th>
                  {["任务运营", "内容审核", "财务结算", "账号风控", "超级管理员"].map((header) => (
                    <th key={header} className="px-4 py-3 text-center">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ee]">
                {permissionMatrix.map(([resource, ...permissions]) => (
                  <tr key={resource}>
                    <td className="px-5 py-3.5 font-semibold text-[#2a3a33]">{resource}</td>
                    {permissions.map((permission, index) => (
                      <td key={`${resource}-${index}`} className="px-4 py-3.5 text-center">
                        {permission === "—" ? (
                          <span className="text-[#a3aca7]">—</span>
                        ) : (
                          <Badge
                            tone={
                              permission === "管理" || permission === "审批"
                                ? "success"
                                : permission === "二次确认"
                                  ? "warning"
                                  : "neutral"
                            }
                          >
                            {permission === "查看" ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            {permission}
                          </Badge>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={cn(cardClass, "overflow-hidden")}>
          <div className="border-b border-[#e5e9e7] px-5 py-4">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <h3 className="font-bold text-[#1d2e27]">审计日志</h3>
                <p className="mt-0.5 text-xs text-[#75817c]">覆盖发布、剧本访问、审核、调星、钱包与提现事件</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative sm:w-56">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
                  <input
                    value={auditQuery}
                    onChange={(event) => setAuditQuery(event.target.value)}
                    className={cn(inputClass, "pl-10")}
                    placeholder="任务、账号或事件"
                    aria-label="搜索审计日志"
                  />
                </div>
                <select
                  value={auditType}
                  onChange={(event) => setAuditType(event.target.value)}
                  className={cn(inputClass, "w-auto min-w-36")}
                  aria-label="事件类型"
                >
                  {["全部事件", "任务", "审核", "星级", "钱包", "付款", "访问"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
                <select
                  value={auditOperator}
                  onChange={(event) => setAuditOperator(event.target.value)}
                  className={cn(inputClass, "w-auto min-w-36")}
                  aria-label="操作人员"
                >
                  <option>全部人员</option>
                  {[...new Set(auditRows.map((event) => event.operator))].map((operator) => (
                    <option key={operator}>{operator}</option>
                  ))}
                </select>
                <select
                  value={auditTimeRange}
                  onChange={(event) => setAuditTimeRange(event.target.value)}
                  className={cn(inputClass, "w-auto min-w-32")}
                  aria-label="审计时间范围"
                >
                  {["全部时间", "最近 24 小时", "最近 7 天"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className={buttonStyles.secondary}
                  aria-pressed={showAuditUtc}
                  onClick={() => setShowAuditUtc((current) => !current)}
                >
                  <Clock3 className="h-4 w-4" />
                  {showAuditUtc ? "显示本地时间" : "查看 UTC"}
                </button>
                <button
                  type="button"
                  className={buttonStyles.warning}
                  onClick={() =>
                    attempt("audit.export", "敏感审计导出", "AUDIT:EXPORT", () => {
                      setExportAcknowledged(false);
                      setExportModal(true);
                    })
                  }
                >
                  <Download className="h-4 w-4" />
                  敏感导出
                </button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                <tr>
                  <th className="px-5 py-3">时间</th>
                  <th className="px-4 py-3">操作人员 / 角色</th>
                  <th className="px-4 py-3">事件</th>
                  <th className="px-4 py-3">对象</th>
                  <th className="px-4 py-3">结果</th>
                  <th className="px-5 py-3">证据摘要</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ee]">
                {auditRows.slice(0, 12).map((event) => (
                  <tr key={event.id} className="hover:bg-[#fafcfb]">
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-[#64716b]">
                      {showAuditUtc ? formatUtcDate(event.at) : formatDate(event.at, true)}
                      <p className="mt-1 font-mono text-[10px] text-[#8a9590]">
                        {showAuditUtc ? "UTC" : userTimeZone}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#34453d]">{event.operator}</p>
                      <p className="mt-1 text-xs text-[#7a8681]">{event.role}</p>
                    </td>
                    <td className="px-4 py-4 font-semibold text-[#34453d]">{event.action}</td>
                    <td className="px-4 py-4 font-mono text-xs text-[#5f6c66]">{event.target}</td>
                    <td className="px-4 py-4">
                      <Badge tone={getStatusTone(event.result)}>{event.result}</Badge>
                    </td>
                    <td className="max-w-xs px-5 py-4 text-xs leading-5 text-[#64716b]">{event.detail || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  const submitTaskPreview = () => {
    if (!taskForm.title.trim() || !taskForm.summary.trim() || !taskForm.fullBrief.trim()) {
      setTaskFormError("请填写标题、公开摘要与完整剧本后再预览；原创与二创任务都不能省略剧本。");
      return;
    }
    if (new Date(taskForm.applicationDeadline) >= new Date(taskForm.deliveryAt)) {
      setTaskFormError("交付时间必须晚于申请截止时间。");
      return;
    }
    setTaskFormError("");
    setTaskForm((current) => ({ ...current, format: ZIP_DELIVERY_FORMAT }));
    setTaskPublishAcknowledged(false);
    setTaskDialog("preview");
  };

  const publishTask = () => {
    if (!taskForm.fullBrief.trim()) {
      setTaskFormError("发布已拦截：完整剧本为必填内容。");
      setTaskDialog("form");
      return;
    }
    if (!taskPublishAcknowledged) {
      setToast({
        tone: "danger",
        title: "请先完成发布确认",
        detail: "需确认完整剧本已录入，且创作者只提交单个 ZIP 压缩包。",
      });
      return;
    }
    if (!hasPermission("task.write")) {
      deny(
        editingTaskId ? "编辑并提交任务" : "创建并提交任务",
        editingTaskId ?? "TASK:NEW",
        mockFlags.permissionDenied === true
          ? "MOCK_FORCED_PERMISSION_DENIED"
          : "RBAC policy denied after role change",
      );
      setTaskDialog(null);
      return;
    }
    const task: TaskRow = {
      id: editingTaskId ?? `TASK-DEMO-${String(taskRows.length + 1).padStart(3, "0")}`,
      title: taskForm.title,
      summary: taskForm.summary,
      fullBrief: taskForm.fullBrief,
      type: taskForm.taskType,
      contentType: taskForm.contentType,
      status: "待发布审核",
      reward: Number(taskForm.reward),
      deadline: new Date(taskForm.applicationDeadline).toISOString(),
      deliveryAt: new Date(taskForm.deliveryAt).toISOString(),
      applicants: 0,
      minStars: Number(taskForm.minStars),
      maxRevisions: Number(taskForm.maxRevisions),
      format: ZIP_DELIVERY_FORMAT,
    };
    setTaskRows((current) =>
      editingTaskId ? current.map((item) => (item.id === editingTaskId ? task : item)) : [task, ...current],
    );
    setTaskDialog(null);
    setToast({
      tone: "success",
      title: editingTaskId ? "任务更新已提交审核" : "任务已提交发布审核",
      detail: "本地状态已更新，未连接生产发布系统。",
    });
    recordAudit(
      editingTaskId ? "编辑并提交任务" : "创建并提交任务",
      task.id,
      "成功",
      `Mock publish review · SCRIPT_REQUIRED · ${ZIP_DELIVERY_FORMAT}`,
    );
  };

  const submitReview = () => {
    if (!reviewAction) return;
    if (!hasPermission("review.decide")) {
      deny(
        `内容审核·${reviewAction}`,
        "SUB-2041",
        mockFlags.permissionDenied === true
          ? "MOCK_FORCED_PERMISSION_DENIED"
          : "RBAC policy denied after role change",
      );
      setReviewAction(null);
      return;
    }
    if (reviewOutcome !== "待审核") {
      setReviewAction(null);
      setToast({
        tone: "info",
        title: "重复审核已拦截",
        detail: `当前结论为“${reviewOutcome}”，不会覆盖既有版本时间线。`,
      });
      recordAudit(`重复内容审核·${reviewAction}`, "SUB-2041", "幂等拦截", `existing=${reviewOutcome}`);
      return;
    }
    if (reviewAction === "approve" && !reviewForm.score) {
      setReviewError("通过时必须填写质量评分。");
      return;
    }
    if (reviewAction === "revise" && (!reviewForm.reason.trim() || !reviewForm.deadline)) {
      setReviewError("返修必须填写具体原因和新的截止时间。");
      return;
    }
    if (reviewAction === "reject" && (!reviewForm.category || !reviewForm.reason.trim())) {
      setReviewError("拒绝必须选择结构化原因并补充说明。");
      return;
    }
    const labels = { approve: "已通过", revise: "返修中", reject: "已拒绝" };
    setReviewOutcome(labels[reviewAction]);
    setReviewAction(null);
    setToast({
      tone: reviewAction === "approve" ? "success" : "info",
      title: `审核结论：${labels[reviewAction]}`,
      detail:
        reviewAction === "approve"
          ? "已生成待生效 Mock 账单，申诉期结束前不可提现。"
          : "已保存结构化原因与审核时间线。",
    });
    recordAudit(`内容审核·${labels[reviewAction]}`, "SUB-2041", "成功", reviewForm.reason || `score=${reviewForm.score}`);
  };

  const confirmPayment = () => {
    if (!paymentRequest || !paymentAcknowledged) return;
    const request = paymentRequest;
    if (!hasPermission("settlement.pay")) {
      deny(
        "财务复核并模拟付款",
        request.id,
        mockFlags.permissionDenied === true
          ? "MOCK_FORCED_PERMISSION_DENIED"
          : "RBAC policy denied after role change",
      );
      setPaymentRequest(null);
      setPaymentAcknowledged(false);
      return;
    }
    const persistedWithdrawal = normalizedWithdrawals.find((item) => item.id === request.id);
    const persistedState = payoutStates[request.id] ?? persistedWithdrawal?.status ?? request.status;
    if (
      /已到账|链上处理中/.test(persistedState) ||
      Boolean(persistedWithdrawal?.txHash) ||
      Boolean(payoutStates[request.id])
    ) {
      setPaymentRequest(null);
      setPaymentAcknowledged(false);
      setToast({
        tone: "info",
        title: "重复付款已幂等拦截",
        detail: `提现 ${request.id} 已有处理状态或交易哈希，不会生成第二笔交易。`,
      });
      recordAudit(
        "重复付款请求",
        request.id,
        "幂等拦截",
        "PERSISTED_WITHDRAWAL_ALREADY_PROCESSED",
      );
      return;
    }
    if (mockFlags.kycResult && mockFlags.kycResult !== "passed") {
      setPaymentRequest(null);
      setPaymentAcknowledged(false);
      setToast({
        tone: "danger",
        title: "付款已被 KYC 状态阻止",
        detail: "身份验证失败或仍在复核，未创建任何模拟交易。",
      });
      recordAudit(
        "财务复核并模拟付款",
        request.id,
        "拒绝",
        "KYC_NOT_PASSED",
      );
      return;
    }
    const activeRestriction = riskRestrictions[request.creatorId] ?? "";
    const restrictionCleared = activeRestriction === "已解除限制";
    const riskBlocked =
      /冻结提现|冻结账号/.test(activeRestriction) ||
      (!restrictionCleared &&
        (/高风险|冻结|high/i.test(request.riskResult) ||
          mockFlags.walletRisk === "high"));
    if (riskBlocked) {
      setPaymentRequest(null);
      setPaymentAcknowledged(false);
      setToast({
        tone: "danger",
        title: "付款已被风控处置阻止",
        detail: activeRestriction || "钱包风险检查未通过，未创建任何模拟交易。",
      });
      recordAudit(
        "财务复核并模拟付款",
        request.id,
        "拒绝",
        /冻结提现|冻结账号/.test(activeRestriction)
          ? "ACCOUNT_WITHDRAWAL_RESTRICTED"
          : "HIGH_RISK_WALLET",
      );
      return;
    }
    const outcome = mockFlags.paymentOutcome ?? mockFlags.payoutResult ?? mockFlags.chainResult ?? "success";
    setPayoutStates((current) => ({ ...current, [request.id]: "链上处理中" }));
    setPayoutBusy(request.id);
    setPaymentRequest(null);
    recordAudit("财务复核并模拟付款", request.id, "成功", `outcome=${outcome}; idempotency=payout:${request.id}`);
    window.setTimeout(() => {
      const labels = {
        success: "已到账",
        timeout: "失败待处理 · 超时",
        failed: "失败待处理",
        unknown: "状态未知",
      };
      setPayoutStates((current) => ({ ...current, [request.id]: labels[outcome] }));
      setPayoutBusy(null);
      setToast({
        tone: outcome === "success" ? "success" : "info",
        title: `Mock 付款结果：${labels[outcome]}`,
        detail: "未广播真实链上交易，交易哈希和手续费均为演示值。",
      });
    }, 850);
  };

  return (
    <div className="min-h-[calc(100vh-1px)] bg-[#f3f5f4] text-[#17231e]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col bg-[#14251e] text-white lg:flex">
          <div className="border-b border-white/10 px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d6f0e5] text-[#123f31]">
                <span className="text-lg font-black tracking-[-0.08em]">集</span>
              </div>
              <div>
                <p className="font-bold tracking-[-0.02em]">集光任务</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/48">
                  Operations
                </p>
              </div>
            </div>
          </div>
          <div className="mx-4 mt-4 rounded-xl border border-[#7fc6ae]/25 bg-[#d8f2e8]/8 px-3 py-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#b9e6d6]">
              <span className="h-2 w-2 rounded-full bg-[#68cba8]" />
              LOCAL MOCK ENV
            </div>
            <p className="mt-1.5 text-[11px] leading-4 text-white/52">无真实资金、KYC 或站外通知</p>
          </div>
          <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-5" aria-label="管理端主导航">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              const allowed = item.roles.includes(role);
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenu(false);
                  }}
                  className={cn(
                    "group flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[#8dd3ba]",
                    active ? "bg-white text-[#173229]" : "text-white/68 hover:bg-white/7 hover:text-white",
                  )}
                >
                  <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-[#17664f]" : "text-white/48")} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{item.label}</span>
                    <span className={cn("mt-0.5 block truncate text-[10px]", active ? "text-[#65756e]" : "text-white/35")}>
                      {item.description}
                    </span>
                  </span>
                  {!allowed && <LockKeyhole className={cn("h-3.5 w-3.5", active ? "text-[#9e4c43]" : "text-white/28")} />}
                </button>
              );
            })}
          </nav>
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-3 rounded-xl bg-white/6 p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d5eadf] text-xs font-bold text-[#214a3c]">
                {roleLabels[role].slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{roleLabels[role]}</p>
                <p className="mt-0.5 truncate text-[10px] text-white/45">DEMO-ROLE · 权限演示</p>
              </div>
              <ShieldCheck className="h-4 w-4 text-[#8cd5bc]" />
            </div>
          </div>
        </aside>

        {mobileMenu && (
          <div className="fixed inset-0 z-40 bg-[#0d1713]/45 lg:hidden" role="presentation">
            <aside className="h-full w-[286px] max-w-[84vw] bg-[#14251e] p-4 text-white shadow-2xl">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d6f0e5] font-black text-[#123f31]">集</div>
                  <div>
                    <p className="text-sm font-bold">集光任务管理端</p>
                    <p className="text-[10px] text-white/45">LOCAL MOCK ENV</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenu(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-white/70 hover:bg-white/10"
                  aria-label="关闭导航"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1" aria-label="移动端管理导航">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActivePage(item.id);
                        setMobileMenu(false);
                      }}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold",
                        active ? "bg-white text-[#173229]" : "text-white/70 hover:bg-white/8",
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      <span className="flex-1">{item.label}</span>
                      {!item.roles.includes(role) && <LockKeyhole className="h-3.5 w-3.5 opacity-45" />}
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-[#dfe4e1] bg-[#f8faf9]/95 backdrop-blur-md">
            <div className="flex min-h-[68px] items-center gap-3 px-4 sm:px-6 xl:px-8">
              <button
                type="button"
                onClick={() => setMobileMenu(true)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d8dedb] bg-white text-[#415049] outline-none hover:bg-[#f3f6f4] focus-visible:ring-2 focus-visible:ring-[#16765b] lg:hidden"
                aria-label="打开导航"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#7a8681]">
                  管理端
                  <span className="text-[#abb3af]">/</span>
                  <span className="text-[#2d6d58]">{pageMeta.label}</span>
                </div>
                <p className="mt-0.5 truncate text-sm font-bold text-[#23342c]">{pageMeta.description}</p>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <Badge tone="neutral">{userTimeZone}</Badge>
                <button
                  type="button"
                  className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[#d8dedb] bg-white text-[#53615b] outline-none hover:bg-[#f3f6f4] focus-visible:ring-2 focus-visible:ring-[#16765b]"
                  aria-label="通知"
                  onClick={() => setToast({ tone: "info", title: "3 条 Mock 待办", detail: "未连接真实通知服务。" })}
                >
                  <Bell className="h-[18px] w-[18px]" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#c5453a]" />
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1640px] p-4 sm:p-6 xl:p-8">{showPage()}</main>
        </div>
      </div>

      <Modal
        open={taskDialog !== null}
        title={taskDialog === "preview" ? "发布前完整预览" : editingTaskId ? "编辑任务" : "创建任务"}
        description={
          taskDialog === "preview"
            ? "再次核对公开信息、完整剧本、ZIP-only 交付、时间、权限和条款版本。"
            : "原创与二创均必须录入完整剧本；创作者最终只提交一个 ZIP 压缩包。"
        }
        width="max-w-4xl"
        onClose={() => setTaskDialog(null)}
        footer={
          taskDialog === "preview" ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className={buttonStyles.secondary} onClick={() => setTaskDialog("form")}>
                返回编辑
              </button>
              <button
                type="button"
                className={buttonStyles.primary}
                disabled={!taskPublishAcknowledged}
                onClick={publishTask}
              >
                <ShieldCheck className="h-4 w-4" />
                确认并提交发布审核
              </button>
            </div>
          ) : (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <button type="button" className={buttonStyles.quiet} onClick={() => setTaskDialog(null)}>
                保存草稿并关闭
              </button>
              <button type="button" className={buttonStyles.primary} onClick={submitTaskPreview}>
                进入完整预览
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )
        }
      >
        {taskDialog === "preview" ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#dce3df] bg-[#f7faf8] p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="info">{taskForm.contentType}</Badge>
                <Badge tone="purple">{taskForm.taskType}</Badge>
                <Badge tone="neutral">最低 {taskForm.minStars} 星</Badge>
              </div>
              <h3 className="mt-4 text-2xl font-bold tracking-[-0.03em] text-[#192a22]">{taskForm.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5f6d67]">{taskForm.summary}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["报酬", formatMoney(Number(taskForm.reward))],
                  ["申请截止", formatDate(taskForm.applicationDeadline, true)],
                  ["交付时间", formatDate(taskForm.deliveryAt, true)],
                  ["最大返修", `${taskForm.maxRevisions} 次`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-white p-3">
                    <p className="text-[11px] text-[#7a8681]">{label}</p>
                    <p className="mt-1 text-sm font-bold text-[#2a3c33]">{value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#6a7771]">完整剧本（发布必填）</p>
                <Badge tone="success">已包含剧本</Badge>
              </div>
              <div className="mt-2 whitespace-pre-wrap rounded-xl border border-[#e0e5e2] bg-white p-4 text-sm leading-7 text-[#405048]">
                {taskForm.fullBrief}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["分配方式", taskForm.assignmentMode],
                ["交付格式", taskForm.format],
                ["权利转让", taskForm.rightsVersion],
                ["保密协议", taskForm.ndaVersion],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-[#e0e5e2] p-3.5">
                  <p className="text-[11px] text-[#7a8681]">{label}</p>
                  <p className="mt-1 text-sm font-semibold text-[#33463c]">{value}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-3 rounded-xl border border-[#efd999] bg-[#fff9e9] p-4 text-sm text-[#755312]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                发布会进入“待发布审核”，不会直接公开。系统将固化完整剧本、ZIP-only 交付规则、条款版本与操作者，并写入审计日志。
              </span>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#c8d9d2] bg-[#f2f8f5] p-4 text-sm text-[#315447]">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[#91a69d] accent-[#145c49]"
                checked={taskPublishAcknowledged}
                onChange={(event) => setTaskPublishAcknowledged(event.target.checked)}
              />
              <span>
                <strong className="block text-[#173f32]">发布确认</strong>
                我确认该原创 / 二创任务已录入完整剧本，并且要求创作者只提交一个 ZIP 压缩包；ZIP 内文件清单将供审核台 Mock 解包预览。
              </span>
            </label>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex gap-3 rounded-xl border border-[#c8d9d2] bg-[#f2f8f5] p-4 text-sm leading-6 text-[#315447]">
              <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#17664f]" />
              <span>
                <strong className="text-[#173f32]">统一发布规则：</strong>
                平台只发布包含完整剧本的创作任务。原创题材与剧本二创均适用；唯一交付载体为单个 ZIP 压缩包。
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="任务标题" required>
                <input
                  className={inputClass}
                  value={taskForm.title}
                  onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="例如：城市味觉纪录片短片"
                />
              </Field>
              <Field label="任务类型" required>
                <select
                  className={inputClass}
                  value={taskForm.taskType}
                  onChange={(event) => setTaskForm((current) => ({ ...current, taskType: event.target.value }))}
                >
                  <option>视频设计</option>
                  <option>动态海报</option>
                  <option>品牌视觉</option>
                  <option>插画设计</option>
                </select>
              </Field>
            </div>
            <Field label="公开摘要" required hint="任务池只展示这部分内容，不得包含完整剧本或保密细节。">
              <textarea
                className={cn(inputClass, "min-h-24 resize-y py-3")}
                value={taskForm.summary}
                onChange={(event) => setTaskForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="向创作者说明公开背景、目标和大致交付物。"
              />
            </Field>
            <Field
              label="完整剧本"
              required
              hint="原创与二创任务均必填；仅向已领取且权限有效的创作者开放在线查看。"
            >
              <textarea
                className={cn(inputClass, "min-h-40 resize-y py-3")}
                value={taskForm.fullBrief}
                onChange={(event) => setTaskForm((current) => ({ ...current, fullBrief: event.target.value }))}
                placeholder="填写完整剧情、分镜、文案、创作要求、审核要点和禁止事项……"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="原创 / 二创" required>
                <select
                  className={inputClass}
                  value={taskForm.contentType}
                  onChange={(event) => setTaskForm((current) => ({ ...current, contentType: event.target.value }))}
                >
                  <option>原创题材</option>
                  <option>剧本二创</option>
                </select>
              </Field>
              <Field label="报酬（USDC）" required>
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={taskForm.reward}
                  onChange={(event) => setTaskForm((current) => ({ ...current, reward: event.target.value }))}
                />
              </Field>
              <Field label="最大返修次数" required>
                <select
                  className={inputClass}
                  value={taskForm.maxRevisions}
                  onChange={(event) => setTaskForm((current) => ({ ...current, maxRevisions: event.target.value }))}
                >
                  <option>1</option>
                  <option>2</option>
                  <option>3</option>
                </select>
              </Field>
              <Field label="最低星级" required>
                <select
                  className={inputClass}
                  value={taskForm.minStars}
                  onChange={(event) => setTaskForm((current) => ({ ...current, minStars: event.target.value }))}
                >
                  <option value="0">不限</option>
                  <option value="1">1 星</option>
                  <option value="3">3 星</option>
                  <option value="5">5 星</option>
                </select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="申请截止时间" required>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={taskForm.applicationDeadline}
                  onChange={(event) =>
                    setTaskForm((current) => ({ ...current, applicationDeadline: event.target.value }))
                  }
                />
              </Field>
              <Field label="交付时间" required>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={taskForm.deliveryAt}
                  onChange={(event) => setTaskForm((current) => ({ ...current, deliveryAt: event.target.value }))}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="交付格式" required>
                <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-[#cbd8d2] bg-[#f4f8f6] px-3.5 text-sm font-semibold text-[#234b3c]">
                  <span>{ZIP_DELIVERY_FORMAT}</span>
                  <Badge tone="success">固定规则</Badge>
                </div>
              </Field>
              <Field label="分配方式" required>
                <select
                  className={inputClass}
                  value={taskForm.assignmentMode}
                  onChange={(event) => setTaskForm((current) => ({ ...current, assignmentMode: event.target.value }))}
                >
                  <option>公开申请后运营选人</option>
                  <option>定向邀请 · 首位接受锁定</option>
                </select>
              </Field>
              <Field label="权利转让条款版本" required>
                <select
                  className={inputClass}
                  value={taskForm.rightsVersion}
                  onChange={(event) => setTaskForm((current) => ({ ...current, rightsVersion: event.target.value }))}
                >
                  <option>权利转让条款 v2.3</option>
                  <option>权利转让条款 v2.2</option>
                </select>
              </Field>
              <Field label="保密条款版本" required>
                <select
                  className={inputClass}
                  value={taskForm.ndaVersion}
                  onChange={(event) => setTaskForm((current) => ({ ...current, ndaVersion: event.target.value }))}
                >
                  <option>保密协议 v3.1</option>
                  <option>保密协议 v3.0</option>
                </select>
              </Field>
            </div>
            {taskFormError && (
              <div role="alert" className="flex gap-2 rounded-xl border border-[#efc1bd] bg-[#fff1f0] p-3 text-sm text-[#a22a22]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {taskFormError}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(cancelTaskId)}
        title="确认取消任务"
        description="取消会使未接受的邀请和申请立即失效，此操作将写入审计日志。"
        onClose={() => setCancelTaskId(null)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setCancelTaskId(null)}>
              保留任务
            </button>
            <button
              type="button"
              className={buttonStyles.danger}
              disabled={!cancelReason.trim()}
              onClick={() => {
                if (!cancelTaskId) return;
                if (!hasPermission("task.write")) {
                  deny(
                    "取消任务",
                    cancelTaskId,
                    mockFlags.permissionDenied === true
                      ? "MOCK_FORCED_PERMISSION_DENIED"
                      : "RBAC policy denied after role change",
                  );
                  setCancelTaskId(null);
                  return;
                }
                const currentTask = taskRows.find((task) => task.id === cancelTaskId);
                if (!currentTask || !cancellableTaskStatuses.has(currentTask.status)) {
                  setCancelTaskId(null);
                  setToast({
                    tone: "danger",
                    title: "任务状态已变化，取消被拒绝",
                    detail: currentTask
                      ? `当前状态为“${currentTask.status}”，请进入异常处置流程。`
                      : "任务记录已不存在。",
                  });
                  recordAudit(
                    "取消任务",
                    cancelTaskId,
                    "拒绝",
                    currentTask ? `STATUS_NOT_CANCELLABLE:${currentTask.status}` : "TASK_NOT_FOUND",
                  );
                  return;
                }
                setTaskRows((current) =>
                  current.map((task) => (task.id === cancelTaskId ? { ...task, status: "已取消" } : task)),
                );
                recordAudit("取消任务", cancelTaskId, "成功", cancelReason);
                setCancelTaskId(null);
                setToast({ tone: "success", title: "任务已取消", detail: "关联邀请与申请已在本地 Mock 状态中失效。" });
              }}
            >
              <Ban className="h-4 w-4" />
              确认取消
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-3 rounded-xl border border-[#efc1bd] bg-[#fff1f0] p-4 text-sm text-[#8f2b25]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>任务取消后不可恢复；已提交或结算中的任务应进入异常流程，而不是直接取消。</p>
          </div>
          <Field label="取消原因" required>
            <textarea
              className={cn(inputClass, "min-h-24 py-3")}
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              placeholder="填写面向审计与申请者的明确原因"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(candidateConfirm)}
        title="确认唯一选定执行者"
        description="公开任务只能选定一人；确认后其他申请者立即变为“未入选”。"
        onClose={() => setCandidateConfirm(null)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setCandidateConfirm(null)}>
              返回比较
            </button>
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => {
                if (!candidateConfirm || selectedAssignee) return;
                if (!hasPermission("candidate.assign")) {
                  deny(
                    "选定执行者",
                    candidateConfirm.id,
                    mockFlags.permissionDenied === true
                      ? "MOCK_FORCED_PERMISSION_DENIED"
                      : "RBAC policy denied after role change",
                  );
                  setCandidateConfirm(null);
                  return;
                }
                const application = normalizedApplications.find(
                  (item) =>
                    item.id === candidateConfirm.applicationId &&
                    item.taskId === candidateConfirm.taskId &&
                    item.creatorId === candidateConfirm.id &&
                    item.status === "pending",
                );
                const task = taskRows.find((item) => item.id === candidateConfirm.taskId);
                const currentCreator = normalizedCreators.find((item) => item.id === candidateConfirm.id);
                if (!application || !task || !currentCreator) {
                  setCandidateConfirm(null);
                  setToast({
                    tone: "danger",
                    title: "候选资格已失效",
                    detail: "申请记录不存在或已不再处于 pending，未分配任务。",
                  });
                  recordAudit(
                    "选定唯一执行者",
                    candidateConfirm.taskId,
                    "拒绝",
                    `application=${candidateConfirm.applicationId}; APPLICATION_NOT_PENDING`,
                  );
                  return;
                }
                const reasons = candidateEligibilityReasons(currentCreator, task);
                if (reasons.length) {
                  setCandidateConfirm(null);
                  setToast({
                    tone: "danger",
                    title: "候选资格复核未通过",
                    detail: reasons.join("；"),
                  });
                  recordAudit(
                    "选定唯一执行者",
                    candidateConfirm.taskId,
                    "拒绝",
                    `assignee=${candidateConfirm.id}; ${reasons.join("; ")}`,
                  );
                  return;
                }
                setSelectedAssignee(candidateConfirm.id);
                setTaskRows((current) =>
                  current.map((item) =>
                    item.id === candidateConfirm.taskId
                      ? { ...item, assignedTo: candidateConfirm.id, status: "已分配" }
                      : item,
                  ),
                );
                recordAudit(
                  "选定唯一执行者",
                  candidateConfirm.taskId,
                  "成功",
                  `application=${application.id}; assignee=${candidateConfirm.id}`,
                );
                setCandidateConfirm(null);
                setToast({
                  tone: "success",
                  title: `${candidateConfirm.name} 已获得任务`,
                  detail: "其他申请者已标记未入选，任务进入创作中。",
                });
              }}
            >
              <UserCheck className="h-4 w-4" />
              确认选定
            </button>
          </div>
        }
      >
        {candidateConfirm && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#dce3df] bg-[#f7faf8] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#dfe9e4] font-bold text-[#315347]">
                  {candidateConfirm.name.slice(0, 1)}
                </div>
                <div>
                  <p className="font-bold text-[#25372f]">{candidateConfirm.name}</p>
                  <p className="mt-1 text-xs text-[#708079]">
                    {candidateConfirm.id} · 申请单 {candidateConfirm.applicationId} · {candidateConfirm.stars} 星 · 完成{" "}
                    {candidateConfirm.completed} 项
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-[#efd999] bg-[#fff9e9] p-4 text-sm text-[#755312]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              这会结束选人流程。若需变更执行者，必须走取消 / 异常重新分配流程并留下审计证据。
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(reviewAction)}
        title={
          reviewAction === "approve" ? "确认审核通过" : reviewAction === "revise" ? "要求作品返修" : "拒绝作品"
        }
        description="审核结论一经提交将进入版本时间线，不会覆盖历史版本。"
        onClose={() => setReviewAction(null)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setReviewAction(null)}>
              取消
            </button>
            <button
              type="button"
              className={reviewAction === "reject" ? buttonStyles.danger : buttonStyles.primary}
              onClick={submitReview}
            >
              {reviewAction === "approve" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : reviewAction === "revise" ? (
                <RefreshCcw className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              提交审核结论
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {reviewAction === "approve" && (
            <Field label="质量评分" required hint="评分将进入星级计算，但审核人不能直接修改用户星级。">
              <select
                className={inputClass}
                value={reviewForm.score}
                onChange={(event) => setReviewForm((current) => ({ ...current, score: event.target.value }))}
              >
                <option value="">请选择</option>
                <option value="5.0">5.0 · 卓越</option>
                <option value="4.5">4.5 · 优秀</option>
                <option value="4.0">4.0 · 良好</option>
                <option value="3.0">3.0 · 达标</option>
              </select>
            </Field>
          )}
          {reviewAction === "revise" && (
            <>
              <Field label="返修原因" required>
                <textarea
                  className={cn(inputClass, "min-h-28 py-3")}
                  value={reviewForm.reason}
                  onChange={(event) => setReviewForm((current) => ({ ...current, reason: event.target.value }))}
                  placeholder="明确指出问题位置、验收标准和预期修改"
                />
              </Field>
              <Field label="新的返修期限" required>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={reviewForm.deadline}
                  onChange={(event) => setReviewForm((current) => ({ ...current, deadline: event.target.value }))}
                />
              </Field>
              <div className="rounded-xl border border-[#efd999] bg-[#fff9e9] p-3 text-xs leading-5 text-[#755312]">
                当前返修 1/2 次。达到最大返修次数后任务失败，创作者可在有效期内申诉一次。
              </div>
            </>
          )}
          {reviewAction === "reject" && (
            <>
              <Field label="结构化拒绝原因" required>
                <select
                  className={inputClass}
                  value={reviewForm.category}
                  onChange={(event) => setReviewForm((current) => ({ ...current, category: event.target.value }))}
                >
                  <option value="">请选择原因</option>
                  <option>严重偏离任务要求</option>
                  <option>版权或素材风险</option>
                  <option>恶意或无效文件</option>
                  <option>返修次数已超限</option>
                </select>
              </Field>
              <Field label="补充说明" required>
                <textarea
                  className={cn(inputClass, "min-h-28 py-3")}
                  value={reviewForm.reason}
                  onChange={(event) => setReviewForm((current) => ({ ...current, reason: event.target.value }))}
                  placeholder="提供创作者可理解且可申诉的具体说明"
                />
              </Field>
            </>
          )}
          {reviewError && (
            <div role="alert" className="flex gap-2 rounded-xl border border-[#efc1bd] bg-[#fff1f0] p-3 text-sm text-[#a22a22]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {reviewError}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={ratingModal}
        title="发起星级调整审批"
        description="此操作只创建审批申请，不会直接改变创作者星级。"
        onClose={() => setRatingModal(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setRatingModal(false)}>
              取消
            </button>
            <button
              type="button"
              className={buttonStyles.primary}
              disabled={!ratingReason.trim()}
              onClick={() => {
                if (!selectedCreator || !ratingReason.trim()) return;
                if (!hasPermission("rating.request")) {
                  deny(
                    "发起星级调整审批",
                    selectedCreator.id,
                    mockFlags.permissionDenied === true
                      ? "MOCK_FORCED_PERMISSION_DENIED"
                      : "RBAC policy denied after role change",
                  );
                  setRatingModal(false);
                  return;
                }
                const request = {
                  creatorId: selectedCreator.id,
                  before: selectedCreator.stars,
                  after: Number(ratingValue),
                  reason: ratingReason,
                };
                setRatingRequest(request);
                setRatingModal(false);
                recordAudit(
                  "发起星级调整审批",
                  selectedCreator.id,
                  "成功",
                  `${request.before}->${request.after}; ${request.reason}`,
                );
                setToast({ tone: "success", title: "审批申请已创建", detail: "星级尚未生效，需独立审批人处理。" });
              }}
            >
              <FileClock className="h-4 w-4" />
              提交审批
            </button>
          </div>
        }
      >
        {selectedCreator && (
          <div className="space-y-4">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-[#dce3df] bg-[#f7faf8] p-4 text-center">
              <div>
                <p className="text-xs text-[#7a8681]">调整前</p>
                <p className="mt-1 text-2xl font-bold text-[#33463c]">{selectedCreator.stars || "—"} 星</p>
              </div>
              <ArrowRight className="h-5 w-5 text-[#829089]" />
              <div>
                <p className="text-xs text-[#7a8681]">申请调整为</p>
                <select
                  value={ratingValue}
                  onChange={(event) => setRatingValue(event.target.value)}
                  className={cn(inputClass, "mt-1 text-center text-lg font-bold")}
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <option key={value} value={value}>
                      {value} 星
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Field label="调整理由" required hint="审批人将看到调整前后值、理由和操作人员。">
              <textarea
                className={cn(inputClass, "min-h-28 py-3")}
                value={ratingReason}
                onChange={(event) => setRatingReason(event.target.value)}
                placeholder="说明人工调整依据，不得填写内部风控阈值"
              />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(paymentRequest)}
        title="二次确认模拟链上付款"
        description="高风险资金操作。请逐项核对钱包、网络、金额与合规结果。"
        onClose={() => setPaymentRequest(null)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setPaymentRequest(null)}>
              返回复核
            </button>
            <button
              type="button"
              className={buttonStyles.danger}
              disabled={!paymentAcknowledged}
              onClick={confirmPayment}
            >
              <CreditCard className="h-4 w-4" />
              确认模拟发起
            </button>
          </div>
        }
      >
        {paymentRequest && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#efc1bd] bg-[#fff1f0] p-4">
              <div className="flex gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#aa2d25]" />
                <div>
                  <p className="font-bold text-[#8e2923]">这是演示付款，不会广播真实交易</p>
                  <p className="mt-1 text-sm leading-6 text-[#9a4a43]">
                    幂等键 payout:{paymentRequest.id} 将阻止重复请求生成第二笔交易。
                  </p>
                </div>
              </div>
            </div>
            <dl className="divide-y divide-[#e7ebe9] rounded-xl border border-[#dde3e0] px-4">
              {[
                ["提现申请", paymentRequest.id],
                ["创作者", paymentRequest.creatorId],
                ["钱包地址", paymentRequest.walletMasked],
                ["模拟网络", paymentRequest.network],
                ["金额", formatMoney(paymentRequest.amount)],
                ["模拟手续费", "$1.42"],
                [
                  "KYC / 地区 / 钱包",
                  `${
                    mockFlags.kycResult === "failed"
                      ? "失败"
                      : mockFlags.kycResult === "review"
                        ? "待复核"
                        : "通过"
                  } / 允许 / ${
                    mockFlags.walletRisk === "high" ? "高风险" : "低风险"
                  }（Mock）`,
                ],
              ].map(([term, value]) => (
                <div key={term} className="flex items-center justify-between gap-5 py-3 text-sm">
                  <dt className="text-[#718079]">{term}</dt>
                  <dd className="text-right font-semibold text-[#2c3e35]">{value}</dd>
                </div>
              ))}
            </dl>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#dce3df] p-4 outline-none focus-within:ring-2 focus-within:ring-[#16765b]">
              <input
                type="checkbox"
                checked={paymentAcknowledged}
                onChange={(event) => setPaymentAcknowledged(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#16644e]"
              />
              <span className="text-sm leading-6 text-[#45554e]">
                我已核对脱敏地址、网络、金额和 Mock 合规结论，并确认本操作将生成审计记录。
              </span>
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(riskAction)}
        title={riskAction ? `${riskAction.action} · ${riskAction.creator.name}` : "风险处置"}
        description="风控处置必须填写明确理由；限制项会立即反映到接单或提现权限。"
        onClose={() => setRiskAction(null)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setRiskAction(null)}>
              取消
            </button>
            <button
              type="button"
              className={riskAction?.action === "解除限制" ? buttonStyles.primary : buttonStyles.danger}
              disabled={!riskReason.trim()}
              onClick={() => {
                if (!riskAction || !riskReason.trim()) return;
                if (!hasPermission("risk.manage")) {
                  deny(
                    riskAction.action,
                    riskAction.creator.id,
                    mockFlags.permissionDenied === true
                      ? "MOCK_FORCED_PERMISSION_DENIED"
                      : "RBAC policy denied after role change",
                  );
                  setRiskAction(null);
                  return;
                }
                setRiskRestrictions((current) => {
                  if (riskAction.action !== "解除限制") {
                    return {
                      ...current,
                      [riskAction.creator.id]: riskAction.action,
                    };
                  }
                  return {
                    ...current,
                    [riskAction.creator.id]: "已解除限制",
                  };
                });
                recordAudit(riskAction.action, riskAction.creator.id, "成功", riskReason);
                setToast({
                  tone: "success",
                  title: `${riskAction.action}已生效`,
                  detail: "仅更新本地 Mock 账号状态，未调用真实身份或钱包服务。",
                });
                setRiskAction(null);
              }}
            >
              <ShieldAlert className="h-4 w-4" />
              确认处置
            </button>
          </div>
        }
      >
        {riskAction && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-[#dce3df] bg-[#f7faf8] p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#7a8681]">账号</p>
                <p className="mt-1 font-semibold text-[#2e4137]">{riskAction.creator.id}</p>
              </div>
              <div>
                <p className="text-xs text-[#7a8681]">当前状态</p>
                <p className="mt-1 font-semibold text-[#2e4137]">{riskAction.creator.accountStatus}</p>
              </div>
              <div>
                <p className="text-xs text-[#7a8681]">处置后</p>
                <p className="mt-1 font-semibold text-[#9c2f28]">{riskAction.action}</p>
              </div>
            </div>
            <Field label="处置理由" required>
              <textarea
                className={cn(inputClass, "min-h-28 py-3")}
                value={riskReason}
                onChange={(event) => setRiskReason(event.target.value)}
                placeholder="填写可审计、可复核的事实依据"
              />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={exportModal}
        title="二次确认敏感审计导出"
        description="导出可能包含账号、钱包修改与剧本访问记录。仅为本地演示，不会生成真实数据文件。"
        onClose={() => setExportModal(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={buttonStyles.secondary} onClick={() => setExportModal(false)}>
              取消
            </button>
            <button
              type="button"
              className={buttonStyles.warning}
              disabled={!exportAcknowledged}
              onClick={() => {
                if (!hasPermission("audit.export")) {
                  deny(
                    "敏感审计导出",
                    "AUDIT:EXPORT",
                    mockFlags.permissionDenied === true
                      ? "MOCK_FORCED_PERMISSION_DENIED"
                      : "RBAC policy denied after role change",
                  );
                  setExportModal(false);
                  setExportAcknowledged(false);
                  return;
                }
                setExportModal(false);
                recordAudit("敏感审计导出", "AUDIT:EXPORT", "成功", "Mock export only; no file persisted");
                setToast({
                  tone: "success",
                  title: "已生成 Mock 导出记录",
                  detail: "为避免泄露，本 Demo 未写入真实文件或用户数据。",
                });
              }}
            >
              <Download className="h-4 w-4" />
              确认演示导出
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-3 rounded-xl border border-[#efd999] bg-[#fff9e9] p-4 text-sm leading-6 text-[#755312]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            导出范围：当前筛选条件下的审计事件，包含人员、任务、账号、事件类型与时间戳。
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#dce3df] p-4 outline-none focus-within:ring-2 focus-within:ring-[#16765b]">
            <input
              type="checkbox"
              checked={exportAcknowledged}
              onChange={(event) => setExportAcknowledged(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#16644e]"
            />
            <span className="text-sm leading-6 text-[#45554e]">
              我确认导出目的符合最小权限原则，并了解本次操作会生成独立审计记录。
            </span>
          </label>
        </div>
      </Modal>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-5 right-4 z-[60] flex w-[min(390px,calc(100vw-2rem))] items-start gap-3 rounded-2xl border bg-white p-4 shadow-[0_18px_50px_rgba(15,23,42,.18)]",
            toast.tone === "danger"
              ? "border-[#efc1bd]"
              : toast.tone === "success"
                ? "border-[#b9ddce]"
                : "border-[#bfdbea]",
          )}
        >
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              toast.tone === "danger"
                ? "bg-[#fff0ee] text-[#b42318]"
                : toast.tone === "success"
                  ? "bg-[#edf8f3] text-[#176548]"
                  : "bg-[#edf7fc] text-[#176383]",
            )}
          >
            {toast.tone === "danger" ? (
              <XCircle className="h-[18px] w-[18px]" />
            ) : toast.tone === "success" ? (
              <CheckCircle2 className="h-[18px] w-[18px]" />
            ) : (
              <Bell className="h-[18px] w-[18px]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#21332b]">{toast.title}</p>
            {toast.detail && <p className="mt-1 text-xs leading-5 text-[#68756f]">{toast.detail}</p>}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#77837e] hover:bg-[#f0f3f1]"
            aria-label="关闭提示"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
