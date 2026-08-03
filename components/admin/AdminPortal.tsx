"use client";

/* User-selected chat previews intentionally use data URLs. */
/* eslint-disable @next/next/no-img-element */

import {
  auditLogs as sharedAuditEvents,
  balances as sharedBalances,
  bills as sharedBills,
  creationProjects as sharedCreationProjects,
  creators as sharedCreators,
  onboardingApplications as sharedOnboardingApplications,
  productionSubmissionVersions as sharedProductionSubmissions,
  productionUnitBills as sharedProductionBills,
  productionUnitReviews as sharedProductionReviews,
  productionUnits as sharedProductionUnits,
  riskEvents as sharedRiskEvents,
  wallets as sharedWallets,
  withdrawals as sharedWithdrawals,
} from "@/lib/mock-data";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Bell,
  BookOpenCheck,
  Check,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  CreditCard,
  Download,
  Eye,
  Archive,
  FileCheck2,
  FileClock,
  Filter,
  Flag,
  Gauge,
  Inbox,
  ImagePlus,
  LayoutDashboard,
  ListChecks,
  LoaderCircle,
  LockKeyhole,
  Menu,
  Pencil,
  Plus,
  MessageSquare,
  QrCode,
  RefreshCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  Smartphone,
  UploadCloud,
  UserCheck,
  UserCog,
  Users,
  WalletCards,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  SendTaskMessageInput,
  TaskMessage,
  TaskMessageImage,
} from "@/lib/task-messages";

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
  taskMessages?: readonly TaskMessage[];
  onSendTaskMessage?: (input: SendTaskMessageInput) => void;
}

type PageId =
  | "dashboard"
  | "tasks"
  | "users"
  | "settlement"
  | "risk"
  | "permissions";

type Permission =
  | "task.write"
  | "candidate.assign"
  | "review.decide"
  | "onboarding.review"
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
  invitedCreatorIds?: string[];
  taskTags?: string[];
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
  assignmentMode: string;
  invitedCreatorIds: string[];
  taskTags: string[];
  includeTrial: boolean;
  trial: TaskBatchDraft;
  batches: TaskBatchDraft[];
}

interface TaskBatchDraft {
  id: string;
  label: string;
  episodeRange: string;
  deliverables: string;
  deliverableFileName?: string;
  normalPrice: string;
  maxRevisions: string;
  overdueAmount: string;
  rejectedAmount: string;
  deadline: string;
}

interface ProductionUnit {
  id: string;
  label: string;
  episodeRange: string;
  deliverables?: string;
  script?: string;
  scriptFileName?: string;
  status: string;
  scriptStatus: "已录入" | "已预录" | "待补充" | "待放行" | "已封存";
  normalPrice: number;
  rejectedPrice: number;
  delayedPrice: number;
  deadline: string;
  assigneeId?: string;
  reviewStatus: "待审核" | "审核中" | "返修中" | "已通过" | "已拒绝";
  decision?: "原作者续作" | "转给其他人" | "终止项目";
  accessStatus: "未开始" | "有效" | "已收回";
  versions: Array<{
    version: string;
    fileName: string;
    submittedAt: string;
    hash: string;
    scan: string;
  }>;
}

interface OnboardingWork {
  id: string;
  title: string;
  description: string;
  fileName: string;
  size: string;
  hash: string;
}

interface OnboardingApplication {
  id: string;
  creatorId?: string;
  applicantName: string;
  region: string;
  submittedAt: string;
  status: "待审核" | "补充材料" | "已通过" | "已拒绝";
  works: OnboardingWork[];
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
    description: "入驻审核、履约档案与审批",
    icon: Users,
    roles: ["content_reviewer", "risk", "super_admin"],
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
  "onboarding.review": ["content_reviewer", "super_admin"],
  "rating.request": ["super_admin"],
  "settlement.pay": ["finance", "super_admin"],
  "risk.manage": ["risk", "super_admin"],
  "permission.manage": ["super_admin"],
  "audit.export": ["super_admin"],
};

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold leading-none outline-none transition duration-150 focus-visible:ring-2 focus-visible:ring-[#16765b] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";
const buttonStyles = {
  primary: `${buttonBase} border border-[#0f4d3c] bg-[#145c49] text-white shadow-[0_1px_2px_rgba(15,23,42,.16)] hover:bg-[#0f4d3c]`,
  secondary: `${buttonBase} border border-[#c7d1cd] bg-white text-[#17231e] hover:-translate-y-px hover:border-[#9fb2ab] hover:bg-[#f6f8f7]`,
  quiet: `${buttonBase} border border-transparent px-3 text-[#34443d] hover:border-[#d7ddd9] hover:bg-[#edf1ef] hover:text-[#17231e]`,
  danger: `${buttonBase} border border-[#8f1d15] bg-[#b42318] text-white shadow-[0_1px_2px_rgba(15,23,42,.16)] hover:bg-[#912018]`,
  warning: `${buttonBase} border border-[#d29a21] bg-[#fff4d2] text-[#5f3d00] hover:bg-[#ffe9a8]`,
};
const inputClass =
  "min-h-11 w-full rounded-xl border border-[#d7ddd9] bg-white px-3.5 text-sm text-[#1c2b25] outline-none transition placeholder:text-[#8b9691] focus:border-[#16765b] focus:ring-2 focus:ring-[#16765b]/15";
const cardClass = "rounded-2xl border border-[#dfe4e1] bg-white shadow-[0_1px_2px_rgba(15,23,42,.035)]";
const ZIP_DELIVERY_FORMAT = "单个 ZIP 压缩包（.zip）";
const SCRIPT_FILE_ACCEPT = ".txt,.md,.doc,.docx,.pdf";
const MAX_SCRIPT_FILE_SIZE = 20 * 1024 * 1024;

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

const taskStatusShowcase: TaskRow[] = [
  {
    id: "TASK-STATE-001",
    title: "海岛旅行系列短剧",
    summary: "六十集旅行轻喜剧，当前等待发布内容复核。",
    fullBrief: "围绕年轻旅行团的海岛见闻展开，按十集一阶段完成角色弧线与场景节奏。",
    type: "短剧",
    contentType: "原创剧本",
    status: "待发布审核",
    reward: 720,
    deadline: "2026-08-03T10:00:00Z",
    deliveryAt: "2026-09-05T10:00:00Z",
    applicants: 0,
    minStars: 3,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
  },
  {
    id: "TASK-STATE-002",
    title: "东方美学品牌故事",
    summary: "品牌人物故事片，已开放候选人申请。",
    fullBrief: "从非遗技艺与现代生活的连接切入，完成品牌故事脚本与镜头建议。",
    type: "品牌视频",
    contentType: "商业脚本",
    status: "申请中",
    reward: 980,
    deadline: "2026-08-06T10:00:00Z",
    deliveryAt: "2026-08-24T10:00:00Z",
    applicants: 26,
    minStars: 4,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
  },
  {
    id: "TASK-STATE-003",
    title: "海外生活观察栏目",
    summary: "定向邀请五位创作者，等待接受。",
    fullBrief: "以海外生活中的真实小冲突为素材，每集保留一个清晰观点与情绪落点。",
    type: "系列短片",
    contentType: "栏目脚本",
    status: "邀请中",
    reward: 640,
    deadline: "2026-08-01T10:00:00Z",
    deliveryAt: "2026-08-18T10:00:00Z",
    applicants: 5,
    minStars: 4,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
    invitedCreatorIds: ["CR-005", "CR-003"],
  },
  {
    id: "TASK-STATE-004",
    title: "青年创业人物微纪录",
    summary: "运营已完成候选筛选，等待确认最终人选。",
    fullBrief: "采用第一人称访谈结构，突出关键选择、失败节点与解决过程。",
    type: "纪录短片",
    contentType: "采访脚本",
    status: "待选人",
    reward: 860,
    deadline: "2026-08-02T10:00:00Z",
    deliveryAt: "2026-08-21T10:00:00Z",
    applicants: 31,
    minStars: 3,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
  },
  {
    id: "TASK-STATE-005",
    title: "城市夜归人情感短剧",
    summary: "创作者已领取第一阶段剧本，正在创作。",
    fullBrief: "围绕深夜公共交通中的陌生人关系，完成十集连续情感故事。",
    type: "短剧",
    contentType: "原创剧本",
    status: "创作中",
    reward: 760,
    deadline: "2026-07-30T10:00:00Z",
    deliveryAt: "2026-08-12T10:00:00Z",
    applicants: 14,
    minStars: 4,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
    assignedTo: "CR-005",
  },
  {
    id: "TASK-STATE-006",
    title: "古城悬疑竖屏短剧",
    summary: "第一阶段成片已提交，等待进入审核。",
    fullBrief: "以古城修复工程为背景，单集设置线索并在十集内完成一次阶段反转。",
    type: "短剧",
    contentType: "悬疑剧本",
    status: "已提交",
    reward: 920,
    deadline: "2026-07-27T10:00:00Z",
    deliveryAt: "2026-08-09T10:00:00Z",
    applicants: 12,
    minStars: 5,
    maxRevisions: 3,
    format: ZIP_DELIVERY_FORMAT,
    assignedTo: "CR-005",
  },
  {
    id: "TASK-STATE-007",
    title: "智能家居场景广告",
    summary: "内容审核正在核对脚本与交付清单。",
    fullBrief: "通过三个家庭场景说明产品能力，避免参数堆叠并突出真实使用价值。",
    type: "广告片",
    contentType: "品牌脚本",
    status: "审核中",
    reward: 680,
    deadline: "2026-07-25T10:00:00Z",
    deliveryAt: "2026-08-06T10:00:00Z",
    applicants: 8,
    minStars: 4,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
    assignedTo: "CR-003",
  },
  {
    id: "TASK-STATE-008",
    title: "非遗手作访谈系列",
    summary: "审核已给出修改意见，等待创作者返修。",
    fullBrief: "每集聚焦一种手作技艺，保留人物口述质感并补充必要背景信息。",
    type: "访谈视频",
    contentType: "纪实脚本",
    status: "返修中",
    reward: 580,
    deadline: "2026-07-24T10:00:00Z",
    deliveryAt: "2026-08-03T10:00:00Z",
    applicants: 7,
    minStars: 3,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
    assignedTo: "CR-003",
  },
  {
    id: "TASK-STATE-009",
    title: "儿童科学动画第一季",
    summary: "全部阶段已通过审核并完成结算。",
    fullBrief: "用生活实验解释基础科学概念，语言适合 8–12 岁儿童理解。",
    type: "动画",
    contentType: "科普脚本",
    status: "已完成",
    reward: 1050,
    deadline: "2026-07-10T10:00:00Z",
    deliveryAt: "2026-07-25T10:00:00Z",
    applicants: 22,
    minStars: 4,
    maxRevisions: 2,
    format: ZIP_DELIVERY_FORMAT,
    assignedTo: "CR-005",
  },
  {
    id: "TASK-STATE-010",
    title: "复古游戏内容企划",
    summary: "因需求调整终止，历史记录继续保留。",
    fullBrief: "围绕经典游戏发展史完成内容企划，项目需求调整后停止继续下发。",
    type: "栏目视频",
    contentType: "策划脚本",
    status: "已终止",
    reward: 460,
    deadline: "2026-07-18T10:00:00Z",
    deliveryAt: "2026-07-30T10:00:00Z",
    applicants: 6,
    minStars: 2,
    maxRevisions: 1,
    format: ZIP_DELIVERY_FORMAT,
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

const createInitialBatches = (): TaskBatchDraft[] => {
  const deadlines = [
    "2026-08-12T18:00",
    "2026-08-16T18:00",
    "2026-08-20T18:00",
    "2026-08-24T18:00",
    "2026-08-28T18:00",
    "2026-09-01T18:00",
  ];
  return ["第一阶段", "第二阶段", "第三阶段", "第四阶段", "第五阶段", "第六阶段"].map((label, index) => ({
    id: `batch-${index + 1}`,
    label,
    episodeRange: `第 ${index * 10 + 1}–${(index + 1) * 10} 集`,
    deliverables: "",
    normalPrice: String(680 + index * 30),
    maxRevisions: "2",
    overdueAmount: String(540 + index * 20),
    rejectedAmount: String(200 + index * 10),
    deadline: deadlines[index],
  }));
};

const createInitialTaskForm = (): TaskForm => ({
  title: "",
  summary: "",
  taskType: "短剧剧本",
  contentType: "原创剧本",
  fullBrief: "",
  reward: "680",
  applicationDeadline: "2026-08-04T18:00",
  deliveryAt: "2026-09-01T18:00",
  maxRevisions: "2",
  minStars: "3",
  format: ZIP_DELIVERY_FORMAT,
  assignmentMode: "公开申请后运营选人",
  invitedCreatorIds: [],
  taskTags: [],
  includeTrial: true,
  trial: {
    id: "trial",
    label: "试稿",
    episodeRange: "指定片段 · 约 1 集",
    deliverables: "",
    normalPrice: "120",
    maxRevisions: "1",
    overdueAmount: "90",
    rejectedAmount: "30",
    deadline: "2026-08-08T18:00",
  },
  batches: createInitialBatches(),
});

function getTaskFormStages(form: TaskForm): TaskBatchDraft[] {
  return form.includeTrial ? [form.trial, ...form.batches] : form.batches;
}

const fallbackOnboardingApplications: OnboardingApplication[] = [
  {
    id: "ONB-2026-071",
    applicantName: "许嘉言",
    region: "加拿大 · 温哥华",
    submittedAt: "2026-07-28T09:20:00.000Z",
    status: "待审核",
    works: [
      {
        id: "WORK-071-1",
        title: "《归途》短片视觉包装",
        description: "负责片头、字幕系统与主视觉延展；已取得作品展示授权。",
        fileName: "xjy-portfolio-return.zip",
        size: "82.4 MB",
        hash: "91ae…6c03",
      },
      {
        id: "WORK-071-2",
        title: "城市文化节动态海报",
        description: "独立完成动态设计与多语种版式规范。",
        fileName: "xjy-city-festival.zip",
        size: "46.8 MB",
        hash: "4d1c…bb82",
      },
    ],
  },
  {
    id: "ONB-2026-068",
    applicantName: "宋清越",
    region: "澳大利亚 · 悉尼",
    submittedAt: "2026-07-27T04:10:00.000Z",
    status: "补充材料",
    works: [
      {
        id: "WORK-068-1",
        title: "茶文化纪录片片头",
        description: "提交了成片与制作说明，待补充素材授权声明。",
        fileName: "sqy-tea-documentary.zip",
        size: "109.2 MB",
        hash: "2f84…10e9",
      },
    ],
  },
  {
    id: "ONB-2026-063",
    applicantName: "顾言川",
    region: "法国 · 巴黎",
    submittedAt: "2026-07-25T12:40:00.000Z",
    status: "待审核",
    works: [
      {
        id: "WORK-063-1",
        title: "品牌系列短片",
        description: "负责三支竖屏短片的视效统筹。",
        fileName: "gyc-brand-series.zip",
        size: "96.1 MB",
        hash: "8b22…e764",
      },
      {
        id: "WORK-063-2",
        title: "艺术展预告",
        description: "负责分镜与动态视觉。",
        fileName: "gyc-art-preview.zip",
        size: "58.7 MB",
        hash: "d61a…0c49",
      },
      {
        id: "WORK-063-3",
        title: "双语播客视觉系统",
        description: "负责主视觉和八期封面模板。",
        fileName: "gyc-podcast-system.zip",
        size: "34.5 MB",
        hash: "ab17…4e20",
      },
    ],
  },
];

function roundPrice(value: number) {
  return Math.max(10, Math.round(value / 10) * 10);
}

function createProductionPlan(task: TaskRow, index: number): ProductionUnit[] {
  const batchPrice = task.reward || 880;
  const firstBatchReview: ProductionUnit["reviewStatus"] =
    task.status === "审核中" || task.status === "已提交"
      ? "审核中"
      : task.status === "返修中"
        ? "返修中"
        : task.status === "已完成" || task.status === "已通过"
          ? "已通过"
          : "待审核";
  const firstBatchStatus =
    task.status === "已完成" ? "已结算" : task.status === "已通过" ? "待生效" : task.status;

  return [
    {
      id: "trial",
      label: "试稿",
      episodeRange: "范围可配置：1 集或指定片段",
      status: "已通过",
      scriptStatus: "已录入",
      normalPrice: roundPrice(batchPrice * 0.2),
      rejectedPrice: roundPrice(batchPrice * 0.06),
      delayedPrice: roundPrice(batchPrice * 0.14),
      deadline: "2026-07-24T10:00:00.000Z",
      assigneeId: task.assignedTo,
      reviewStatus: "已通过",
      decision: "原作者续作",
      accessStatus: "有效",
      versions: [
        {
          version: "V2",
          fileName: "trial-v2.zip",
          submittedAt: "2026-07-23T08:42:00.000Z",
          hash: "2f0a…90c1",
          scan: "Mock 扫描通过",
        },
        {
          version: "V1",
          fileName: "trial-v1.zip",
          submittedAt: "2026-07-22T04:18:00.000Z",
          hash: "af17…6bd2",
          scan: "历史版本 · 只读",
        },
      ],
    },
    {
      id: "batch-1",
      label: "第一阶段",
      episodeRange: "第 1–10 集",
      status: firstBatchStatus,
      scriptStatus: "已录入",
      normalPrice: batchPrice,
      rejectedPrice: roundPrice(batchPrice * 0.3),
      delayedPrice: roundPrice(batchPrice * 0.82),
      deadline: task.deliveryAt || "2026-08-06T10:00:00.000Z",
      assigneeId: task.assignedTo,
      reviewStatus: firstBatchReview,
      accessStatus: task.assignedTo ? "有效" : "未开始",
      versions:
        firstBatchReview === "待审核"
          ? []
          : [
              {
                version: "V3",
                fileName: "episodes-01-10-v3.zip",
                submittedAt: "2026-07-28T06:32:00.000Z",
                hash: "8ac4…91ef",
                scan: "Mock 扫描与清单校验通过",
              },
              {
                version: "V2",
                fileName: "episodes-01-10-v2.zip",
                submittedAt: "2026-07-27T01:18:00.000Z",
                hash: "33b0…e12c",
                scan: "历史版本 · 只读",
              },
            ],
    },
    {
      id: "batch-2",
      label: "第二阶段",
      episodeRange: "第 11–20 集",
      status: "未开始",
      scriptStatus: index % 2 === 0 ? "已预录" : "待补充",
      normalPrice: roundPrice(batchPrice * 1.08),
      rejectedPrice: roundPrice(batchPrice * 0.32),
      delayedPrice: roundPrice(batchPrice * 0.86),
      deadline: "2026-08-18T10:00:00.000Z",
      reviewStatus: "待审核",
      accessStatus: "未开始",
      versions: [],
    },
  ];
}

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
    active: "创作中",
    awaiting_continuation: "待续作决定",
    terminated: "已终止",
    planned: "未开始",
    ready_to_assign: "待分配",
    rejected: "已拒绝",
    delayed: "已延期",
    pending_effective: "待生效",
    withdrawable: "可提现",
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

function normalizePercent(value: number) {
  if (value <= 1 && value > 0) return Math.round(value * 100);
  return Math.round(value);
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 2,
  }).format(value)} USDC`;
}

function formatUploadSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function readAdminMessageImage(file: File): Promise<TaskMessageImage> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("请选择 PNG、JPG、WEBP 或 GIF 图片。"));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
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
  if (/失败|拒绝|冻结|高风险|取消|终止|受限/.test(status)) return "danger";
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
  className,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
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
  taskMessages = [],
  onSendTaskMessage,
}: AdminPortalProps) {
  const role = normalizeRole(roleProp);
  const [userTimeZone, setUserTimeZone] = useState("Asia/Shanghai");
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUserTimeZone(
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai",
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [liveAudits, setLiveAudits] = useState<AdminAuditEvent[]>([]);
  const nextAuditId = useRef(externalAudits.length + 1);

  const sourceTasks = sharedCreationProjects as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceProductionUnits =
    sharedProductionUnits as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceProductionSubmissions =
    sharedProductionSubmissions as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceProductionReviews =
    sharedProductionReviews as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceProductionBills =
    sharedProductionBills as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceOnboardingApplications =
    sharedOnboardingApplications as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceBills = sharedBills as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceCreators = sharedCreators as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceWithdrawals = sharedWithdrawals as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceWallets = sharedWallets as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceRiskEvents = sharedRiskEvents as unknown as ReadonlyArray<Record<string, unknown>>;
  const sourceAudits = sharedAuditEvents as unknown as ReadonlyArray<Record<string, unknown>>;

  const normalizedTasks = useMemo<TaskRow[]>(() => {
    if (!sourceTasks.length) return fallbackTasks;
    return sourceTasks.map((task, index) => {
      const projectId = readString(task, "id", `PROJECT-${2400 + index}`);
      const projectUnits = sourceProductionUnits.filter(
        (unit) => readString(unit, "projectId") === projectId,
      );
      const currentUnitId = readString(task, "currentUnitId");
      const currentUnit =
        projectUnits.find((unit) => readString(unit, "id") === currentUnitId) ??
        projectUnits[0];
      const firstScript = currentUnit ? readRecord(currentUnit, "script") : {};
      const deadlines = projectUnits
        .map((unit) => readString(unit, "deliveryDeadline"))
        .filter(Boolean)
        .sort();
      const totalReward = projectUnits.reduce((sum, unit) => {
        const pricing = readRecord(unit, "pricing");
        return sum + readNumber(readRecord(pricing, "normal"), "amount", 0);
      }, 0);
      return {
        id: projectId,
        title: readString(task, "title", "未命名剧本项目"),
        summary: readString(task, "publicSummary", "暂无公开摘要"),
        fullBrief: readString(
          firstScript,
          "fullScript",
          "完整剧本由运营按试稿、十集批次录入，仅向当前执行者开放。",
        ),
        type: "剧本创作",
        contentType: "原创剧本",
        status: normalizeStatus(
          currentUnit
            ? readString(currentUnit, "status", readString(task, "status", "草稿"))
            : readString(task, "status", "草稿"),
        ),
        reward: totalReward,
        deadline: readString(task, "createdAt"),
        deliveryAt: deadlines.at(-1) ?? readString(task, "updatedAt"),
        applicants: 0,
        minStars: 0,
        maxRevisions: currentUnit ? readNumber(currentUnit, "maxRevisions", 2) : 2,
        format: ZIP_DELIVERY_FORMAT,
        assignedTo: currentUnit ? readString(currentUnit, "assignedCreatorId") || undefined : undefined,
      };
    });
  }, [sourceProductionUnits, sourceTasks]);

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

  const centralizedProductionPlans = useMemo<Record<string, ProductionUnit[]>>(() => {
    const plans: Record<string, ProductionUnit[]> = {};
    sourceTasks.forEach((project, projectIndex) => {
      const projectId = readString(project, "id");
      const projectUnits = sourceProductionUnits
        .filter((unit) => readString(unit, "projectId") === projectId)
        .sort((left, right) => readNumber(left, "sequence") - readNumber(right, "sequence"));
      const fallbackTask =
        normalizedTasks.find((task) => task.id === projectId) ?? fallbackTasks[0];
      plans[projectId] = projectUnits.length
        ? projectUnits.map((unit) => {
            const unitId = readString(unit, "id");
            const pricing = readRecord(unit, "pricing");
            const script = readRecord(unit, "script");
            const episodeRange = readRecord(unit, "episodeRange");
            const review = sourceProductionReviews.find(
              (item) => readString(item, "unitId") === unitId,
            );
            const bill = sourceProductionBills.find(
              (item) => readString(item, "unitId") === unitId,
            );
            const reviewDecision = review ? readString(review, "decision") : "";
            const unitStatus = readString(unit, "status");
            const reviewStatus: ProductionUnit["reviewStatus"] =
              reviewDecision === "approved" || unitStatus === "approved"
                ? "已通过"
                : reviewDecision === "rejected"
                  ? "已拒绝"
                  : reviewDecision === "revision" || unitStatus === "revision"
                    ? "返修中"
                    : unitStatus === "under_review"
                      ? "审核中"
                      : "待审核";
            const continuationDecision = readString(unit, "continuationDecision");
            const decision: ProductionUnit["decision"] | undefined =
              continuationDecision === "continue_same_creator"
                ? "原作者续作"
                : continuationDecision === "reassign"
                  ? "转给其他人"
                  : continuationDecision === "terminate_project"
                    ? "终止项目"
                    : undefined;
            const submissions = sourceProductionSubmissions
              .filter((submission) => readString(submission, "unitId") === unitId)
              .sort((left, right) => readNumber(right, "version") - readNumber(left, "version"));
            const fullScript = readString(script, "fullScript");
            const releasedAt = readString(script, "releasedAt");
            const uploadedAt = readString(script, "uploadedAt");
            const assignedCreatorId = readString(unit, "assignedCreatorId") || undefined;

            return {
              id: unitId,
              label: readString(unit, "label", "未命名批次"),
              episodeRange:
                readString(unit, "kind") === "trial"
                  ? readString(unit, "trialScope", "范围由运营配置")
                  : `第 ${readNumber(episodeRange, "start")}–${readNumber(episodeRange, "end")} 集`,
              status: bill
                ? normalizeStatus(readString(bill, "status", unitStatus))
                : normalizeStatus(unitStatus),
              scriptStatus: !fullScript
                ? "待补充"
                : releasedAt
                  ? "已录入"
                  : uploadedAt
                    ? "已预录"
                    : "待放行",
              normalPrice: readNumber(readRecord(pricing, "normal"), "amount", 0),
              rejectedPrice: readNumber(readRecord(pricing, "rejected"), "amount", 0),
              delayedPrice: readNumber(readRecord(pricing, "delayed"), "amount", 0),
              deadline: readString(unit, "deliveryDeadline"),
              assigneeId: assignedCreatorId,
              reviewStatus,
              decision,
              accessStatus: assignedCreatorId && releasedAt ? "有效" : "未开始",
              versions: submissions.map((submission) => {
                const file = readRecord(submission, "file");
                return {
                  version: `V${readNumber(submission, "version", 1)}`,
                  fileName: readString(file, "name", "submission.zip"),
                  submittedAt: readString(submission, "submittedAt"),
                  hash: readString(file, "sha256", "mock").slice(0, 18),
                  scan:
                    readString(file, "scanResult") === "clean"
                      ? "Mock 扫描与清单校验通过"
                      : `Mock 扫描：${readString(file, "scanResult", "待处理")}`,
                };
              }),
            };
          })
        : [createProductionPlan(fallbackTask, projectIndex)[0]];
    });
    return plans;
  }, [
    normalizedTasks,
    sourceProductionBills,
    sourceProductionReviews,
    sourceProductionSubmissions,
    sourceProductionUnits,
    sourceTasks,
  ]);

  const normalizedOnboardingApplications = useMemo<OnboardingApplication[]>(() => {
    if (!sourceOnboardingApplications.length) return fallbackOnboardingApplications;
    return sourceOnboardingApplications.map((application, applicationIndex) => {
      const creatorId = readString(application, "creatorId");
      const creator = sourceCreators.find((item) => readString(item, "id") === creatorId);
      const rawWorks = Array.isArray(application.works)
        ? (application.works as Array<Record<string, unknown>>)
        : [];
      const statusMap: Record<string, OnboardingApplication["status"]> = {
        pending_review: "待审核",
        supplement_requested: "补充材料",
        approved: "已通过",
        rejected: "已拒绝",
      };
      return {
        id: readString(application, "id", `ONB-${applicationIndex + 1}`),
        creatorId: creatorId || undefined,
        applicantName: creator
          ? readString(creator, "displayName", readString(creator, "name", creatorId))
          : creatorId || `申请人 ${applicationIndex + 1}`,
        region: creator
          ? readString(creator, "countryName", readString(creator, "countryCode", "地区待核验"))
          : "地区待核验",
        submittedAt: readString(application, "submittedAt"),
        status:
          statusMap[readString(application, "status")] ??
          (normalizeStatus(readString(application, "status")) as OnboardingApplication["status"]),
        works: rawWorks.map((work, workIndex) => {
          const file = readRecord(work, "file");
          const sizeBytes = readNumber(file, "sizeBytes");
          return {
            id: readString(work, "id", `WORK-${applicationIndex + 1}-${workIndex + 1}`),
            title: readString(work, "title", `历史作品 ${workIndex + 1}`),
            description: readString(work, "description", "未填写作品说明"),
            fileName: readString(file, "name", "portfolio.zip"),
            size: sizeBytes ? `${(sizeBytes / 1024 / 1024).toFixed(1)} MB` : "—",
            hash: readString(file, "sha256", "mock").slice(0, 18),
          };
        }),
      };
    });
  }, [sourceCreators, sourceOnboardingApplications]);

  const initialTaskRows = useMemo(() => {
    const existingIds = new Set(normalizedTasks.map((task) => task.id));
    return [
      ...normalizedTasks,
      ...taskStatusShowcase.filter((task) => !existingIds.has(task.id)),
    ];
  }, [normalizedTasks]);
  const [taskRows, setTaskRows] = useState<TaskRow[]>(initialTaskRows);
  const initialWorkflowTask =
    initialTaskRows.find((task) => ["审核中", "已提交", "创作中", "返修中"].includes(task.status)) ??
    initialTaskRows[0];
  const [selectedWorkflowTaskId, setSelectedWorkflowTaskId] = useState(
    initialWorkflowTask?.id ?? "",
  );
  const [selectedProductionUnitId, setSelectedProductionUnitId] = useState(() => {
    const initialProject = sourceTasks.find(
      (task) => readString(task, "id") === initialWorkflowTask?.id,
    );
    return (
      (initialProject ? readString(initialProject, "currentUnitId") : "") ||
      centralizedProductionPlans[initialWorkflowTask?.id ?? ""]?.[0]?.id ||
      "batch-1"
    );
  });
  const [productionPlans, setProductionPlans] = useState<Record<string, ProductionUnit[]>>(
    centralizedProductionPlans,
  );
  const [scriptEntryModes, setScriptEntryModes] = useState<
    Record<string, "preload_all" | "progressive">
  >(() =>
    Object.fromEntries(
      sourceTasks.map((task) => [
        readString(task, "id"),
        readString(task, "scriptProvisionMode") === "preloaded"
          ? "preload_all"
          : "progressive",
      ]),
    ),
  );
  const [assignmentModes, setAssignmentModes] = useState<
    Record<string, "continue" | "direct" | "pool">
  >({});
  const [selectedReplacementId, setSelectedReplacementId] = useState(
    normalizedCreators[0]?.id ?? "",
  );
  const [activeReviewTarget, setActiveReviewTarget] = useState<{
    taskId: string;
    unitId: string;
  } | null>(null);
  const [taskQuery, setTaskQuery] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("全部状态");
  const [taskPageMode, setTaskPageMode] = useState<"list" | "operations" | "review">("list");
  const [taskDialog, setTaskDialog] = useState<"form" | "preview" | null>(null);
  const [taskForm, setTaskForm] = useState<TaskForm>(createInitialTaskForm);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskFormError, setTaskFormError] = useState("");
  const [taskPublishAcknowledged, setTaskPublishAcknowledged] = useState(false);
  const [taskInviteQuery, setTaskInviteQuery] = useState("");
  const [taskInviteMinStars, setTaskInviteMinStars] = useState("全部星级");
  const [taskInviteSort, setTaskInviteSort] = useState<"desc" | "asc">("desc");
  const [contractStates, setContractStates] = useState<
    Record<string, "待签约" | "已签约">
  >({});
  const [contractPreviewOpen, setContractPreviewOpen] = useState(false);
  const [contractTermsAcknowledged, setContractTermsAcknowledged] = useState(false);
  const [contractSigningStep, setContractSigningStep] = useState<"terms" | "qr" | "signed">("terms");
  const [contractQrRefresh, setContractQrRefresh] = useState(0);
  const [messageTaskId, setMessageTaskId] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageImage, setMessageImage] = useState<TaskMessageImage | null>(null);
  const [fullScriptFile, setFullScriptFile] = useState<{
    name: string;
    size: string;
  } | null>(null);
  const [fullScriptUploading, setFullScriptUploading] = useState(false);
  const [terminationConfirmOpen, setTerminationConfirmOpen] = useState(false);
  const [terminationHistory, setTerminationHistory] = useState<
    Record<string, Array<{ at: string; reason: string; unitLabel: string }>>
  >({});

  const taskInviteCandidates = normalizedCreators
    .filter((creator) => {
      const query = taskInviteQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        creator.name.toLowerCase().includes(query) ||
        creator.id.toLowerCase().includes(query);
      const matchesStars =
        taskInviteMinStars === "全部星级" ||
        creator.stars >= Number(taskInviteMinStars);
      return matchesQuery && matchesStars;
    })
    .sort((a, b) =>
      taskInviteSort === "desc"
        ? b.stars - a.stars || b.completed - a.completed
        : a.stars - b.stars || b.completed - a.completed,
    );

  const [reviewAction, setReviewAction] = useState<ReviewForm["action"] | null>(null);
  const [reviewForm, setReviewForm] = useState<ReviewForm>({
    action: "approve",
    reason: "",
    category: "",
    deadline: "",
    score: "4.5",
  });
  const [reviewError, setReviewError] = useState("");
  const [reviewAttachment, setReviewAttachment] = useState<{
    name: string;
    size: number;
  } | null>(null);
  const [reviewOutcome, setReviewOutcome] = useState("待审核");

  const [selectedCreatorId, setSelectedCreatorId] = useState(normalizedCreators[0]?.id ?? "");
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedOnboardingId, setSelectedOnboardingId] = useState(
    normalizedOnboardingApplications[0]?.id ?? "",
  );
  const [onboardingStatuses, setOnboardingStatuses] = useState<
    Record<string, OnboardingApplication["status"]>
  >({});
  const [onboardingReviewNote, setOnboardingReviewNote] = useState("");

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

  const updateProductionUnit = (
    taskId: string,
    unitId: string,
    patch: Partial<ProductionUnit>,
  ) => {
    setProductionPlans((current) => ({
      ...current,
      [taskId]: (current[taskId] ?? []).map((unit) =>
        unit.id === unitId ? { ...unit, ...patch } : unit,
      ),
    }));
  };

  const pageMeta = navigation.find((item) => item.id === activePage) ?? navigation[0];
  const pageAllowed = pageMeta.roles.includes(role);
  const selectedCreator =
    normalizedCreators.find((creator) => creator.id === selectedCreatorId) ?? normalizedCreators[0];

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
                  if (activeTasks[0]) {
                    setSelectedWorkflowTaskId(activeTasks[0].id);
                    setSelectedProductionUnitId(
                      productionPlans[activeTasks[0].id]?.[0]?.id ?? "batch-1",
                    );
                  }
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
                            setSelectedWorkflowTaskId(task.id);
                            setSelectedProductionUnitId(
                              productionPlans[task.id]?.[0]?.id ?? "batch-1",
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
    const filteredTasks = taskRows.filter((task) => {
      const matchesQuery =
        !taskQuery ||
        task.title.toLowerCase().includes(taskQuery.toLowerCase()) ||
        task.id.toLowerCase().includes(taskQuery.toLowerCase());
      const matchesStatus = taskStatusFilter === "全部状态" || task.status === taskStatusFilter;
      return matchesQuery && matchesStatus;
    });
    const selectedTask =
      taskRows.find((task) => task.id === selectedWorkflowTaskId) ?? taskRows[0];
    if (!selectedTask) return null;

    const selectedTaskIndex = Math.max(
      0,
      taskRows.findIndex((task) => task.id === selectedTask.id),
    );
    const plan =
      productionPlans[selectedTask.id] ?? createProductionPlan(selectedTask, selectedTaskIndex);
    const selectedUnit =
      plan.find((unit) => unit.id === selectedProductionUnitId) ?? plan[0];
    if (!selectedUnit) return null;

    const unitKey = `${selectedTask.id}:${selectedUnit.id}`;
    const assignmentMode = assignmentModes[unitKey] ?? (selectedUnit.id === "trial" ? "direct" : "continue");
    const selectedUnitIndex = plan.findIndex((unit) => unit.id === selectedUnit.id);
    const nextUnit = plan[selectedUnitIndex + 1];
    const assignee = normalizedCreators.find(
      (creator) => creator.id === selectedUnit.assigneeId,
    );
    const selectedReplacement = normalizedCreators.find(
      (creator) => creator.id === selectedReplacementId,
    );
    const reviewCanBeSubmitted = !["已通过", "已拒绝"].includes(selectedUnit.reviewStatus);
    const operationsCanDecide = ["已通过", "已拒绝"].includes(selectedUnit.reviewStatus);
    const batchLabels = ["第一阶段", "第二阶段", "第三阶段", "第四阶段", "第五阶段", "第六阶段"];
    const trialCandidates = normalizedCreators.slice(0, 3).map((creator, index) => ({
      creator: {
        ...creator,
        name: ["林知遥", "陈默", "许嘉言"][index] ?? creator.name,
        stars: [5, 4, 3][index] ?? creator.stars,
      },
      submittedAt: ["2026/08/01 15:42", "2026/08/01 16:08", "2026/08/01 17:20"][index],
      summary: ["人物节奏自然，格式完整", "人物完成度高，节奏略慢", "对白突出，结构需调整"][index],
    }));
    const selectTask = (task: TaskRow) => {
      setSelectedWorkflowTaskId(task.id);
      setTaskPageMode("review");
      const projectRecord = sourceTasks.find(
        (item) => readString(item, "id") === task.id,
      );
      setSelectedProductionUnitId(
        (projectRecord ? readString(projectRecord, "currentUnitId") : "") ||
          productionPlans[task.id]?.[0]?.id ||
          "batch-1",
      );
      if (!productionPlans[task.id]) {
        const taskIndex = Math.max(0, taskRows.findIndex((item) => item.id === task.id));
        setProductionPlans((current) => ({
          ...current,
          [task.id]: createProductionPlan(task, taskIndex),
        }));
      }
    };

    const openCreate = () =>
      attempt("task.write", "创建项目", "TASK:NEW", () => {
        setEditingTaskId(null);
        setTaskForm(createInitialTaskForm());
        setTaskInviteQuery("");
        setTaskInviteMinStars("全部星级");
        setTaskInviteSort("desc");
        setTaskFormError("");
        setTaskPublishAcknowledged(false);
        setTaskDialog("form");
      });

    const addProductionUnit = () =>
      attempt("task.write", "新增剧本批次", selectedTask.id, () => {
        const formalBatchCount = plan.filter((unit) => unit.id.startsWith("batch-")).length;
        const nextBatchNumber = formalBatchCount + 1;
        const newUnit: ProductionUnit = {
          id: `batch-${nextBatchNumber}`,
          label: batchLabels[nextBatchNumber - 1] ?? `第 ${nextBatchNumber} 阶段`,
          episodeRange: `第 ${(nextBatchNumber - 1) * 10 + 1}–${nextBatchNumber * 10} 集`,
          status: "未开始",
          scriptStatus:
            (scriptEntryModes[selectedTask.id] ?? "progressive") === "preload_all"
              ? "已预录"
              : "待补充",
          normalPrice: roundPrice(selectedTask.reward * (1 + nextBatchNumber * 0.04)),
          rejectedPrice: roundPrice(selectedTask.reward * 0.3),
          delayedPrice: roundPrice(selectedTask.reward * 0.82),
          deadline: "2026-08-28T10:00:00.000Z",
          reviewStatus: "待审核",
          accessStatus: "未开始",
          versions: [],
        };
        setProductionPlans((current) => ({
          ...current,
          [selectedTask.id]: [...(current[selectedTask.id] ?? plan), newUnit],
        }));
        setSelectedProductionUnitId(newUnit.id);
        setToast({
          tone: "success",
          title: `${newUnit.label}已加入生产计划`,
          detail:
            newUnit.scriptStatus === "已预录"
              ? "沿用预录全部剧本策略，正文仍未向创作者开放。"
              : "采用逐批补充策略，发布前需录入该批次剧本。",
        });
        recordAudit(
          "新增剧本批次",
          `${selectedTask.id}:${newUnit.id}`,
          "成功",
          `${newUnit.episodeRange} · ${newUnit.scriptStatus}`,
        );
      });

    const saveScript = () =>
      attempt("task.write", "录入批次剧本", unitKey, () => {
        updateProductionUnit(selectedTask.id, selectedUnit.id, {
          scriptStatus: selectedUnit.status === "未开始" ? "已预录" : "已录入",
        });
        setToast({
          tone: "success",
          title: `${selectedUnit.label}剧本已保存`,
          detail: "仅保存本地 Mock 状态；未上传至生产系统，也未向未授权创作者开放。",
        });
        recordAudit(
          "录入批次剧本",
          unitKey,
          "成功",
          `mode=${scriptEntryModes[selectedTask.id] ?? "progressive"} · MOCK`,
        );
      });

    const confirmAssignment = () =>
      attempt("candidate.assign", "分配剧本批次", unitKey, () => {
        if (assignmentMode === "continue") {
          const originalAssignee =
            selectedUnit.assigneeId ?? selectedTask.assignedTo ?? normalizedCreators[0]?.id;
          updateProductionUnit(selectedTask.id, selectedUnit.id, {
            assigneeId: originalAssignee,
            status: "已分配",
            accessStatus: "有效",
          });
          setToast({
            tone: "success",
            title: `${selectedUnit.label}已交由原作者继续制作`,
            detail: "剧本访问权限仅对当前执行者开放。",
          });
        } else if (assignmentMode === "direct") {
          updateProductionUnit(selectedTask.id, selectedUnit.id, {
            assigneeId: selectedReplacementId || undefined,
            status: "邀请中",
            accessStatus: "未开始",
          });
          setToast({
            tone: "success",
            title: `已向${selectedReplacement?.name ?? "所选创作者"}发送 Mock 邀请`,
            detail: "接受邀请后才开放当前批次剧本。",
          });
        } else {
          updateProductionUnit(selectedTask.id, selectedUnit.id, {
            assigneeId: undefined,
            status: "申请中",
            accessStatus: "未开始",
          });
          setToast({
            tone: "success",
            title: `${selectedUnit.label}已进入公开任务池`,
            detail: "申请者只能查看摘要；运营仍需唯一选定一名执行者。",
          });
        }
        recordAudit(
          "分配剧本批次",
          unitKey,
          "成功",
          `mode=${assignmentMode}; creator=${selectedReplacementId || "original"}`,
        );
      });

    const confirmContract = () =>
      attempt("task.write", "确认合同签约", selectedTask.id, () => {
        setContractStates((current) => ({
          ...current,
          [selectedTask.id]: "已签约",
        }));
        setToast({
          tone: "success",
          title: "合同已确认签署",
          detail: "正式制作批次可按计划放行，签约记录已进入任务时间线。",
        });
        recordAudit(
          "确认合同签约",
          selectedTask.id,
          "成功",
          `creator=${selectedUnit.assigneeId ?? "unassigned"}`,
        );
      });

    const reassignCurrentUnit = (mode: "direct" | "pool") =>
      attempt("candidate.assign", "异常任务重新指派", unitKey, () => {
        updateProductionUnit(selectedTask.id, selectedUnit.id, {
          assigneeId: mode === "direct" ? selectedReplacementId || undefined : undefined,
          status: mode === "direct" ? "邀请中" : "申请中",
          accessStatus: "未开始",
        });
        setToast({
          tone: "success",
          title:
            mode === "direct"
              ? `已向${selectedReplacement?.name ?? "所选创作者"}重新发出邀请`
              : "当前阶段已重新发布到任务池",
          detail: "原执行者的当前剧本权限已收回，已通过阶段不受影响。",
        });
        recordAudit(
          "异常任务重新指派",
          unitKey,
          "成功",
          `mode=${mode}; reason=OVERDUE_OR_REVISION_LIMIT; SCRIPT_ACCESS_REVOKED`,
        );
      });

    const openBatchReview = (action: ReviewForm["action"]) => {
      if (!reviewCanBeSubmitted) {
        setToast({
          tone: "info",
          title: "审核结论已锁定",
          detail: `${selectedUnit.label}当前结论为“${selectedUnit.reviewStatus}”，不会覆盖既有记录。`,
        });
        recordAudit(
          `重复内容审核·${action}`,
          unitKey,
          "幂等拦截",
          `existing=${selectedUnit.reviewStatus}`,
        );
        return;
      }
      attempt("review.decide", `内容审核·${action}`, unitKey, () => {
        setActiveReviewTarget({ taskId: selectedTask.id, unitId: selectedUnit.id });
        setReviewForm({
          action,
          reason: "",
          category: "",
          deadline: action === "revise" ? "2026-08-08T18:00" : "",
          score: action === "approve" ? "4.5" : "",
        });
        setReviewError("");
        setReviewAttachment(null);
        setReviewAction(action);
      });
    };

    const decideContinuation = (
      decision: NonNullable<ProductionUnit["decision"]>,
    ) =>
      attempt("task.write", `批次后续决策·${decision}`, unitKey, () => {
        if (!operationsCanDecide) {
          setToast({
            tone: "danger",
            title: "尚不能作出后续决策",
            detail: "必须等待内容审核提交最终的通过或拒绝结论。",
          });
          recordAudit(
            `批次后续决策·${decision}`,
            unitKey,
            "拒绝",
            `REVIEW_NOT_FINAL:${selectedUnit.reviewStatus}`,
          );
          return;
        }

        const previousAssignee = selectedUnit.assigneeId;
        setProductionPlans((current) => {
          const currentPlan = current[selectedTask.id] ?? plan;
          return {
            ...current,
            [selectedTask.id]: currentPlan.map((unit, index) => {
              if (unit.id === selectedUnit.id) {
                return {
                  ...unit,
                  decision,
                  accessStatus:
                    decision === "原作者续作" ? unit.accessStatus : ("已收回" as const),
                };
              }
              if (
                decision !== "原作者续作" &&
                previousAssignee &&
                unit.assigneeId === previousAssignee
              ) {
                return { ...unit, accessStatus: "已收回" as const };
              }
              if (index <= selectedUnitIndex) return unit;
              if (decision === "终止项目") {
                return {
                  ...unit,
                  status: "已终止",
                  scriptStatus: "已封存" as const,
                  accessStatus: "未开始" as const,
                };
              }
              if (unit.id === nextUnit?.id && decision === "原作者续作") {
                return {
                  ...unit,
                  assigneeId: previousAssignee,
                  status: "已分配",
                  accessStatus: "有效" as const,
                };
              }
              if (unit.id === nextUnit?.id && decision === "转给其他人") {
                return {
                  ...unit,
                  assigneeId: selectedReplacementId || undefined,
                  status: "邀请中",
                  accessStatus: "未开始" as const,
                };
              }
              return unit;
            }),
          };
        });

        setToast({
          tone: decision === "终止项目" ? "danger" : "success",
          title:
            decision === "原作者续作"
              ? `${nextUnit?.label ?? "下一批次"}已交由原作者继续`
              : decision === "转给其他人"
                ? `${nextUnit?.label ?? "下一批次"}将转给${selectedReplacement?.name ?? "其他创作者"}`
                : "项目后续批次已终止",
          detail:
            decision === "原作者续作"
              ? "当前批次已通过的报酬照常结算，下一批次权限已开放。"
              : "原执行者的全部剧本正文权限已立即收回；已通过批次仍照常结算。",
        });
        recordAudit(
          `批次后续决策·${decision}`,
          unitKey,
          "成功",
          decision === "转给其他人"
            ? `next=${nextUnit?.id ?? "none"}; creator=${selectedReplacementId}; SCRIPT_ACCESS_REVOKED`
            : `next=${nextUnit?.id ?? "none"}; SCRIPT_ACCESS_${decision === "终止项目" ? "REVOKED" : "CONTINUED"}`,
        );
      });

    const taskAuditRows = liveAudits
      .filter((event) => event.target.includes(selectedTask.id))
      .slice(0, 4);
    const scriptMode = scriptEntryModes[selectedTask.id] ?? "progressive";
    const reviewQueue = taskRows.filter((task) =>
      ["已提交", "审核中", "返修中"].includes(task.status),
    );

    if (taskPageMode === "list") {
      return (
        <div className="space-y-5">
          <SectionHeader
            eyebrow="Task management"
            title="任务管理"
            description="集中查看任务状态与结算配置，需要处理时再进入单个任务。"
            action={
              <button type="button" className={buttonStyles.primary} onClick={openCreate}>
                {hasPermission("task.write") ? (
                  <Plus className="h-4 w-4" />
                ) : (
                  <LockKeyhole className="h-4 w-4" />
                )}
                新建任务
              </button>
            }
          />

          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="flex flex-col gap-3 border-b border-[#e4e9e6] p-4 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
                <input
                  value={taskQuery}
                  onChange={(event) => setTaskQuery(event.target.value)}
                  className={cn(inputClass, "pl-10")}
                  placeholder="搜索任务名称或编号"
                  aria-label="搜索任务"
                />
              </div>
              <select
                value={taskStatusFilter}
                onChange={(event) => setTaskStatusFilter(event.target.value)}
                className={cn(inputClass, "sm:w-40")}
                aria-label="任务状态筛选"
              >
                {[
                  "全部状态",
                  "待发布审核",
                  "待选人",
                  "邀请中",
                  "申请中",
                  "创作中",
                  "已提交",
                  "审核中",
                  "返修中",
                  "已完成",
                  "已终止",
                ].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              <span className="whitespace-nowrap text-xs text-[#7a8681]">
                共 {filteredTasks.length} 个任务
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="bg-[#f8faf9] text-[11px] font-bold uppercase tracking-[0.08em] text-[#75817c]">
                  <tr>
                    <th className="px-5 py-3.5">任务</th>
                    <th className="px-4 py-3.5">阶段配置</th>
                    <th className="px-4 py-3.5">状态</th>
                    <th className="px-4 py-3.5">结算总额</th>
                    <th className="px-4 py-3.5">最终交付</th>
                    <th className="px-5 py-3.5 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0ee]">
                  {filteredTasks.map((task, taskIndex) => {
                    const taskPlan =
                      productionPlans[task.id] ?? createProductionPlan(task, taskIndex);
                    const configuredBatches = taskPlan.filter((unit) =>
                      unit.id.startsWith("batch-"),
                    );
                    const hasTrial = taskPlan.some((unit) => unit.id === "trial");
                    const totalAmount = taskPlan.reduce(
                      (sum, unit) => sum + unit.normalPrice,
                      0,
                    );
                    return (
                      <tr key={task.id} className="group transition hover:bg-[#fafcfb]">
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f2ee] text-[#17634d]">
                              <BookOpenCheck className="h-[18px] w-[18px]" />
                            </span>
                            <div className="min-w-0">
                              <p className="max-w-[330px] truncate text-sm font-bold text-[#24362e]">
                                {task.title}
                              </p>
                              <p className="mt-1 text-xs text-[#7a8681]">任务编号：{task.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-semibold text-[#34463d]">
                            {hasTrial ? "试稿 + " : ""}
                            {configuredBatches.length} 阶段
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <Badge tone={getStatusTone(task.status)} dot>
                              {task.status}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-xs text-[#7a8681]">当前任务：{task.status}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-bold text-[#263a31]">
                            {formatMoney(totalAmount)}
                          </p>
                          <p className="mt-1 text-xs text-[#7a8681]">按正常验收金额</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-semibold text-[#34463d]">
                            {formatDate(task.deliveryAt, true)}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className={cn(buttonStyles.secondary, "min-h-10 px-3.5")}
                              onClick={() => selectTask(task)}
                              aria-label={`进入${task.title}操作页`}
                            >
                              <Eye className="h-4 w-4" />
                              进入操作
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!filteredTasks.length && (
                <div className="flex min-h-52 flex-col items-center justify-center px-6 text-center">
                  <Inbox className="h-7 w-7 text-[#9aa59f]" />
                  <p className="mt-2 text-sm font-semibold text-[#52615a]">没有匹配任务</p>
                  <p className="mt-1 text-xs text-[#83908a]">调整搜索词或状态筛选后重试。</p>
                </div>
              )}
            </div>
          </section>
        </div>
      );
    }

    if (taskPageMode === "review") {
      const queue = reviewQueue.length ? reviewQueue : [selectedTask];
      const fileVersion = selectedUnit.versions[0];
      const submittedAt = fileVersion?.submittedAt || "2026-08-03T10:18:00.000Z";
      const projectOwner = assignee?.name ?? "李泽";
      const daysWaiting = selectedUnit.reviewStatus === "审核中" ? "24 小时" : "待处理";
      const isTrialReview = selectedUnit.id === "trial" || selectedUnit.label === "试稿";

      return (
        <div className="min-h-[calc(100vh-120px)] bg-[#f5f8f6] p-1 sm:p-2">
          <div className="mb-3 rounded-2xl border border-[#dfe4e1] bg-white px-4 py-3 shadow-[0_6px_20px_rgba(15,76,60,.04)]">
            <button
              type="button"
              className={cn(buttonStyles.secondary, "min-h-10 px-3.5")}
              onClick={() => {
                setTaskPageMode("list");
                setActivePage("tasks");
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              返回任务管理
            </button>
          </div>
          <div className="grid items-start gap-4 xl:grid-cols-[330px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-[#dfe4e1] bg-white p-3 shadow-[0_10px_30px_rgba(15,76,60,.06)] xl:sticky xl:top-5">
              <div className="px-1 py-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-[-0.02em] text-[#203129]">待审核队列</h2>
                  <span className="rounded-full bg-[#fff4d2] px-2 py-1 text-[11px] font-bold text-[#8a620e]">
                    {queue.length} 项
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#75817c]">优先展示等待时间长、或退回后重提的任务。</p>
                <div className="mt-3 border-t border-[#e8edea] pt-3">
                  <p className="mb-2 text-[11px] font-bold text-[#66746d]">审核阶段</p>
                  <div className="grid grid-cols-2 gap-2">
                    {plan.map((unit) => (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => setSelectedProductionUnitId(unit.id)}
                        className={cn(
                          "min-h-9 rounded-lg border px-2 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#16765b]/35",
                          selectedUnit.id === unit.id
                            ? "border-[#79aa98] bg-[#e8f4ef] text-[#155c46]"
                            : "border-[#dfe5e2] bg-white text-[#68766f] hover:border-[#aac4ba] hover:bg-[#f7faf8]",
                        )}
                      >
                        {unit.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative mt-3">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
                  <input
                    value={taskQuery}
                    onChange={(event) => setTaskQuery(event.target.value)}
                    className="h-10 w-full rounded-xl border border-[#d7ddd9] bg-white pl-9 pr-3 text-sm text-[#34463d] outline-none transition focus:border-[#16765b] focus:ring-2 focus:ring-[#16765b]/15"
                    placeholder="搜索项目或阶段"
                    aria-label="搜索审核项目"
                  />
                </div>
              </div>
              <div className="mt-3 border-t border-[#e8edf5] pt-2">
                {queue.map((task) => {
                  const taskPlan = productionPlans[task.id] ?? createProductionPlan(task, taskRows.indexOf(task));
                  const reviewUnit = taskPlan.find((unit) => unit.versions.length && !["已通过", "已拒绝"].includes(unit.reviewStatus)) ?? taskPlan.find((unit) => unit.versions.length) ?? taskPlan[0];
                  const active = task.id === selectedTask.id;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => selectTask(task)}
                      className={cn(
                        "group w-full rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16765b]/40",
                        active ? "border-[#94c4b2] bg-[#edf7f3]" : "border-transparent hover:border-[#dfe5e2] hover:bg-[#fafcfb]",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] text-[#75839c]">《{task.title}》 · {projectOwner}</p>
                          <p className="mt-1 truncate text-sm font-bold text-[#172945]">{reviewUnit?.label ?? "第一阶段"}</p>
                        </div>
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#267459]" />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge tone={task.status === "返修中" ? "purple" : "danger"}>{task.status === "返修中" ? "驳回后重提" : "逾期提交"}</Badge>
                        <span className="text-[11px] text-[#8591a8]">{formatDate(reviewUnit?.versions[0]?.submittedAt || task.deliveryAt, true)}</span>
                      </div>
                      <div className="mt-2 flex justify-between text-[11px] text-[#87928d]">
                        <span>{task.id}</span><span>已等待 {task.status === "审核中" ? "24h" : "12h"}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {isTrialReview ? (
              <section className="overflow-hidden rounded-2xl border border-[#dfe4e1] bg-white shadow-[0_10px_30px_rgba(15,76,60,.06)]">
                <header className="flex flex-col gap-3 border-b border-[#e2e7e4] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div>
                    <p className="text-xs text-[#718079]">《{selectedTask.title}》 · 试稿阶段</p>
                    <h1 className="mt-2 text-xl font-bold tracking-[-0.025em] text-[#17251f]">试稿候选人</h1>
                    <p className="mt-2 text-xs text-[#718079]">查看试稿内容后，从提交创作者中确认唯一入选人。</p>
                  </div>
                  <Badge tone="info">{trialCandidates.length} 份试稿</Badge>
                </header>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="border-b border-[#e3e8e5] bg-[#f8faf9] text-xs font-bold text-[#718079]">
                      <tr>
                        <th className="px-5 py-3.5">创作者</th>
                        <th className="px-5 py-3.5">星级</th>
                        <th className="px-5 py-3.5">提交时间</th>
                        <th className="px-5 py-3.5">试稿摘要</th>
                        <th className="px-5 py-3.5">结果</th>
                        <th className="px-5 py-3.5">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e7ece9]">
                      {trialCandidates.map(({ creator, submittedAt: candidateSubmittedAt, summary }, index) => {
                        const selected =
                          selectedReplacementId === creator.id ||
                          selectedUnit.assigneeId === creator.id ||
                          (!selectedReplacementId && !selectedUnit.assigneeId && index === 0);
                        return (
                          <tr key={creator.id} className={cn("transition-colors", selected ? "bg-[#fbfdfc]" : "hover:bg-[#fcfdfc]")}>
                            <td className="px-5 py-5">
                              <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dcece6] text-xs font-bold text-[#275b49]">
                                  {creator.name.slice(0, 1)}
                                </span>
                                <span className="font-bold text-[#2a3d34]">{creator.name}</span>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-5 py-5 font-semibold text-[#4f6259]">{creator.stars || "—"} 星</td>
                            <td className="whitespace-nowrap px-5 py-5 text-[#5f7068]">{candidateSubmittedAt}</td>
                            <td className="px-5 py-5 text-[#52645b]">{summary}</td>
                            <td className="px-5 py-5">
                              <Badge tone={selected ? "success" : "neutral"} dot>{selected ? "已入选" : "未入选"}</Badge>
                            </td>
                            <td className="px-5 py-5">
                              <div className="flex min-w-[280px] gap-2">
                                <button
                                  type="button"
                                  className={cn(buttonStyles.secondary, "min-h-9 flex-1 px-3")}
                                  onClick={() => setToast({ tone: "info", title: `${creator.name}的试稿文件`, detail: "试稿内容已打开预览，当前为本地 Mock 文件。" })}
                                >
                                  查看试稿
                                </button>
                                <button
                                  type="button"
                                  disabled={selected}
                                  className={cn(
                                    buttonStyles.primary,
                                    "min-h-9 flex-1 px-3",
                                    selected && "cursor-default bg-[#eef5f2] text-[#91aaa0] shadow-none hover:bg-[#eef5f2]",
                                  )}
                                  onClick={() => {
                                    setSelectedReplacementId(creator.id);
                                    setAssignmentModes((current) => ({ ...current, [unitKey]: "direct" }));
                                  }}
                                >
                                  {selected ? "当前唯一入选" : "选中此人"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : (
            <section className="overflow-hidden rounded-2xl border border-[#dfe4e1] bg-white shadow-[0_10px_30px_rgba(15,76,60,.06)]">
              <header className="border-b border-[#e2e7f0] px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#718079]">《{selectedTask.title}》 · 承接方：{projectOwner}</p>
                    <h1 className="mt-2 text-xl font-bold tracking-[-0.025em] text-[#17251f]">{selectedTask.title} V3</h1>
                    <p className="mt-2 text-xs text-[#718079]">提交时间：{formatDate(submittedAt, true)}　截止时间：{formatDate(selectedUnit.deadline, true)}　项目负责人：李泽</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="warning" dot>{selectedUnit.reviewStatus === "返修中" ? "待重提" : "待审核"}</Badge>
                    <Badge tone="danger">逾期提交</Badge>
                  </div>
                </div>
              </header>

              <div className="space-y-6 px-5 py-5 sm:px-6">
                <section>
                  <h2 className="text-sm font-bold text-[#1d2e27]">阶段信息</h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ["提交版本", fileVersion?.version ?? "V3"],
                      ["文件大小", "5.1 GB"],
                      ["等待审核", daysWaiting],
                      ["剧本版本", "V2.1"],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl border border-[#dfe5e2] bg-[#f8faf9] px-3 py-3">
                        <p className="text-[11px] text-[#7a8681]">{label}</p>
                        <p className="mt-2 text-sm font-bold text-[#24362e]">{value}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h2 className="text-sm font-bold text-[#1d2e27]">本阶段交付要求</h2>
                  <div className="mt-3 rounded-xl bg-[#f8faf9] px-3 py-3 text-sm text-[#68756f]">{selectedTask.summary || selectedTask.fullBrief}</div>
                </section>

                <section>
                  <h2 className="text-sm font-bold text-[#1d2e27]">最新交付文件</h2>
                  <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#dfe5e2] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e4f1ec] text-[#17664f]"><Archive className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#2b3d35]">{fileVersion?.fileName ?? "古董店完整成片_V3.zip"}</p>
                        <p className="mt-1 text-[11px] text-[#7a8681]">5.1 GB · {formatDate(submittedAt, true)} · ZIP 压缩包</p>
                      </div>
                    </div>
                    <button type="button" className="h-9 shrink-0 rounded-lg border border-[#c7d1cd] px-3 text-sm font-bold text-[#26352f] transition hover:border-[#9fb2ab] hover:bg-[#f6f8f7]" onClick={() => setToast({ tone: "info", title: "交付包下载已开始", detail: "当前为本地 Mock 文件，不会触发真实下载。" })}>
                      <Download className="mr-2 inline h-4 w-4" />下载交付包
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-[#718079]"><strong className="text-[#34463d]">提交说明：</strong>已根据两次审核意见完成修改。</p>
                </section>

                <section>
                  <h2 className="text-sm font-bold text-[#1d2e27]">版本与审核记录</h2>
                  <div className="mt-3 space-y-3">
                    {(selectedUnit.versions.length ? selectedUnit.versions : [{ version: "V3", fileName: "当前交付", submittedAt, hash: "", scan: "等待审核" }]).map((version, index) => (
                      <div key={`${version.version}-${index}`} className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#dfe5e2] bg-[#f8faf9] text-xs font-bold text-[#65736c]">{version.version}</span>
                        <div className="pt-1">
                          <p className="text-sm font-bold text-[#263858]">{index === 0 ? "待审核（逾期提交）" : "已驳回"} · {formatDate(version.submittedAt, true)}</p>
                          <p className="mt-1 text-xs text-[#8490a8]">{index === 0 ? "等待审核" : "第 31 集缺少闪烁"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <footer className="flex flex-col gap-3 border-t border-[#e2e7f0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs text-[#7b89a3]">审核结果仅影响当前阶段，其他阶段可继续独立提交与审核。</p>
                <div className="flex gap-2 sm:shrink-0">
                  <button type="button" className={cn(buttonStyles.secondary, "min-h-10")} onClick={() => openBatchReview("revise")}><RefreshCcw className="h-4 w-4" />驳回修改</button>
                  <button type="button" className={cn(buttonStyles.primary, "min-h-10 bg-[#2d8f6e] hover:bg-[#267459]")} onClick={() => openBatchReview("approve")}><Check className="h-4 w-4" />审核通过</button>
                </div>
              </footer>
            </section>
            )}
          </div>
        </div>
      );
    }

    if (taskPageMode === "operations") {
      const needsAssignment = !selectedUnit.assigneeId;
      const hasSubmission = selectedUnit.versions.length > 0;
      const reviewFinished = ["已通过", "已拒绝"].includes(selectedUnit.reviewStatus);
      const contractStatus =
        contractStates[selectedTask.id] ??
        (/创作中|已提交|审核中|返修中|已完成/.test(selectedTask.status) ||
        hasSubmission
          ? "已签约"
          : "待签约");
      const contractSigned = contractStatus === "已签约";
      const currentStep = needsAssignment
        ? 2
        : !contractSigned
          ? 3
          : !hasSubmission || !reviewFinished || nextUnit
            ? 4
            : 5;
      const stepLabels = ["发布", "试稿选人", "合同签约", "分阶段制作", "全部审核"];

      return (
        <div className="space-y-5">
          <SectionHeader
            eyebrow={`${selectedTask.id} · 任务操作`}
            title={selectedTask.title}
            description={selectedTask.summary}
            action={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={buttonStyles.secondary}
                  onClick={() => {
                    setTaskPageMode("list");
                    setActivePage("tasks");
                  }}
                >
                  返回任务管理
                </button>
              </div>
            }
          />

          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={getStatusTone(selectedTask.status)} dot>
                  {selectedTask.status}
                </Badge>
                <span className="text-xs text-[#76837d]">
                  共 {plan.length} 阶段 · 当前 {selectedUnit.label}
                </span>
              </div>
              <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
                {stepLabels.map((label, index) => {
                  const stepNumber = index + 1;
                  const complete = stepNumber < currentStep;
                  const active = stepNumber === currentStep;
                  return (
                    <div key={label} className="flex min-w-0 items-center gap-1.5">
                      {index > 0 && (
                        <span
                          className={cn(
                            "h-px w-3 sm:w-7",
                            complete || active ? "bg-[#75aa97]" : "bg-[#dce3df]",
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                          complete
                            ? "bg-[#17634d] text-white"
                            : active
                              ? "bg-[#dcefe7] text-[#135740]"
                              : "bg-[#edf1ef] text-[#85918b]",
                        )}
                      >
                        {complete ? <Check className="h-3.5 w-3.5" /> : stepNumber}
                      </span>
                      <span
                        className={cn(
                          "hidden text-xs font-semibold lg:block",
                          active ? "text-[#24473a]" : "text-[#85918b]",
                        )}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto border-t border-[#e7ebe9] bg-[#f8faf9] px-4 py-3">
              {plan.map((unit, index) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setSelectedProductionUnitId(unit.id)}
                  className={cn(
                    "flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#16765b]",
                    selectedUnit.id === unit.id
                      ? "border-[#7fb09e] bg-white text-[#175a45] shadow-[0_1px_2px_rgba(15,23,42,.06)]"
                      : "border-transparent text-[#69766f] hover:border-[#dce3df] hover:bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full text-[10px]",
                      selectedUnit.id === unit.id
                        ? "bg-[#17634d] text-white"
                        : "bg-[#e4eae7] text-[#6d7a73]",
                    )}
                  >
                    {index + 1}
                  </span>
                  {unit.label}
                  <span className="hidden text-[10px] font-normal opacity-60 2xl:inline">
                    ({unit.episodeRange} · {formatDate(unit.deadline)})
                  </span>
                  <span className="text-[10px] font-medium opacity-60">{unit.status}</span>
                </button>
              ))}
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="border-b border-[#e5e9e7] px-5 py-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#6c7972]">
                  当前待办
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold tracking-[-0.02em] text-[#203129]">
                      {needsAssignment
                        ? "为本卡选择执行者"
                        : !contractSigned
                          ? "完成合同签约"
                          : !hasSubmission
                            ? "等待创作者提交"
                          : !reviewFinished
                            ? "审核本次交付"
                            : nextUnit
                              ? "确认下一阶段如何继续"
                              : "本任务已处理完成"}
                    </h2>
                    <p className="mt-1 text-sm text-[#6f7c76]">
                      {needsAssignment
                        ? "选择一种分配方式并确认，剧本随后只对执行者开放。"
                        : !contractSigned
                          ? "试稿人选已确认；合同签署后再开放正式制作内容。"
                          : !hasSubmission
                            ? `${assignee?.name ?? "执行者"}已接单，截止时间为 ${formatDate(selectedUnit.deadline, true)}。`
                          : !reviewFinished
                            ? "只需在通过、返修或驳回中选择一个结论。"
                            : nextUnit
                              ? `本卡结论为"${selectedUnit.reviewStatus}"，当前阶段审核完成，确认后续安排。`
                            : "全部阶段均已完成。"}
                    </p>
                  </div>
                  <Badge
                    tone={
                      needsAssignment
                        ? "warning"
                        : !contractSigned
                          ? "warning"
                          : !hasSubmission
                            ? "info"
                          : reviewFinished
                            ? "success"
                            : "purple"
                    }
                    dot
                  >
                    {needsAssignment
                      ? "待分配"
                      : !contractSigned
                        ? contractStatus
                        : !hasSubmission
                          ? "进行中"
                        : selectedUnit.reviewStatus}
                  </Badge>
                </div>
              </div>

              <div className="p-5">
                {selectedUnit.id === "trial" ? (
                  <section className="overflow-hidden rounded-2xl border border-[#dce3df] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e8e5] bg-[#f8faf9] px-4 py-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#2b3d35]">试稿候选人</h3>
                        <p className="mt-1 text-xs text-[#75817c]">查看试稿内容后，从提交用户中确认唯一入选人。</p>
                      </div>
                      <Badge tone="info">{trialCandidates.length} 份试稿</Badge>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-[#fbfcfb] text-xs font-bold text-[#718079]">
                          <tr>
                            <th className="px-4 py-3">创作者</th>
                            <th className="px-4 py-3">星级</th>
                            <th className="px-4 py-3">提交时间</th>
                            <th className="px-4 py-3">试稿摘要</th>
                            <th className="px-4 py-3">结果</th>
                            <th className="px-4 py-3 text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e7ece9]">
                          {trialCandidates.map(({ creator, submittedAt, summary }, index) => {
                            const selected = selectedReplacementId === creator.id || selectedUnit.assigneeId === creator.id || (!selectedUnit.assigneeId && index === 0);
                            return (
                              <tr key={creator.id} className={cn("transition", selected && "bg-[#fbfdfc]")}>
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dcece6] text-xs font-bold text-[#275b49]">{creator.name.slice(0, 1)}</span>
                                    <span className="font-bold text-[#2a3d34]">{creator.name}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-4 font-semibold text-[#8a620e]">{creator.stars || "—"} 星</td>
                                <td className="px-4 py-4 whitespace-nowrap text-[#5f7068]">{submittedAt}</td>
                                <td className="px-4 py-4 text-[#52645b]">{summary}</td>
                                <td className="px-4 py-4"><Badge tone={selected ? "success" : "neutral"} dot>{selected ? "已入选" : "未入选"}</Badge></td>
                                <td className="px-4 py-4">
                                  <div className="flex justify-end gap-2">
                                    <button type="button" className={cn(buttonStyles.secondary, "min-h-9 px-3")} onClick={() => setToast({ tone: "info", title: `${creator.name}的试稿文件`, detail: "试稿内容已打开预览，当前为本地 Mock 文件。" })}>查看试稿</button>
                                    <button type="button" className={cn(selected ? buttonStyles.quiet : buttonStyles.primary, "min-h-9 min-w-[116px] px-3")} onClick={() => { setSelectedReplacementId(creator.id); setAssignmentModes((current) => ({ ...current, [unitKey]: "direct" })); }}>
                                      {selected ? "当前唯一入选" : "选中此人"}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex justify-end border-t border-[#e7ece9] bg-[#fbfcfb] px-4 py-3">
                      <button type="button" className={buttonStyles.primary} onClick={confirmAssignment}>
                        <UserCheck className="h-4 w-4" />确认试稿人选并发起签约
                      </button>
                    </div>
                  </section>
                ) : needsAssignment ? (
                  <div className="space-y-4">
                    <section className="overflow-hidden rounded-2xl border border-[#dce3df] bg-[#f8faf9]">
                      <div className="flex items-center justify-between border-b border-[#e3e8e5] px-4 py-3">
                        <div>
                          <h3 className="text-sm font-bold text-[#2b3d35]">报名与试稿候选</h3>
                          <p className="mt-1 text-xs text-[#75817c]">先查看试稿文件，再唯一选定一名制作人。</p>
                        </div>
                        <Badge tone="info">{Math.min(3, normalizedCreators.length)} 份试稿</Badge>
                      </div>
                      <div className="divide-y divide-[#e7ece9]">
                        {normalizedCreators.slice(0, 3).map((creator, index) => {
                          const selected = selectedReplacementId === creator.id;
                          return (
                            <div
                              key={creator.id}
                              className={cn(
                                "flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center",
                                selected && "bg-[#edf7f3]",
                              )}
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dcece6] text-xs font-bold text-[#275b49]">
                                {creator.name.slice(0, 1)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className="text-sm text-[#2a3d34]">{creator.name}</strong>
                                  <span className="text-xs font-semibold text-[#8a620e]">★ {creator.stars || "未评级"}</span>
                                  {index === 0 ? <Badge tone="success">推荐</Badge> : null}
                                </div>
                                <p className="mt-1 truncate text-xs text-[#75817c]">
                                  试稿_{creator.name}_V1.zip · 按时率 {creator.onTimeRate}% · KYC {creator.kycStatus}
                                </p>
                              </div>
                              <div className="flex shrink-0 gap-2">
                                <button
                                  type="button"
                                  className={cn(buttonStyles.quiet, "min-h-9 px-3")}
                                  onClick={() =>
                                    setToast({
                                      tone: "info",
                                      title: `${creator.name}的试稿文件`,
                                      detail: "试稿 ZIP 已通过 Mock 文件扫描，可进入版本记录查看。",
                                    })
                                  }
                                >
                                  <Eye className="h-4 w-4" />
                                  查看试稿
                                </button>
                                <button
                                  type="button"
                                  className={cn(
                                    selected ? buttonStyles.primary : buttonStyles.secondary,
                                    "min-h-9 px-3",
                                  )}
                                  onClick={() => {
                                    setSelectedReplacementId(creator.id);
                                    setAssignmentModes((current) => ({
                                      ...current,
                                      [unitKey]: "direct",
                                    }));
                                  }}
                                >
                                  {selected ? "已选定" : "选为制作人"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {[
                        { value: "continue" as const, label: "原作者继续" },
                        { value: "direct" as const, label: "指定创作者" },
                        { value: "pool" as const, label: "公开招募" },
                      ].map((mode) => (
                        <button
                          key={mode.value}
                          type="button"
                          onClick={() =>
                            setAssignmentModes((current) => ({
                              ...current,
                              [unitKey]: mode.value,
                            }))
                          }
                          className={cn(
                            "min-h-12 rounded-xl border px-3 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#16765b]",
                            assignmentMode === mode.value
                              ? "border-[#7eae9c] bg-[#edf7f3] text-[#155a45]"
                              : "border-[#dce3df] bg-white text-[#58665f] hover:bg-[#f8faf9]",
                          )}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                    {assignmentMode === "direct" && (
                      <Field label="选择创作者">
                        <select
                          value={selectedReplacementId}
                          onChange={(event) => setSelectedReplacementId(event.target.value)}
                          className={inputClass}
                        >
                          {normalizedCreators.map((creator) => (
                            <option key={creator.id} value={creator.id}>
                              {creator.name} · {creator.stars || "未评级"} 星 · 按时率{" "}
                              {creator.onTimeRate}%
                            </option>
                          ))}
                        </select>
                      </Field>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        className={buttonStyles.primary}
                        onClick={confirmAssignment}
                      >
                        <UserCheck className="h-4 w-4" />
                        确认分配
                      </button>
                    </div>
                  </div>
                ) : null}

                {!needsAssignment && !contractSigned && (
                  <div className="rounded-2xl border border-[#dfcf9e] bg-[#fff9e9] p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <FileCheck2 className="h-5 w-5 text-[#8a681c]" />
                          <h3 className="font-bold text-[#5f4a19]">合同待签约</h3>
                        </div>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-[#75602b]">
                          已确认制作人 {assignee?.name ?? selectedUnit.assigneeId}。请核对报酬、交付节点与权利条款，签约后再开放正式剧本。
                        </p>
                      </div>
                      <Badge tone="warning">{contractStatus}</Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        className={buttonStyles.secondary}
                        onClick={() => {
                          setContractTermsAcknowledged(false);
                          setContractSigningStep("terms");
                          setContractPreviewOpen(true);
                        }}
                      >
                        查看合同
                      </button>
                      <button
                        type="button"
                        className={buttonStyles.primary}
                        onClick={() => {
                          setContractTermsAcknowledged(false);
                          setContractSigningStep("terms");
                          setContractPreviewOpen(true);
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        确认签约完成
                      </button>
                    </div>
                  </div>
                )}

                {!needsAssignment && contractSigned && !hasSubmission && (
                  <div className="rounded-2xl border border-[#dce3df] bg-[#f8faf9] p-5">
                    <div className="grid gap-4 sm:grid-cols-3">
                      {[
                        ["执行者", assignee?.name ?? selectedUnit.assigneeId ?? "—"],
                        ["交付截止", formatDate(selectedUnit.deadline, true)],
                        ["剧本权限", selectedUnit.accessStatus],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <p className="text-xs text-[#7a8681]">{label}</p>
                          <p className="mt-1 text-sm font-bold text-[#304139]">{value}</p>
                        </div>
                      ))}
                    </div>

                    {/* 上传完整剧本 */}
                    <div className="mt-5 rounded-xl border border-dashed border-[#b8cec3] bg-[#f6faf8] p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e4f1ec] text-[#17664f]">
                          <UploadCloud className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#2b473b]">
                            {fullScriptFile ? `已上传：${fullScriptFile.name}` : "上传完整剧本"}
                          </p>
                          <p className="mt-0.5 text-xs text-[#74817b]">
                            {fullScriptFile
                              ? `${fullScriptFile.size} · ${fullScriptUploading ? "上传中..." : "已就绪"}`
                              : "TXT、MD、DOC、DOCX、PDF · 最大 20 MB"}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          {fullScriptFile && (
                            <button
                              type="button"
                              className={cn(buttonStyles.quiet, "min-h-9 px-3 text-[#9b3630]")}
                              onClick={() => setFullScriptFile(null)}
                            >
                              移除
                            </button>
                          )}
                          <label className={cn(buttonStyles.secondary, "min-h-9 cursor-pointer px-3")}>
                            {fullScriptFile ? "重新选择" : "选择文件"}
                            <input
                              type="file"
                              accept={SCRIPT_FILE_ACCEPT}
                              className="sr-only"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) {
                                  if (file.size > MAX_SCRIPT_FILE_SIZE) {
                                    setToast({
                                      tone: "danger",
                                      title: "文件过大",
                                      detail: "最大支持 20 MB。",
                                    });
                                    event.target.value = "";
                                    return;
                                  }
                                  setFullScriptFile({
                                    name: file.name,
                                    size: formatUploadSize(file.size),
                                  });
                                  setFullScriptUploading(true);
                                  setTimeout(() => {
                                    setFullScriptUploading(false);
                                    updateProductionUnit(selectedTask.id, selectedUnit.id, {
                                      scriptStatus: "已录入",
                                    });
                                    setToast({
                                      tone: "success",
                                      title: "剧本上传完成",
                                      detail: `${selectedUnit.label}剧本已录入，脚本状态更新为"已录入"。`,
                                    });
                                    recordAudit(
                                      "上传完整剧本",
                                      unitKey,
                                      "成功",
                                      `file=${file.name}`,
                                    );
                                  }, 800);
                                }
                                event.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <p className="mt-5 flex items-center gap-2 text-sm text-[#65736c]">
                      <Clock3 className="h-4 w-4 text-[#2c755d]" />
                      当前无需操作，提交后会自动进入审核。
                    </p>
                    <details className="mt-5 rounded-xl border border-[#e3d3a5] bg-[#fffaf0] p-4">
                      <summary className="cursor-pointer text-sm font-bold text-[#6f571d]">
                        逾期或返修超限时进行异常处置
                      </summary>
                      <p className="mt-2 text-xs leading-5 text-[#806c3c]">
                        可收回当前执行者权限，并重新定向邀请或重新发布当前阶段；已通过阶段与结算记录保持不变。
                      </p>

                      {/* 终止合作按钮 */}
                      <div className="mt-4 border-t border-[#e8d7a0] pt-4">
                        <button
                          type="button"
                          className={cn(buttonStyles.danger, "w-full")}
                          onClick={() => setTerminationConfirmOpen(true)}
                        >
                          <Ban className="h-4 w-4" />
                          终止合作
                        </button>
                      </div>

                      {/* 终止合作确认弹窗 */}
                      {terminationConfirmOpen && (
                        <div className="mt-4 rounded-xl border border-[#efc1bd] bg-[#fff5f4] p-4">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 shrink-0 text-[#b42318]" />
                            <p className="text-sm font-bold text-[#a22a22]">
                              确认终止与 {assignee?.name ?? selectedUnit.assigneeId} 的合作？
                            </p>
                          </div>
                          <p className="mt-2 text-xs leading-5 text-[#8c342c]">
                            此操作将收回当前执行者对 {selectedUnit.label} 的剧本权限。历史提交记录和已通过阶段的结算不受影响。
                          </p>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              className={buttonStyles.secondary}
                              onClick={() => setTerminationConfirmOpen(false)}
                            >
                              取消
                            </button>
                            <button
                              type="button"
                              className={buttonStyles.danger}
                              onClick={() => {
                                updateProductionUnit(selectedTask.id, selectedUnit.id, {
                                  assigneeId: undefined,
                                  status: "已终止",
                                  accessStatus: "已收回",
                                });
                                setTerminationHistory((current) => ({
                                  ...current,
                                  [selectedTask.id]: [
                                    ...(current[selectedTask.id] ?? []),
                                    {
                                      at: new Date().toISOString(),
                                      reason: "运营主动终止合作",
                                      unitLabel: selectedUnit.label,
                                    },
                                  ],
                                }));
                                setTerminationConfirmOpen(false);
                                setToast({
                                  tone: "success",
                                  title: "合作已终止",
                                  detail: `${selectedUnit.label}的执行权限已收回，后续可重新分配。`,
                                });
                                recordAudit(
                                  "终止合作",
                                  unitKey,
                                  "成功",
                                  `creator=${assignee?.name ?? selectedUnit.assigneeId}; unit=${selectedUnit.label}`,
                                );
                              }}
                            >
                              <Ban className="h-4 w-4" />
                              确认终止
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 重新分配选项（终止后） */}
                      {!selectedUnit.assigneeId && selectedUnit.status === "已终止" && (
                        <div className="mt-4 border-t border-[#e8d7a0] pt-4">
                          <p className="mb-3 text-xs font-semibold text-[#6f571d]">
                            合作已终止，请选择后续操作：
                          </p>
                          <Field label="选择创作者">
                            <select
                              value={selectedReplacementId}
                              onChange={(event) => setSelectedReplacementId(event.target.value)}
                              className={cn(inputClass, "mt-1")}
                            >
                              {normalizedCreators.map((creator) => (
                                <option key={creator.id} value={creator.id}>
                                  {creator.name} · {creator.stars || "未评级"} 星
                                </option>
                              ))}
                            </select>
                          </Field>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              className={buttonStyles.secondary}
                              onClick={() => reassignCurrentUnit("direct")}
                            >
                              定向邀请人员
                            </button>
                            <button
                              type="button"
                              className={buttonStyles.warning}
                              onClick={() => reassignCurrentUnit("pool")}
                            >
                              重新发布到任务池
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 原有：非终止状态下的重新指派 */}
                      {!(selectedUnit.assigneeId === undefined && selectedUnit.status === "已终止") && (
                        <>
                          <Field label="重新指派人员">
                            <select
                              value={selectedReplacementId}
                              onChange={(event) => setSelectedReplacementId(event.target.value)}
                              className={cn(inputClass, "mt-3")}
                            >
                              {normalizedCreators.map((creator) => (
                                <option key={creator.id} value={creator.id}>
                                  {creator.name} · {creator.stars || "未评级"} 星
                                </option>
                              ))}
                            </select>
                          </Field>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              className={buttonStyles.secondary}
                              onClick={() => reassignCurrentUnit("direct")}
                            >
                              重新定向邀请
                            </button>
                            <button
                              type="button"
                              className={buttonStyles.warning}
                              onClick={() => reassignCurrentUnit("pool")}
                            >
                              重新发布到任务池
                            </button>
                          </div>
                        </>
                      )}

                      {/* 终止历史 */}
                      {terminationHistory[selectedTask.id]?.length > 0 && (
                        <div className="mt-4 border-t border-[#e8d7a0] pt-4">
                          <p className="text-xs font-semibold text-[#6f571d]">终止历史</p>
                          {terminationHistory[selectedTask.id]?.map((entry, index) => (
                            <div key={index} className="mt-2 flex items-center gap-2 text-xs text-[#806c3c]">
                              <Ban className="h-3 w-3 shrink-0" />
                              <span>
                                {entry.unitLabel} · {formatDate(entry.at, true)} · {entry.reason}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </details>
                  </div>
                )}

                {!needsAssignment && hasSubmission && !reviewFinished && (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-3 rounded-2xl border border-[#dce3df] bg-[#f8faf9] p-4 sm:flex-row sm:items-center">
                      <Archive className="h-5 w-5 shrink-0 text-[#2d735c]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#2b3d35]">
                          {selectedUnit.versions[0]?.fileName}
                        </p>
                        <p className="mt-1 text-xs text-[#75817c]">
                          {selectedUnit.versions[0]?.version} ·{" "}
                          {formatDate(selectedUnit.versions[0]?.submittedAt ?? "", true)}
                        </p>
                      </div>
                      <Badge tone="success">{selectedUnit.versions[0]?.scan}</Badge>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        className={buttonStyles.primary}
                        onClick={() => openBatchReview("approve")}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        通过
                      </button>
                      <button
                        type="button"
                        className={buttonStyles.secondary}
                        onClick={() => openBatchReview("revise")}
                      >
                        <RefreshCcw className="h-4 w-4" />
                        要求返修
                      </button>
                      <button
                        type="button"
                        className={buttonStyles.warning}
                        onClick={() => openBatchReview("reject")}
                      >
                        <XCircle className="h-4 w-4" />
                        驳回
                      </button>
                    </div>
                  </div>
                )}

                {reviewFinished && nextUnit && (
                  <div className="space-y-4">
                    <Field label="换人时选择新创作者">
                      <select
                        value={selectedReplacementId}
                        onChange={(event) => setSelectedReplacementId(event.target.value)}
                        className={inputClass}
                      >
                        {normalizedCreators.map((creator) => (
                          <option key={creator.id} value={creator.id}>
                            {creator.name} · {creator.stars || "未评级"} 星
                          </option>
                        ))}
                      </select>
                    </Field>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        className={buttonStyles.primary}
                        onClick={() => decideContinuation("原作者续作")}
                      >
                        原作者继续
                      </button>
                      <button
                        type="button"
                        className={buttonStyles.secondary}
                        onClick={() => decideContinuation("转给其他人")}
                      >
                        转给其他人
                      </button>
                      <button
                        type="button"
                        className={buttonStyles.warning}
                        onClick={() => decideContinuation("终止项目")}
                      >
                        终止后续
                      </button>
                    </div>
                  </div>
                )}

                {reviewFinished && !nextUnit && (
                  <div className="flex min-h-36 flex-col items-center justify-center text-center">
                    <CheckCircle2 className="h-8 w-8 text-[#267459]" />
                    <p className="mt-3 text-base font-bold text-[#294137]">全部阶段已处理完成</p>
                    <p className="mt-1 text-sm text-[#75817c]">结算结果可在结算中心查看。</p>
                  </div>
                )}
              </div>
            </section>

            <aside className="space-y-5">
              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#7a8681]">当前阶段</p>
                    <h3 className="mt-1 text-lg font-bold text-[#22352c]">
                      {selectedUnit.label}
                    </h3>
                  </div>
                  <Badge tone={getStatusTone(selectedUnit.status)}>{selectedUnit.status}</Badge>
                </div>
                <dl className="mt-5 space-y-3">
                  {[
                    ["范围", selectedUnit.episodeRange],
                    ["正常结算", formatMoney(selectedUnit.normalPrice)],
                    ["逾期结算", formatMoney(selectedUnit.delayedPrice)],
                    ["驳回结算", formatMoney(selectedUnit.rejectedPrice)],
                    ["截止时间", formatDate(selectedUnit.deadline, true)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 text-sm">
                      <dt className="text-[#7a8681]">{label}</dt>
                      <dd className="text-right font-semibold text-[#35473e]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <details className={cn(cardClass, "group overflow-hidden")}>
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 text-sm font-bold text-[#2e4037]">
                  查看本卡剧本
                  <span className="text-xs font-medium text-[#7a8681]">按需展开</span>
                </summary>
                <div className="border-t border-[#e5e9e7] p-4">
                  <textarea
                    key={unitKey}
                    defaultValue={
                      selectedUnit.script ??
                      `${selectedUnit.episodeRange}剧本正文（Mock）：${selectedTask.fullBrief}`
                    }
                    rows={7}
                    readOnly={!hasPermission("task.write")}
                    className={cn(inputClass, "resize-y py-3 leading-6")}
                    aria-label={`${selectedUnit.label}剧本正文`}
                  />
                  {hasPermission("task.write") && (
                    <button
                      type="button"
                      className={cn(buttonStyles.secondary, "mt-3 w-full")}
                      onClick={saveScript}
                    >
                      <FileCheck2 className="h-4 w-4" />
                      保存剧本
                    </button>
                  )}
                </div>
              </details>
            </aside>
          </div>

          <details className={cn(cardClass, "group overflow-hidden")}>
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 text-sm font-bold text-[#2e4037]">
              版本与操作记录
              <span className="text-xs font-medium text-[#7a8681]">
                {selectedUnit.versions.length} 个版本 · {taskAuditRows.length} 条记录
              </span>
            </summary>
            <div className="grid gap-0 border-t border-[#e5e9e7] md:grid-cols-2 md:divide-x md:divide-[#e5e9e7]">
              <div className="p-5">
                <p className="text-xs font-bold text-[#65736c]">提交版本</p>
                <div className="mt-3 space-y-2">
                  {selectedUnit.versions.length ? (
                    selectedUnit.versions.map((version) => (
                      <div key={version.version} className="rounded-xl bg-[#f7f9f8] p-3">
                        <p className="text-sm font-semibold text-[#34463d]">{version.fileName}</p>
                        <p className="mt-1 text-xs text-[#7a8681]">
                          {version.version} · {formatDate(version.submittedAt, true)}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[#7a8681]">暂无提交版本</p>
                  )}
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs font-bold text-[#65736c]">最近操作</p>
                <div className="mt-3 space-y-2">
                  {taskAuditRows.length ? (
                    taskAuditRows.map((event) => (
                      <div key={event.id} className="rounded-xl bg-[#f7f9f8] p-3">
                        <p className="text-sm font-semibold text-[#34463d]">{event.action}</p>
                        <p className="mt-1 text-xs text-[#7a8681]">
                          {formatDate(event.at, true)} · {event.result}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[#7a8681]">暂无操作记录</p>
                  )}
                </div>
              </div>
            </div>
          </details>

          <Modal
            open={contractPreviewOpen}
            title="合同预览与确认"
            description={`${selectedTask.title} · 请逐项核对合同条款后再确认签约。`}
            width="max-w-2xl"
            onClose={() => {
              setContractPreviewOpen(false);
              setContractTermsAcknowledged(false);
              setContractSigningStep("terms");
            }}
            footer={
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className={buttonStyles.secondary}
                  onClick={() => {
                    setContractPreviewOpen(false);
                    setContractTermsAcknowledged(false);
                    setContractSigningStep("terms");
                  }}
                >
                  返回修改
                </button>
                {contractSigningStep === "terms" ? (
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    disabled={!contractTermsAcknowledged}
                    onClick={() => setContractSigningStep("qr")}
                  >
                    <QrCode className="h-4 w-4" />
                    生成手机签约二维码
                  </button>
                ) : contractSigningStep === "qr" ? (
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    onClick={() => {
                      setContractSigningStep("signed");
                      setToast({
                        tone: "info",
                        title: "已检测到手机签名",
                        detail: "请确认签名预览无误，确认后合同将正式生效。",
                      });
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    模拟手机扫码签名
                  </button>
                ) : (
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    onClick={() => {
                      setContractPreviewOpen(false);
                      setContractTermsAcknowledged(false);
                      setContractSigningStep("terms");
                      confirmContract();
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    确认签署并开放制作
                  </button>
                )}
              </div>
            }
          >
            <div className="space-y-5">
              <div className="rounded-xl border border-[#dce3df] bg-[#f8faf9] p-4">
                <h4 className="text-sm font-bold text-[#273a32]">合同核心条款</h4>
                <dl className="mt-3 divide-y divide-[#e7ebe9] rounded-xl border border-[#dde3e0] bg-white px-4">
                  {[
                    ["任务标题", selectedTask.title],
                    ["任务报酬", formatMoney(selectedTask.reward)],
                    ["交付截止", formatDate(selectedTask.deliveryAt, true)],
                    ["当前阶段", selectedUnit.label],
                    ["阶段范围", selectedUnit.episodeRange],
                    ["阶段报酬", formatMoney(selectedUnit.normalPrice)],
                    ["返修次数上限", `${selectedTask.maxRevisions} 次`],
                    ["权利转让版本", "标准版权转让 · V2.1"],
                    ["违约责任", "按平台标准违约条款执行"],
                  ].map(([term, value]) => (
                    <div key={term} className="flex items-center justify-between gap-5 py-3 text-sm">
                      <dt className="text-[#718079]">{term}</dt>
                      <dd className="text-right font-semibold text-[#2c3e35]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              {contractSigningStep === "terms" ? (
              <div className="flex gap-3 rounded-xl border border-[#b9d8ea] bg-[#edf7fc] p-4 text-sm text-[#176383]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  签约后，创作者将获得正式剧本访问权限。请在确认交付节点和报酬无误后生成手机签约二维码。
                </span>
              </div>
              ) : (
                <div className="grid gap-5 rounded-2xl border border-[#cfe2da] bg-[#f4faf7] p-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-center">
                  <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-xl border-8 border-white bg-white shadow-[0_4px_16px_rgba(23,99,77,.12)]">
                    <div className="relative h-32 w-32 overflow-hidden rounded-lg bg-[#17251f]" aria-label="合同签约二维码">
                      <div className="absolute inset-0 opacity-90" style={{ backgroundImage: "repeating-linear-gradient(0deg, #fff 0 3px, transparent 3px 7px), repeating-linear-gradient(90deg, transparent 0 5px, #fff 5px 8px)" }} />
                      <span className="absolute left-2 top-2 h-7 w-7 border-4 border-white bg-[#17251f]" />
                      <span className="absolute bottom-2 right-2 h-7 w-7 border-4 border-white bg-[#17251f]" />
                      <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-white text-[#17634d]"><QrCode className="h-5 w-5" /></span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-[#245745]"><Smartphone className="h-4 w-4" />手机扫码签名</div>
                    <p className="mt-2 text-sm leading-6 text-[#5d766b]">请创作者使用手机扫描二维码，在手机端完成电子签名确认。二维码仅用于本次合同，刷新后旧码失效。</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#6f887d]"><span className="rounded-full bg-white px-2.5 py-1 font-semibold">待扫码</span><button type="button" className="font-bold text-[#17634d] underline" onClick={() => setContractQrRefresh((value) => value + 1)}>刷新二维码 #{contractQrRefresh + 1}</button></div>
                    {contractSigningStep === "signed" ? <div className="mt-3 rounded-xl border border-[#b9dfce] bg-white px-3 py-2 text-xs font-bold text-[#237254]">手机签名已完成 · 签名人：{assignee?.name ?? selectedUnit.assigneeId}</div> : null}
                  </div>
                </div>
              )}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#dce3df] p-4 outline-none focus-within:ring-2 focus-within:ring-[#16765b]">
                <input
                  type="checkbox"
                  checked={contractTermsAcknowledged}
                  onChange={(event) => setContractTermsAcknowledged(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#16644e]"
                />
                <span className="text-sm leading-6 text-[#45554e]">
                  我已逐项核对任务标题、报酬金额、交付节点、返修上限及权利转让版本，确认无误，并同意通过手机扫码完成签名。
                </span>
              </label>
            </div>
          </Modal>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow={`${selectedTask.id} · Task operations`}
          title={selectedTask.title}
          description="各阶段按截止时间独立提交和审核，用于跟踪进度而非锁定权限。"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getStatusTone(selectedTask.status)} dot>
                {selectedTask.status}
              </Badge>
              <button
                type="button"
                className={buttonStyles.secondary}
                onClick={() => setTaskPageMode("list")}
              >
                返回任务列表
              </button>
            </div>
          }
        />

        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1180px] grid-cols-[230px_minmax(0,1fr)_318px] items-start gap-5">
            <aside className={cn(cardClass, "sticky top-5 overflow-hidden")} aria-label="任务阶段">
              <div>
                <div className="flex items-center justify-between px-4 pb-2 pt-4">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#617069]">
                      制作批次
                    </h3>
                    <p className="mt-1 text-[11px] text-[#87928d]">各阶段独立提交，在截止时间内均可提交</p>
                  </div>
                  <button
                    type="button"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#3d5b4f] outline-none hover:bg-[#edf3f0] focus-visible:ring-2 focus-visible:ring-[#16765b]"
                    onClick={addProductionUnit}
                    aria-label="新增下一批次"
                    title="新增下一批次"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-1 px-2 pb-3">
                  {plan.map((unit, index) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedProductionUnitId(unit.id)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left outline-none transition hover:bg-[#f5f8f6] focus-visible:ring-2 focus-visible:ring-[#16765b]",
                        selectedUnit.id === unit.id && "bg-[#edf6f2]",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                          selectedUnit.id === unit.id
                            ? "bg-[#17634d] text-white"
                            : "bg-[#e8eeeb] text-[#52635b]",
                        )}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <strong className="text-sm text-[#2b3e35]">{unit.label}</strong>
                          <Badge tone={getStatusTone(unit.status)}>{unit.status}</Badge>
                        </span>
                        <span className="mt-1 block text-xs text-[#76837d]">{unit.episodeRange}</span>
                        <span className="mt-1 block text-[11px] text-[#8a9590]">
                          {formatMoney(unit.normalPrice)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            <div className="min-w-0 space-y-5">
              <section className={cn(cardClass, "overflow-hidden")}>
                <div className="border-b border-[#e4e9e6] px-5 py-4">
                  <div className="flex items-start justify-between gap-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="info">{selectedTask.id}</Badge>
                        <Badge tone={getStatusTone(selectedTask.status)} dot>
                          {selectedTask.status}
                        </Badge>
                        <Badge tone="purple">剧本分批生产</Badge>
                      </div>
                      <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-[#17251f]">
                        {selectedTask.title}
                      </h2>
                      <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#68756f]">
                        {selectedTask.summary}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs text-[#7b8782]">当前批次</p>
                      <p className="mt-1 text-lg font-bold text-[#1c3f32]">{selectedUnit.label}</p>
                      <p className="mt-0.5 text-xs text-[#6f7c76]">{selectedUnit.episodeRange}</p>
                    </div>
                  </div>
                </div>
                <div className="grid divide-x divide-[#e8ecea] md:grid-cols-3">
                  {[
                    ["项目类型", `${selectedTask.contentType} · ${selectedTask.type}`],
                    ["当前执行者", assignee?.name ?? "待分配"],
                    ["项目交付", formatDate(selectedTask.deliveryAt, true)],
                  ].map(([label, value]) => (
                    <div key={label} className="px-5 py-4">
                      <p className="text-[11px] font-semibold text-[#7c8882]">{label}</p>
                      <p className="mt-1 text-sm font-bold text-[#304139]">{value}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e7f2ed] text-xs font-bold text-[#176049]">
                        1
                      </span>
                      <h3 className="font-bold text-[#1d2e27]">剧本计划与录入</h3>
                    </div>
                    <p className="ml-9 mt-1 text-xs leading-5 text-[#75817c]">
                      可在项目开始时预录全部批次，也可在前一批审核后逐批补充。
                    </p>
                  </div>
                  <Badge tone={getStatusTone(selectedUnit.scriptStatus)}>
                    {selectedUnit.scriptStatus}
                  </Badge>
                </div>

                <div className="ml-9 mt-4 grid gap-3 md:grid-cols-2">
                  {[
                    {
                      value: "preload_all" as const,
                      title: "预录全部剧本",
                      detail: "提前录入所有批次，未放行内容保持封存。",
                    },
                    {
                      value: "progressive" as const,
                      title: "逐批补充剧本",
                      detail: "审核与续作决定完成后再补充下一批。",
                    },
                  ].map((mode) => (
                    <label
                      key={mode.value}
                      className={cn(
                        "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition",
                        scriptMode === mode.value
                          ? "border-[#94c4b2] bg-[#edf7f3]"
                          : "border-[#dfe5e2] hover:bg-[#fafcfb]",
                      )}
                    >
                      <input
                        type="radio"
                        name={`script-mode-${selectedTask.id}`}
                        checked={scriptMode === mode.value}
                        onChange={() =>
                          attempt("task.write", "调整剧本录入策略", selectedTask.id, () =>
                            setScriptEntryModes((current) => ({
                              ...current,
                              [selectedTask.id]: mode.value,
                            })),
                          )
                        }
                        className="mt-1 accent-[#17634d]"
                      />
                      <span>
                        <strong className="block text-sm text-[#2b3d35]">{mode.title}</strong>
                        <span className="mt-1 block text-xs leading-5 text-[#74807b]">
                          {mode.detail}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>

                <div className="ml-9 mt-4 rounded-xl border border-[#dfe5e2] bg-[#fafcfb] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#2a3c34]">
                        {selectedUnit.label} · {selectedUnit.episodeRange}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#74807b]">
                        剧本正文支持在线录入或 Mock 文件登记；未放行前不会向创作者显示。
                      </p>
                    </div>
                    <button
                      type="button"
                      className={buttonStyles.secondary}
                      onClick={saveScript}
                    >
                      {hasPermission("task.write") ? (
                        <FileCheck2 className="h-4 w-4" />
                      ) : (
                        <LockKeyhole className="h-4 w-4" />
                      )}
                      保存剧本
                    </button>
                  </div>
                  <textarea
                    key={unitKey}
                    defaultValue={
                      selectedUnit.scriptStatus === "待补充"
                        ? ""
                        : selectedUnit.script ??
                          `${selectedUnit.episodeRange}剧本正文（Mock）：${selectedTask.fullBrief}`
                    }
                    rows={5}
                    readOnly={!hasPermission("task.write")}
                    className={cn(inputClass, "mt-3 resize-y py-3 leading-6")}
                    placeholder="录入该批次完整剧本、集数结构和创作要求"
                    aria-label={`${selectedUnit.label}剧本正文`}
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#718079]">
                    <span>版本 SCRIPT-{selectedUnit.id.toUpperCase()}-1.2 · 本地 Mock 存储</span>
                    <span>未开始批次不返回正文</span>
                  </div>
                </div>
              </section>

              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e7f2ed] text-xs font-bold text-[#176049]">
                    2
                  </span>
                  <div>
                      <h3 className="font-bold text-[#1d2e27]">项目固定价格</h3>
                    <p className="mt-0.5 text-xs text-[#75817c]">
                      价格只归属于当前项目，所有阶段沿用同一价格；阶段不再设置单独结算规则。
                    </p>
                  </div>
                </div>
                <div className="ml-9 mt-4 grid gap-3 md:grid-cols-3">
                  {[
                    {
                      label: "正常通过",
                      value: selectedTask.reward,
                      detail: "项目审核通过后生成待生效账单",
                      tone: "success" as BadgeTone,
                    },
                    {
                      label: "未过审",
                      value: selectedTask.reward,
                      detail: "项目审核结论记录在当前项目下",
                      tone: "danger" as BadgeTone,
                    },
                    {
                      label: "延期交付",
                      value: selectedTask.reward,
                      detail: "阶段逾期仅影响当前阶段状态",
                      tone: "warning" as BadgeTone,
                    },
                  ].map((price) => (
                    <div key={price.label} className="rounded-xl border border-[#e0e6e3] p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-[#68756f]">{price.label}</p>
                        <Badge tone={price.tone}>{selectedUnit.label}</Badge>
                      </div>
                      <p className="mt-2 text-xl font-bold tracking-[-0.03em] text-[#20342b]">
                        {formatMoney(price.value)}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#7a8681]">{price.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e7f2ed] text-xs font-bold text-[#176049]">
                      3
                    </span>
                    <div>
                      <h3 className="font-bold text-[#1d2e27]">分配执行者</h3>
                      <p className="mt-0.5 text-xs text-[#75817c]">
                        运营可继续原作者、定向选择人员，或进入公开任务池。
                      </p>
                    </div>
                  </div>
                  <Badge tone={selectedUnit.assigneeId ? "success" : "warning"}>
                    {selectedUnit.assigneeId ? `当前：${assignee?.name ?? selectedUnit.assigneeId}` : "待分配"}
                  </Badge>
                </div>
                <div className="ml-9 mt-4 space-y-3">
                  <div className="grid gap-2 md:grid-cols-3">
                    {[
                      { value: "continue" as const, label: "原作者继续", icon: RefreshCcw },
                      { value: "direct" as const, label: "定向选择人员", icon: UserCheck },
                      { value: "pool" as const, label: "进入公开任务池", icon: Users },
                    ].map((mode) => {
                      const Icon = mode.icon;
                      return (
                        <button
                          key={mode.value}
                          type="button"
                          onClick={() =>
                            setAssignmentModes((current) => ({
                              ...current,
                              [unitKey]: mode.value,
                            }))
                          }
                          className={cn(
                            "flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#16765b]",
                            assignmentMode === mode.value
                              ? "border-[#8ebdab] bg-[#edf7f3] text-[#155a45]"
                              : "border-[#dce3df] bg-white text-[#56645e] hover:bg-[#f7faf8]",
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>

                  {assignmentMode === "direct" && (
                    <div className="grid gap-3 rounded-xl border border-[#e0e6e3] bg-[#fafcfb] p-4 md:grid-cols-[1fr_auto] md:items-end">
                      <Field label="选择创作者" hint="列表包含星级、KYC 与履约摘要。">
                        <select
                          value={selectedReplacementId}
                          onChange={(event) => setSelectedReplacementId(event.target.value)}
                          className={inputClass}
                        >
                          {normalizedCreators.map((creator) => (
                            <option key={creator.id} value={creator.id}>
                              {creator.name} · {creator.stars || "未评级"} 星 · 按时率 {creator.onTimeRate}% · KYC {creator.kycStatus}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Badge
                        tone={
                          selectedReplacement?.kycStatus === "已通过" &&
                          selectedReplacement?.regionEligible
                            ? "success"
                            : "danger"
                        }
                      >
                        {selectedReplacement?.kycStatus === "已通过" &&
                        selectedReplacement?.regionEligible
                          ? "资格校验通过"
                          : "资格受限"}
                      </Badge>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      className={buttonStyles.primary}
                      onClick={confirmAssignment}
                    >
                      {hasPermission("candidate.assign") ? (
                        <UserCheck className="h-4 w-4" />
                      ) : (
                        <LockKeyhole className="h-4 w-4" />
                      )}
                      确认本批次分配
                    </button>
                  </div>
                </div>
              </section>

              <section className={cn(cardClass, "overflow-hidden")}>
                <div className="flex items-center justify-between border-b border-[#e4e9e6] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e7f2ed] text-xs font-bold text-[#176049]">
                      4
                    </span>
                    <div>
                      <h3 className="font-bold text-[#1d2e27]">ZIP 提交版本与审核证据</h3>
                      <p className="mt-0.5 text-xs text-[#75817c]">
                        每个十集批次一次提交一个 ZIP，返修不会覆盖历史版本。
                      </p>
                    </div>
                  </div>
                  <Badge tone="neutral">ZIP-only</Badge>
                </div>
                {selectedUnit.versions.length ? (
                  <div className="divide-y divide-[#edf0ee]">
                    {selectedUnit.versions.map((version, index) => (
                      <div key={version.version} className="flex items-center gap-4 px-5 py-4">
                        <div
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                            index === 0
                              ? "bg-[#e8f4ef] text-[#17634d]"
                              : "bg-[#edf1ef] text-[#68756f]",
                          )}
                        >
                          <Archive className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#293b33]">{version.fileName}</p>
                            <Badge tone={index === 0 ? "success" : "neutral"}>
                              {index === 0 ? "当前版本" : "历史只读"}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-[#75817c]">
                            {version.version} · {formatDate(version.submittedAt, true)} · SHA-256 {version.hash}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge tone="success">{version.scan}</Badge>
                          <p className="mt-1 text-[11px] text-[#85908b]">本地 Mock 清单</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex min-h-40 flex-col items-center justify-center px-5 py-8 text-center">
                    <Inbox className="h-7 w-7 text-[#9aa59f]" />
                    <p className="mt-2 text-sm font-semibold text-[#52615a]">尚未提交该批次 ZIP</p>
                    <p className="mt-1 text-xs text-[#83908a]">分配并开放剧本后由创作者提交。</p>
                  </div>
                )}
                <div className="border-t border-[#e4e9e6] bg-[#f8faf9] px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#34463d]">
                        当前审核结论：{selectedUnit.reviewStatus}
                      </p>
                      <p className="mt-1 text-xs text-[#74807b]">
                        审核可逐集标注问题，但最终形成一个批次级结论与一笔结算。
                      </p>
                    </div>
                    <Badge tone={getStatusTone(selectedUnit.reviewStatus)} dot>
                      {selectedUnit.reviewStatus}
                    </Badge>
                  </div>
                </div>
              </section>
            </div>

            <aside className="sticky top-5 space-y-5" aria-label="决策与审计">
              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#1d2e27]">当前履约摘要</h3>
                  <Badge tone="neutral">MOCK</Badge>
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  {[
                    ["批次", `${selectedUnit.label} · ${selectedUnit.episodeRange}`],
                    ["正常报酬", formatMoney(selectedUnit.normalPrice)],
                    ["未过审报酬", formatMoney(selectedUnit.rejectedPrice)],
                    ["延期报酬", formatMoney(selectedUnit.delayedPrice)],
                    ["截止时间", formatDate(selectedUnit.deadline, true)],
                    ["剧本权限", selectedUnit.accessStatus],
                  ].map(([term, value]) => (
                    <div key={term} className="flex items-start justify-between gap-3">
                      <dt className="text-xs text-[#7a8681]">{term}</dt>
                      <dd className="text-right text-xs font-semibold text-[#35463e]">{value}</dd>
                    </div>
                  ))}
                </dl>
                {selectedUnit.decision && (
                  <div className="mt-4 rounded-xl border border-[#cfe0d8] bg-[#f0f7f4] p-3">
                    <p className="text-xs font-semibold text-[#236048]">后续决定</p>
                    <p className="mt-1 text-sm font-bold text-[#194d3b]">{selectedUnit.decision}</p>
                  </div>
                )}
              </section>

              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-start gap-3">
                  <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2e735d]" />
                  <div>
                    <h3 className="font-bold text-[#1d2e27]">内容质量审核</h3>
                    <p className="mt-1 text-xs leading-5 text-[#74807b]">
                      审核人员只给质量结论、评分和返修意见，不能分配人员或执行付款。
                    </p>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-[#e1e6e3] bg-[#fafcfb] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5f6d66]">批次结论</span>
                    <Badge tone={getStatusTone(selectedUnit.reviewStatus)}>
                      {selectedUnit.reviewStatus}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#75817c]">
                    结构化意见可精确到具体集数，结论仍以整个十集 ZIP 为单位。
                  </p>
                </div>
                <div className="mt-4 grid gap-2">
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    disabled={!reviewCanBeSubmitted}
                    onClick={() => openBatchReview("approve")}
                  >
                    {hasPermission("review.decide") ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <LockKeyhole className="h-4 w-4" />
                    )}
                    通过并评分
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className={buttonStyles.secondary}
                      disabled={!reviewCanBeSubmitted}
                      onClick={() => openBatchReview("revise")}
                    >
                      <RefreshCcw className="h-4 w-4" />
                      返修
                    </button>
                    <button
                      type="button"
                      className={buttonStyles.warning}
                      disabled={!reviewCanBeSubmitted}
                      onClick={() => openBatchReview("reject")}
                    >
                      <XCircle className="h-4 w-4" />
                      拒绝
                    </button>
                  </div>
                </div>
                {!hasPermission("review.decide") && (
                  <p className="mt-3 rounded-lg bg-[#f4f6f5] px-3 py-2 text-xs leading-5 text-[#65726c]">
                    当前角色只能查看审核证据。点击操作会触发 RBAC 拦截并记录审计事件。
                  </p>
                )}
              </section>

              <section className={cn(cardClass, "p-5")}>
                <div className="flex items-start gap-3">
                  <ArrowRight className="mt-0.5 h-5 w-5 shrink-0 text-[#2e735d]" />
                  <div>
                    <h3 className="font-bold text-[#1d2e27]">后续制作决定</h3>
                    <p className="mt-1 text-xs leading-5 text-[#74807b]">
                      运营根据最终审核结论决定原作者续作、转给他人或终止项目。
                    </p>
                  </div>
                </div>
                {!operationsCanDecide && (
                  <div className="mt-4 flex gap-2 rounded-xl border border-[#ecd89e] bg-[#fff9e9] p-3">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5b08]" />
                    <p className="text-xs leading-5 text-[#73520f]">
                      等待内容审核给出通过或拒绝的最终结论；返修期间不可放行下一批。
                    </p>
                  </div>
                )}
                <Field label="换人时指定新创作者">
                  <select
                    value={selectedReplacementId}
                    onChange={(event) => setSelectedReplacementId(event.target.value)}
                    className={cn(inputClass, "mt-4")}
                  >
                    {normalizedCreators.map((creator) => (
                      <option key={creator.id} value={creator.id}>
                        {creator.name} · {creator.stars || "未评级"} 星
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="mt-4 grid gap-2">
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    disabled={!operationsCanDecide || !nextUnit}
                    onClick={() => decideContinuation("原作者续作")}
                  >
                    <RefreshCcw className="h-4 w-4" />
                    原作者继续{nextUnit ? ` · ${nextUnit.label}` : ""}
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.secondary}
                    disabled={!operationsCanDecide || !nextUnit}
                    onClick={() => decideContinuation("转给其他人")}
                  >
                    <UserCheck className="h-4 w-4" />
                    转给其他人制作
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.warning}
                    disabled={!operationsCanDecide}
                    onClick={() => decideContinuation("终止项目")}
                  >
                    <Ban className="h-4 w-4" />
                    终止后续批次
                  </button>
                </div>
                {!hasPermission("task.write") && (
                  <p className="mt-3 rounded-lg bg-[#f4f6f5] px-3 py-2 text-xs leading-5 text-[#65726c]">
                    内容审核人员不能决定续作或换人；该操作仅属于任务运营。
                  </p>
                )}
                {selectedUnit.accessStatus === "已收回" && (
                  <div className="mt-3 flex gap-2 rounded-xl border border-[#efc1bd] bg-[#fff1f0] p-3">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#a22a22]" />
                    <p className="text-xs leading-5 text-[#8b302b]">
                      原执行者的全部剧本正文访问已立即收回，仅保留提交、审核、申诉和结算记录。
                    </p>
                  </div>
                )}
              </section>

              <section className={cn(cardClass, "overflow-hidden")}>
                <div className="flex items-center justify-between border-b border-[#e4e9e6] px-4 py-3.5">
                  <h3 className="text-sm font-bold text-[#1d2e27]">审计证据</h3>
                  <Badge tone="neutral">{taskAuditRows.length + 2} 条</Badge>
                </div>
                <div className="divide-y divide-[#edf0ee]">
                  {[
                    ...taskAuditRows.map((event) => ({
                      title: event.action,
                      detail: event.detail || event.result,
                      time: formatDate(event.at, true),
                    })),
                    {
                      title: "剧本访问",
                      detail: `${selectedUnit.accessStatus} · Trace ${selectedTask.id.slice(-4).toUpperCase()}K2`,
                      time: "7 月 28 日 14:20",
                    },
                    {
                      title: "价格条件确认",
                      detail: `正常 / 未过审 / 延期金额已固化`,
                      time: "7 月 27 日 18:06",
                    },
                  ]
                    .slice(0, 5)
                    .map((event, index) => (
                      <div key={`${event.title}-${index}`} className="px-4 py-3">
                        <p className="text-xs font-semibold text-[#34463d]">{event.title}</p>
                        <p className="mt-1 text-[11px] leading-4 text-[#75817c]">{event.detail}</p>
                        <p className="mt-1 text-[10px] text-[#929c97]">{event.time}</p>
                      </div>
                    ))}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  function renderUsers() {
    if (!selectedCreator) return null;
    const selectedOnboarding =
      normalizedOnboardingApplications.find(
        (application) => application.id === selectedOnboardingId,
      ) ?? normalizedOnboardingApplications[0];
    const onboardingStatus = selectedOnboarding
      ? onboardingStatuses[selectedOnboarding.id] ?? selectedOnboarding.status
      : "待审核";
    const creatorTaskHistoryById = new Map<
      string,
      Array<{
        id: string;
        title: string;
        status: string;
        reward: number;
        deadline: string;
        unitCount: number;
        unitLabels: string;
        lastSubmittedAt?: string;
      }>
    >();
    const taskById = new Map(taskRows.map((task) => [task.id, task]));
    const addCreatorTaskHistory = (
      creatorId: string | undefined,
      item: {
        id: string;
        title: string;
        status: string;
        reward: number;
        deadline: string;
        unitCount: number;
        unitLabels: string;
        lastSubmittedAt?: string;
      },
    ) => {
      if (!creatorId) return;
      const current = creatorTaskHistoryById.get(creatorId) ?? [];
      if (current.some((history) => history.id === item.id)) return;
      creatorTaskHistoryById.set(creatorId, [...current, item]);
    };

    Object.entries(productionPlans).forEach(([taskId, units]) => {
      const task = taskById.get(taskId);
      const unitsByCreator = new Map<string, ProductionUnit[]>();
      units.forEach((unit) => {
        if (!unit.assigneeId) return;
        unitsByCreator.set(unit.assigneeId, [
          ...(unitsByCreator.get(unit.assigneeId) ?? []),
          unit,
        ]);
      });
      unitsByCreator.forEach((creatorUnits, creatorId) => {
        const submittedTimes = creatorUnits.flatMap((unit) =>
          unit.versions.map((version) => version.submittedAt).filter(Boolean),
        );
        addCreatorTaskHistory(creatorId, {
          id: taskId,
          title: task?.title ?? taskId,
          status: task?.status ?? creatorUnits[0]?.status ?? "执行中",
          reward:
            task?.reward ??
            creatorUnits.reduce((sum, unit) => sum + unit.normalPrice, 0),
          deadline: task?.deliveryAt ?? creatorUnits[0]?.deadline ?? "",
          unitCount: creatorUnits.length,
          unitLabels: creatorUnits
            .slice(0, 3)
            .map((unit) => unit.label)
            .join("、"),
          lastSubmittedAt: submittedTimes.sort().at(-1),
        });
      });
    });

    taskRows.forEach((task) => {
      addCreatorTaskHistory(task.assignedTo, {
        id: task.id,
        title: task.title,
        status: task.status,
        reward: task.reward,
        deadline: task.deliveryAt,
        unitCount: productionPlans[task.id]?.length ?? 1,
        unitLabels: "整项任务",
      });
    });

    const getCreatorOnboarding = (creator: CreatorRow) =>
      normalizedOnboardingApplications.find(
        (application) =>
          application.creatorId === creator.id || application.applicantName === creator.name,
      );
    const getCreatorWorks = (creator: CreatorRow) => getCreatorOnboarding(creator)?.works ?? [];
    const getCreatorTaskHistory = (creatorId: string) =>
      (creatorTaskHistoryById.get(creatorId) ?? []).sort((left, right) =>
        (right.lastSubmittedAt ?? right.deadline).localeCompare(left.lastSubmittedAt ?? left.deadline),
      );
    const selectedCreatorWorks = getCreatorWorks(selectedCreator);
    const selectedCreatorTaskHistory = getCreatorTaskHistory(selectedCreator.id);
    const selectedCreatorFallbackTaskHistory = [
      {
        id: `${selectedCreator.id}-history-demo-1`,
        title: "短剧分集脚本优化",
        status: "已完成",
        reward: 860,
        deadline: "2026-07-28T18:00:00.000Z",
        unitCount: 2,
        unitLabels: "第 1-10 集、第 11-20 集",
        lastSubmittedAt: "2026-07-27T16:20:00.000Z",
      },
      {
        id: `${selectedCreator.id}-history-demo-2`,
        title: "角色小传与世界观补全",
        status: "已通过",
        reward: 520,
        deadline: "2026-07-18T18:00:00.000Z",
        unitCount: 1,
        unitLabels: "设定补充",
        lastSubmittedAt: "2026-07-18T10:15:00.000Z",
      },
      {
        id: `${selectedCreator.id}-history-demo-3`,
        title: "精品项目试稿交付",
        status: "已结算",
        reward: 240,
        deadline: "2026-07-06T18:00:00.000Z",
        unitCount: 1,
        unitLabels: "试稿",
        lastSubmittedAt: "2026-07-05T20:40:00.000Z",
      },
      {
        id: `${selectedCreator.id}-history-demo-4`,
        title: "悬疑短剧大纲拆解",
        status: "已完成",
        reward: 680,
        deadline: "2026-06-22T18:00:00.000Z",
        unitCount: 2,
        unitLabels: "故事线、分集梗概",
        lastSubmittedAt: "2026-06-21T19:30:00.000Z",
      },
      {
        id: `${selectedCreator.id}-history-demo-5`,
        title: "广告脚本本地化改写",
        status: "已通过",
        reward: 360,
        deadline: "2026-06-10T18:00:00.000Z",
        unitCount: 1,
        unitLabels: "本地化脚本",
        lastSubmittedAt: "2026-06-09T14:05:00.000Z",
      },
    ];
    const selectedCreatorAllTaskHistory = [
      ...selectedCreatorTaskHistory,
      ...selectedCreatorFallbackTaskHistory.filter(
        (history) => !selectedCreatorTaskHistory.some((item) => item.id === history.id),
      ),
    ];
    const selectedCreatorVisibleTaskHistory = selectedCreatorAllTaskHistory.slice(0, 3);

    const submitOnboardingDecision = (
      decision: "已通过" | "补充材料" | "已拒绝",
    ) => {
      if (!selectedOnboarding) return;
      attempt("onboarding.review", `新人入驻审核·${decision}`, selectedOnboarding.id, () => {
        if (decision !== "已通过" && !onboardingReviewNote.trim()) {
          setToast({
            tone: "danger",
            title: "请填写审核说明",
            detail: decision === "补充材料" ? "请明确需补充的作品或授权材料。" : "拒绝时必须提供可理解原因与再次申请说明。",
          });
          return;
        }
        setOnboardingStatuses((current) => ({
          ...current,
          [selectedOnboarding.id]: decision,
        }));
        setToast({
          tone: decision === "已通过" ? "success" : "info",
          title: `入驻申请${decision}`,
          detail:
            decision === "已通过"
              ? "已开放接单资格；KYC、地区与任务门槛仍会在申请时独立校验。"
              : decision === "补充材料"
                ? "申请仍保留，用户可追加作品 ZIP，历史材料不会被覆盖。"
                : "已保存拒绝原因与再次申请时间；运营人员不能改写本结论。",
        });
        recordAudit(
          `新人入驻审核·${decision}`,
          selectedOnboarding.id,
          "成功",
          onboardingReviewNote || `works=${selectedOnboarding.works.length}`,
        );
        setOnboardingReviewNote("");
      });
    };

    return (
      <>
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Trust profile"
          title="用户与星级管理"
          description="内容审核人员先审核新人提交的 1–3 个历史作品 ZIP；通过后才开放接单资格。星级调整仍需独立审批。"
        />

        {selectedOnboarding && (
          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="flex items-center justify-between border-b border-[#e4e9e6] px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[#1d2e27]">新人入驻作品审核</h3>
                  <Badge tone="purple">1–3 个 ZIP</Badge>
                  <Badge tone="neutral">本地 Mock</Badge>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#75817c]">
                  内容审核可通过、要求补充材料或拒绝；任务运营与账号风控无权批准入驻。
                </p>
              </div>
              <Badge tone={getStatusTone(onboardingStatus)} dot>
                {onboardingStatus}
              </Badge>
            </div>

            <div className="grid min-w-[1080px] grid-cols-[290px_minmax(0,1fr)_330px] divide-x divide-[#e5eae7]">
              <div className="max-h-[480px] overflow-y-auto">
                {normalizedOnboardingApplications.map((application) => {
                  const status = onboardingStatuses[application.id] ?? application.status;
                  return (
                    <button
                      key={application.id}
                      type="button"
                      onClick={() => {
                        setSelectedOnboardingId(application.id);
                        setOnboardingReviewNote("");
                      }}
                      className={cn(
                        "w-full border-b border-[#edf0ee] px-4 py-4 text-left outline-none transition hover:bg-[#f7faf8] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16765b]",
                        selectedOnboarding.id === application.id && "bg-[#edf6f2]",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#293b33]">{application.applicantName}</p>
                          <p className="mt-1 text-xs text-[#7a8681]">{application.id}</p>
                        </div>
                        <Badge tone={getStatusTone(status)}>{status}</Badge>
                      </div>
                      <p className="mt-2 text-xs text-[#64716b]">
                        {application.region} · {application.works.length} 个作品
                      </p>
                      <p className="mt-1 text-[11px] text-[#8b9691]">
                        {formatDate(application.submittedAt, true)}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="min-w-0">
                <div className="border-b border-[#e5eae7] px-5 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-[#24362e]">{selectedOnboarding.applicantName}</h4>
                      <p className="mt-1 text-xs text-[#76837d]">
                        {selectedOnboarding.region} · 提交 {selectedOnboarding.works.length} 个历史作品
                      </p>
                    </div>
                    <Badge tone="success">数量规则通过</Badge>
                  </div>
                </div>
                <div className="divide-y divide-[#edf0ee]">
                  {selectedOnboarding.works.map((work, index) => {
                    const workFilePreview = [
                      `作品名称：${work.title}`,
                      `文件名称：${work.fileName}`,
                      `作品说明：${work.description}`,
                    ].join("\n");
                    return (
                    <article key={work.id} className="px-5 py-4">
                      <div className="flex gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9f2ee] text-[#25644e]">
                          <Archive className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#2c3e36]">
                              {index + 1}. {work.title}
                            </p>
                            <Badge tone="neutral">ZIP</Badge>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-[#68756f]">{work.description}</p>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#7c8882]">
                            <span>{work.fileName}</span>
                          </div>
                        </div>
                        <a
                          className={cn(buttonStyles.secondary, "min-h-9 shrink-0 px-3 text-xs")}
                          href={`data:text/plain;charset=utf-8,${encodeURIComponent(workFilePreview)}`}
                          download={work.fileName.replace(/\.[^.]+$/, "") + "-preview.txt"}
                        >
                          <Download className="h-4 w-4" />
                          下载
                        </a>
                      </div>
                    </article>
                    );
                  })}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start gap-3">
                  <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2d715b]" />
                  <div>
                    <h4 className="font-bold text-[#24362e]">准入结论</h4>
                    <p className="mt-1 text-xs leading-5 text-[#74807b]">
                      仅判断是否具备入驻作品质量，不修改 KYC 或风险结论。
                    </p>
                  </div>
                </div>
                <Field label="审核说明" hint="补充材料或拒绝时必填。">
                  <textarea
                    value={onboardingReviewNote}
                    onChange={(event) => setOnboardingReviewNote(event.target.value)}
                    className={cn(inputClass, "mt-4 min-h-28 resize-none py-3 leading-5")}
                    placeholder="填写作品质量意见、需补充材料或拒绝原因"
                  />
                </Field>
                <div className="mt-4 grid gap-2">
                  <button
                    type="button"
                    className={buttonStyles.primary}
                    onClick={() => submitOnboardingDecision("已通过")}
                  >
                    {hasPermission("onboarding.review") ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <LockKeyhole className="h-4 w-4" />
                    )}
                    通过入驻
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.secondary}
                    onClick={() => submitOnboardingDecision("补充材料")}
                  >
                    <RefreshCcw className="h-4 w-4" />
                    要求补充材料
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.warning}
                    onClick={() => submitOnboardingDecision("已拒绝")}
                  >
                    <XCircle className="h-4 w-4" />
                    拒绝入驻
                  </button>
                </div>
                {!hasPermission("onboarding.review") && (
                  <p className="mt-3 rounded-lg bg-[#f4f6f5] px-3 py-2 text-xs leading-5 text-[#65726c]">
                    当前角色仅可查看材料，尝试提交会被 RBAC 拦截并写入审计日志。
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,.72fr)_minmax(380px,1.28fr)]">
          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="border-b border-[#e5e9e7] p-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
                <input className={cn(inputClass, "pl-10")} placeholder="搜索用户编号或姓名" />
              </div>
            </div>
            <div className="max-h-[620px] divide-y divide-[#edf0ee] overflow-y-auto">
              {normalizedCreators.map((creator) => {
                const worksCount = getCreatorWorks(creator).length;
                const historyCount = getCreatorTaskHistory(creator.id).length;
                return (
                  <button
                    type="button"
                    key={creator.id}
                    onClick={() => setSelectedCreatorId(creator.id)}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-4 text-left outline-none transition hover:bg-[#f7faf8] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16765b]",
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
                      <p className="mt-1 text-xs text-[#7a8681]">
                        {creator.id} · {creator.completed} 项完成
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#52635b]">
                        <span className="rounded-full bg-white px-2 py-1 ring-1 ring-[#dbe4df]">
                          入驻作品 {worksCount || "暂无"}
                        </span>
                        <span className="rounded-full bg-white px-2 py-1 ring-1 ring-[#dbe4df]">
                          历史承接 {historyCount || "暂无"}
                        </span>
                      </div>
                    </div>
                    <Badge tone={getStatusTone(creator.accountStatus)}>{creator.accountStatus}</Badge>
                  </button>
                );
              })}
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

            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
                <div>
                  <h3 className="font-bold text-[#1d2e27]">入驻提交作品</h3>
                  <p className="mt-0.5 text-xs text-[#75817c]">
                    展示账号入驻时提交的作品包、说明和文件校验信息。
                  </p>
                </div>
                <Badge tone="neutral">{selectedCreatorWorks.length || 0} 个作品</Badge>
              </div>
              {selectedCreatorWorks.length ? (
                <div className="divide-y divide-[#edf0ee]">
                  {selectedCreatorWorks.map((work) => {
                    const workFilePreview = [
                      `作品名称：${work.title}`,
                      `文件名称：${work.fileName}`,
                      `作品说明：${work.description}`,
                    ].join("\n");
                    return (
                    <article key={work.id} className="px-5 py-4">
                      <div className="flex gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9f2ee] text-[#25644e]">
                          <Archive className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#2c3e36]">{work.title}</p>
                            <Badge tone="neutral">入驻材料</Badge>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-[#68756f]">{work.description}</p>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#7c8882]">
                            <span>{work.fileName}</span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <a
                            className={cn(buttonStyles.secondary, "min-h-9 px-3 text-xs")}
                            href={`data:text/plain;charset=utf-8,${encodeURIComponent(workFilePreview)}`}
                            download={work.fileName.replace(/\.[^.]+$/, "") + "-preview.txt"}
                          >
                            <Download className="h-4 w-4" />
                            下载
                          </a>
                        </div>
                      </div>
                    </article>
                    );
                  })}
                </div>
              ) : (
                <div className="px-5 py-6 text-sm text-[#718079]">暂无入驻作品记录</div>
              )}
            </section>

            <section className={cn(cardClass, "overflow-hidden")}>
              <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
                <div>
                  <h3 className="font-bold text-[#1d2e27]">历史承接任务</h3>
                  <p className="mt-0.5 text-xs text-[#75817c]">
                    汇总该账号历史承接项目、阶段数量、交付状态和最近提交时间。
                  </p>
                </div>
                <button
                  type="button"
                  className={cn(buttonStyles.quiet, "min-h-8 px-3 text-xs")}
                  onClick={() => setHistoryModalOpen(true)}
                >
                  <ListChecks className="h-4 w-4" />
                  查看更多
                </button>
              </div>
              <div className="divide-y divide-[#edf0ee]">
                {selectedCreatorVisibleTaskHistory.map((history) => (
                    <article key={history.id} className="px-5 py-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <ClipboardCheck className="h-4 w-4 text-[#2f735c]" />
                            <p className="font-semibold text-[#2c3e36]">{history.title}</p>
                            <Badge tone={getStatusTone(history.status)}>{history.status}</Badge>
                          </div>
                        </div>
                        <div className="grid min-w-[240px] grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl border border-[#e1e6e3] bg-[#fafcfb] px-3 py-2">
                            <p className="text-[#7a8681]">任务金额</p>
                            <p className="mt-1 font-bold text-[#26372f]">${history.reward}</p>
                          </div>
                          <div className="rounded-xl border border-[#e1e6e3] bg-[#fafcfb] px-3 py-2">
                            <p className="text-[#7a8681]">最近提交</p>
                            <p className="mt-1 font-bold text-[#26372f]">
                              {history.lastSubmittedAt
                                ? formatDate(history.lastSubmittedAt, true)
                                : formatDate(history.deadline, true)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
      <Modal
        open={historyModalOpen}
        title={`${selectedCreator.name} · 历史承接任务`}
        description="展示该账号历史承接任务的完整信息。"
        width="max-w-3xl"
        onClose={() => setHistoryModalOpen(false)}
        footer={
          <button
            type="button"
            className={buttonStyles.secondary}
            onClick={() => setHistoryModalOpen(false)}
          >
            关闭
          </button>
        }
      >
        <div className="max-h-[62vh] divide-y divide-[#edf0ee] overflow-y-auto">
          {selectedCreatorAllTaskHistory.map((history) => (
            <article key={history.id} className="px-1 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-3 rounded-xl border border-[#e1e6e3] bg-[#fafcfb] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-[#2f735c]" />
                  <h3 className="font-bold text-[#22352d]">{history.title}</h3>
                  <Badge tone={getStatusTone(history.status)}>{history.status}</Badge>
                </div>
                <div className="grid gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-[#7a8681]">任务编号</p>
                    <p className="mt-1 font-semibold text-[#26372f]">{history.id}</p>
                  </div>
                  <div>
                    <p className="text-[#7a8681]">承接阶段</p>
                    <p className="mt-1 font-semibold text-[#26372f]">{history.unitCount} 个</p>
                  </div>
                  <div>
                    <p className="text-[#7a8681]">任务金额</p>
                    <p className="mt-1 font-semibold text-[#26372f]">${history.reward}</p>
                  </div>
                  <div>
                    <p className="text-[#7a8681]">最近提交</p>
                    <p className="mt-1 font-semibold text-[#26372f]">
                      {history.lastSubmittedAt
                        ? formatDate(history.lastSubmittedAt, true)
                        : formatDate(history.deadline, true)}
                    </p>
                  </div>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 text-xs leading-5 text-[#52635b] ring-1 ring-[#e1e6e3]">
                  {history.unitLabels || "整项任务"}
                </div>
              </div>
            </article>
          ))}
        </div>
      </Modal>
      </>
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
          <div className="flex items-center justify-between border-b border-[#e5e9e7] px-5 py-4">
            <div>
              <h3 className="font-bold text-[#1d2e27]">用户资金总览</h3>
              <p className="mt-0.5 text-xs text-[#75817c]">
                按用户查看待结算、可提现、冻结与已提现金额。
              </p>
            </div>
            <Badge tone="neutral">{sharedBalances.length} 个账户</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#f7f9f8] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d7974]">
                <tr>
                  <th className="px-5 py-3">用户</th>
                  <th className="px-4 py-3">待结算</th>
                  <th className="px-4 py-3">可提现金额</th>
                  <th className="px-4 py-3">冻结金额</th>
                  <th className="px-5 py-3">已提现金额</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ee]">
                {sharedBalances.map((balance) => {
                  const creator = normalizedCreators.find(
                    (item) => item.id === balance.creatorId,
                  );
                  return (
                    <tr key={balance.creatorId} className="hover:bg-[#fafcfb]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#26372f]">
                          {creator?.name ?? balance.creatorId}
                        </p>
                        <p className="mt-1 text-xs text-[#7a8681]">
                          {balance.creatorId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#44534c]">
                        {formatMoney(balance.pending)}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#1d654e]">
                        {formatMoney(balance.available)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#9a4a3d]">
                        {formatMoney(balance.frozen)}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-[#26372f]">
                        {formatMoney(balance.totalPaid)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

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

  const updateTaskBatchDraft = (batchId: string, patch: Partial<TaskBatchDraft>) => {
    setTaskForm((current) => ({
      ...current,
      batches: current.batches.map((batch) =>
        batch.id === batchId ? { ...batch, ...patch } : batch,
      ),
    }));
  };

  const addTaskBatchDraft = () => {
    setTaskForm((current) => {
      const index = current.batches.length;
      const batchNumber = index + 1;
      return {
        ...current,
        batches: [
          ...current.batches,
          {
            id: `batch-${batchNumber}`,
            label: `第 ${batchNumber} 阶段`,
            episodeRange: `第 ${index * 10 + 1}–${batchNumber * 10} 集`,
            deliverables: "",
            normalPrice: current.batches[index - 1]?.normalPrice ?? "680",
            maxRevisions: current.batches[index - 1]?.maxRevisions ?? "2",
            overdueAmount: current.batches[index - 1]?.overdueAmount ?? "540",
            rejectedAmount: current.batches[index - 1]?.rejectedAmount ?? "200",
            deadline: current.deliveryAt,
          },
        ],
      };
    });
  };

  const submitTaskPreview = () => {
    if (!taskForm.title.trim() || !taskForm.summary.trim() || !taskForm.fullBrief.trim()) {
      setTaskFormError("请填写任务标题、公开摘要与项目通用要求后再预览。");
      return;
    }
    if (new Date(taskForm.applicationDeadline) >= new Date(taskForm.deliveryAt)) {
      setTaskFormError("交付时间必须晚于申请截止时间。");
      return;
    }
    if (!taskForm.batches.length) {
      setTaskFormError("至少需要配置一个阶段剧本。");
      return;
    }
    if (
      taskForm.assignmentMode.startsWith("定向邀请") &&
      !taskForm.invitedCreatorIds.length
    ) {
      setTaskFormError("请选择至少一个定向邀请账号。");
      return;
    }
    const invalidTrial =
      taskForm.includeTrial &&
      (!taskForm.trial.deliverableFileName?.trim() ||
        !taskForm.trial.episodeRange.trim() ||
        !taskForm.trial.deadline);
    if (invalidTrial) {
      setTaskFormError("请补全试稿文件、集数范围与截止时间。");
      return;
    }
    const invalidBatch = taskForm.batches.find(
      (batch) =>
        !batch.episodeRange.trim() ||
        !batch.deadline,
    );
    if (invalidBatch) {
      setTaskFormError(
        `请补全${invalidBatch.label}的集数范围与截止时间。`,
      );
      return;
    }
    setTaskFormError("");
    setTaskForm((current) => ({
      ...current,
      format: ZIP_DELIVERY_FORMAT,
      maxRevisions: current.batches[0]?.maxRevisions ?? current.maxRevisions,
    }));
    setTaskPublishAcknowledged(false);
    setTaskDialog("preview");
  };

  const publishTask = () => {
    if (
      !taskForm.fullBrief.trim() ||
      (taskForm.includeTrial && !taskForm.trial.deliverableFileName?.trim())
    ) {
      setTaskFormError("发布已拦截：请先上传试稿文件。");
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
      maxRevisions: Math.max(
        ...getTaskFormStages(taskForm).map((batch) =>
          Number(batch.maxRevisions),
        ),
      ),
      format: ZIP_DELIVERY_FORMAT,
      invitedCreatorIds: taskForm.invitedCreatorIds,
      taskTags: taskForm.taskTags,
    };
    setTaskRows((current) =>
      editingTaskId ? current.map((item) => (item.id === editingTaskId ? task : item)) : [task, ...current],
    );
    setProductionPlans((current) => ({
      ...current,
      [task.id]: getTaskFormStages(taskForm).map((batch) => ({
        id: batch.id,
        label: batch.label,
        episodeRange: batch.episodeRange,
        deliverables:
          batch.id === "trial"
            ? batch.deliverableFileName ?? batch.deliverables
            : `${batch.episodeRange}剧本正文`,
        status: "未开始",
        scriptStatus: "待补充",
        normalPrice: Number(taskForm.reward),
        rejectedPrice: Number(taskForm.reward),
        delayedPrice: Number(taskForm.reward),
        deadline: new Date(batch.deadline).toISOString(),
        reviewStatus: "待审核",
        accessStatus: "未开始",
        versions: [],
      })),
    }));
    setScriptEntryModes((current) => ({ ...current, [task.id]: "preload_all" }));
    setSelectedWorkflowTaskId(task.id);
    setTaskDialog(null);
    setToast({
      tone: "success",
      title: editingTaskId ? "任务更新已提交审核" : "任务已提交发布审核",
      detail: `项目剧本与价格已固化；${taskForm.batches.length} 个阶段仅维护集数、截止时间和独立审核。`,
    });
    recordAudit(
      editingTaskId ? "编辑并提交任务" : "创建并提交任务",
      task.id,
      "成功",
      `Mock publish review · ${taskForm.includeTrial ? "TRIAL_AND_" : ""}ALL_SCRIPTS_PRELOADED · ${taskForm.batches.length} batches`,
    );
  };

  const submitReview = () => {
    if (!reviewAction) return;
    const reviewTarget = activeReviewTarget
      ? `${activeReviewTarget.taskId}:${activeReviewTarget.unitId}`
      : "SUB-2041";
    const activeUnitReviewStatus = activeReviewTarget
      ? productionPlans[activeReviewTarget.taskId]?.find(
          (unit) => unit.id === activeReviewTarget.unitId,
        )?.reviewStatus ?? "待审核"
      : reviewOutcome;
    if (!hasPermission("review.decide")) {
      deny(
        `内容审核·${reviewAction}`,
        reviewTarget,
        mockFlags.permissionDenied === true
          ? "MOCK_FORCED_PERMISSION_DENIED"
          : "RBAC policy denied after role change",
      );
      setReviewAction(null);
      setActiveReviewTarget(null);
      return;
    }
    if (["已通过", "已拒绝"].includes(activeUnitReviewStatus)) {
      setReviewAction(null);
      setActiveReviewTarget(null);
      setToast({
        tone: "info",
        title: "重复审核已拦截",
        detail: `当前结论为“${activeUnitReviewStatus}”，不会覆盖既有版本时间线。`,
      });
      recordAudit(
        `重复内容审核·${reviewAction}`,
        reviewTarget,
        "幂等拦截",
        `existing=${activeUnitReviewStatus}`,
      );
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
    if (activeReviewTarget) {
      updateProductionUnit(activeReviewTarget.taskId, activeReviewTarget.unitId, {
        reviewStatus: labels[reviewAction] as ProductionUnit["reviewStatus"],
        status: labels[reviewAction],
      });
    }
    setReviewOutcome(labels[reviewAction]);
    setReviewAction(null);
    setActiveReviewTarget(null);
    setToast({
      tone: reviewAction === "approve" ? "success" : "info",
      title: `审核结论：${labels[reviewAction]}`,
      detail:
        reviewAction === "approve"
          ? "已生成待生效 Mock 账单，申诉期结束前不可提现。"
          : reviewAttachment
            ? `已保存结构化原因、审核时间线与说明附件 ${reviewAttachment.name}。`
            : "已保存结构化原因与审核时间线。",
    });
    recordAudit(
      `内容审核·${labels[reviewAction]}`,
      reviewTarget,
      "成功",
      `${reviewForm.reason || `score=${reviewForm.score}`}${
        reviewAttachment ? `; attachment=${reviewAttachment.name}` : ""
      }`,
    );
    setReviewAttachment(null);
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

  const messageTask = taskRows.find((task) => task.id === messageTaskId);
  const activeTaskMessages = taskMessages.filter((message) => message.taskId === messageTaskId);
  const sendAdminTaskMessage = () => {
    if (!messageTaskId || (!messageDraft.trim() && !messageImage) || !onSendTaskMessage) return;
    onSendTaskMessage({ taskId: messageTaskId, sender: "admin", senderName: roleLabels[role], body: messageDraft, attachment: messageImage ?? undefined });
    setMessageDraft("");
    setMessageImage(null);
  };

  return (
    <div className="min-h-[calc(100vh-1px)] bg-[#f3f5f4] text-[#17231e]">
      <div className="flex min-h-screen">
        <aside className="admin-sidebar sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col bg-[#14251e] text-white lg:flex">
          <div className="border-b border-white/10 px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d6f0e5] text-[#123f31]">
                <span className="text-lg font-black tracking-[-0.08em]">集</span>
              </div>
              <div>
                <p className="font-bold tracking-[-0.02em]">远图管理台</p>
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
                  aria-current={active ? "page" : undefined}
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
                    <p className="text-sm font-bold">远图任务管理端</p>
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
                      aria-current={active ? "page" : undefined}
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
          <header className="admin-topbar sticky top-0 z-30 border-b border-[#dfe4e1] bg-[#f8faf9]/95 backdrop-blur-md">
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
        open={false}
        title="任务私信"
        description={
          messageTask
            ? `${messageTask.title} · ${messageTask.id}，消息仅归属于该任务。`
            : "按任务与接单人员沟通。"
        }
        width="max-w-2xl"
        onClose={() => {
          setMessageTaskId(null);
          setMessageDraft("");
          setMessageImage(null);
        }}
        footer={
          <div className="w-full space-y-2">
            {messageImage ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#d8e1dd] bg-[#f5f8f7] p-2.5">
                <img
                  src={messageImage.url}
                  alt={messageImage.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#40534a]">
                  {messageImage.name}
                </span>
                <button
                  type="button"
                  aria-label="移除待发送图片"
                  onClick={() => setMessageImage(null)}
                  className="rounded-lg p-2 text-[#76837d] hover:bg-white hover:text-[#a33a33]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : null}
            <div className="flex w-full gap-2">
              <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#d7ddd9] bg-white text-[#52615b] transition hover:bg-[#f3f6f4]">
                <span className="sr-only">添加图片</span>
                <ImagePlus className="h-5 w-5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    void readAdminMessageImage(file)
                      .then(setMessageImage)
                      .catch((error: Error) =>
                        setToast({
                          tone: "danger",
                          title: "图片无法添加",
                          detail: error.message,
                        }),
                      );
                  }}
                />
              </label>
              <input
                value={messageDraft}
                onChange={(event) => setMessageDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendAdminTaskMessage();
                  }
                }}
                className={cn(inputClass, "min-w-0 flex-1")}
                placeholder="输入发给接单人员的消息"
                aria-label="任务私信内容"
              />
              <button
                type="button"
                className={buttonStyles.primary}
                disabled={
                  (!messageDraft.trim() && !messageImage) || !onSendTaskMessage
                }
                onClick={sendAdminTaskMessage}
              >
                <Send className="h-4 w-4" />
                发送
              </button>
            </div>
          </div>
        }
      >
        <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-2xl bg-[#f6f8f7] p-4">
          {activeTaskMessages.length ? (
            activeTaskMessages.map((message) => {
              const isAdmin = message.sender === "admin";
              return (
                <div
                  key={message.id}
                  className={cn("flex", isAdmin ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-4 py-3",
                      isAdmin
                        ? "rounded-br-md bg-[#17634d] text-white"
                        : "rounded-bl-md border border-[#dce3df] bg-white text-[#31443a]",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[11px] font-semibold",
                        isAdmin ? "text-white/70" : "text-[#75817c]",
                      )}
                    >
                      {message.senderName}
                    </p>
                    {message.attachment ? (
                      <img
                        src={message.attachment.url}
                        alt={message.attachment.name}
                        className="mt-2 max-h-64 w-full rounded-xl object-cover"
                      />
                    ) : null}
                    {message.body &&
                    (!message.attachment || message.body !== "图片") ? (
                      <p className="mt-1 text-sm leading-6">{message.body}</p>
                    ) : null}
                    <p
                      className={cn(
                        "mt-1.5 text-[10px]",
                        isAdmin ? "text-white/55" : "text-[#929c97]",
                      )}
                    >
                      {formatDate(message.sentAt, true)}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex min-h-40 flex-col items-center justify-center text-center">
              <MessageSquare className="h-7 w-7 text-[#92a09a]" />
              <p className="mt-2 text-sm font-semibold text-[#56645e]">暂无任务消息</p>
              <p className="mt-1 text-xs text-[#85918b]">发送后，接单人员会在同一任务中收到。</p>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={taskDialog !== null}
        title={taskDialog === "preview" ? "发布前完整预览" : editingTaskId ? "编辑项目" : "创建项目"}
        description={
          taskDialog === "preview"
            ? "核对任务信息、试稿文件、阶段集数和截止日期后提交。"
            : "项目只配置一次剧本与价格；试稿可填写内容，正式阶段只维护集数和截止日期。"
        }
        width="max-w-6xl"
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
                <Badge tone="purple">{taskForm.taskType}</Badge>
                <Badge tone="neutral">最低 {taskForm.minStars} 星</Badge>
                {taskForm.taskTags.map((tag) => (
                  <Badge key={tag} tone={tag === "急单" ? "warning" : "success"}>
                    {tag}
                  </Badge>
                ))}
              </div>
              <h3 className="mt-4 text-2xl font-bold tracking-[-0.03em] text-[#192a22]">{taskForm.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5f6d67]">{taskForm.summary}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  [
                    "项目固定价格",
                    formatMoney(Number(taskForm.reward || 0)),
                  ],
                  ["申请截止", formatDate(taskForm.applicationDeadline, true)],
                  ["交付时间", formatDate(taskForm.deliveryAt, true)],
                  [
                    "生产阶段",
                    `${taskForm.includeTrial ? "试稿 + " : ""}${taskForm.batches.length} 阶段`,
                  ],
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
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#6a7771]">
                  项目通用要求
                </p>
                <Badge tone="success">已配置</Badge>
              </div>
              <div className="mt-2 whitespace-pre-wrap rounded-xl border border-[#e0e5e2] bg-white p-4 text-sm leading-7 text-[#405048]">
                {taskForm.fullBrief}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#6a7771]">
                  {taskForm.includeTrial ? "试稿与全部阶段配置" : "全部阶段配置"}
                </p>
                <Badge tone="neutral">
                  {taskForm.includeTrial ? "试稿 + " : ""}
                  {taskForm.batches.length} 阶段已录入
                </Badge>
              </div>
              <div className="mt-2 overflow-x-auto rounded-xl border border-[#e0e5e2]">
                <table className="project-stage-preview w-full min-w-[760px] text-left text-xs">
                  <thead className="bg-[#f7faf8] text-[#718078]">
                    <tr>
                      <th className="px-4 py-3">阶段</th>
                      <th className="px-3 py-3">截止时间</th>
                      <th className="px-4 py-3">提交内容</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0ee]">
                    {getTaskFormStages(taskForm).map((batch) => (
                      <tr key={batch.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#31443a]">{batch.label}</p>
                          <p className="mt-0.5 text-[#829089]">{batch.episodeRange}</p>
                        </td>
                        <td className="px-3 py-3 font-semibold">{formatDate(batch.deadline, true)}</td>
                        <td className="px-4 py-3">
                          <span className="line-clamp-2 text-xs text-[#5b6d64]">
                            {batch.id === "trial"
                              ? batch.deliverableFileName || "未上传"
                              : `${batch.episodeRange}剧本正文`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["交付格式", taskForm.format],
                ["项目标签", taskForm.taskTags.length ? taskForm.taskTags.join("、") : "未选择"],
                ["分配方式", taskForm.assignmentMode],
                ...(taskForm.assignmentMode.startsWith("定向邀请")
                  ? [
                      [
                        "邀请人员",
                        `${taskForm.invitedCreatorIds.length} 人 · ${taskForm.invitedCreatorIds
                          .map(
                            (creatorId) =>
                              normalizedCreators.find(
                                (creator) => creator.id === creatorId,
                              )?.name ?? creatorId,
                          )
                          .join("、")}`,
                      ],
                    ]
                  : []),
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
                发布会进入“待发布审核”，不会直接公开。系统将固化项目剧本、试稿文件、阶段集数与截止日期。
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
                我确认项目剧本与固定价格已核对，并确认每个阶段的提交内容和截止时间均已填写。
              </span>
            </label>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex gap-3 rounded-xl border border-[#c8d9d2] bg-[#f2f8f5] p-4 text-sm leading-6 text-[#315447]">
              <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#17664f]" />
              <span>
                <strong className="text-[#173f32]">项目级配置，阶段独立执行：</strong>
                剧本正文与项目价格只维护一份；试稿可单独上传文件，正式阶段只配置集数和截止日期。
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="剧本项目标题" required>
                <input
                  className={inputClass}
                  value={taskForm.title}
                  onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="例如：都市情感短剧《逆光而行》"
                />
              </Field>
              <Field label="剧本类型" required>
                <select
                  className={inputClass}
                  value={taskForm.taskType}
                  onChange={(event) => setTaskForm((current) => ({ ...current, taskType: event.target.value }))}
                >
                  <option>短剧剧本</option>
                  <option>系列剧本</option>
                  <option>品牌剧情脚本</option>
                </select>
              </Field>
            </div>
            <Field label="项目公开摘要" required hint="任务池只展示这部分内容，不得包含剧本正文或保密细节。">
              <textarea
                className={cn(inputClass, "min-h-24 resize-y py-3")}
                value={taskForm.summary}
                onChange={(event) => setTaskForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="说明题材、总集数和项目整体创作方向。"
              />
            </Field>
            <Field
              label="项目通用要求"
              required
              hint="填写全项目统一的创作方向、审核标准和禁止事项。"
            >
              <textarea
                className={cn(inputClass, "min-h-28 resize-y py-3")}
                value={taskForm.fullBrief}
                onChange={(event) => setTaskForm((current) => ({ ...current, fullBrief: event.target.value }))}
                placeholder="例如：整体风格、人物设定、画面与音频规范、审核红线……"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="项目固定价格（USDC）" required hint="价格归属于当前项目，所有阶段沿用同一项目价格。">
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={taskForm.reward}
                  onChange={(event) => setTaskForm((current) => ({ ...current, reward: event.target.value }))}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="项目标签" hint="支持多选，可同时标记为急单和精品。">
                <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-xl border border-[#cbd8d2] bg-white px-2.5 py-2">
                  {["急单", "精品"].map((tag) => {
                    const selected = taskForm.taskTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setTaskForm((current) => ({
                            ...current,
                            taskTags: selected
                              ? current.taskTags.filter((item) => item !== tag)
                              : [...current.taskTags, tag],
                          }))
                        }
                        className={cn(
                          "min-h-8 rounded-lg border px-3 text-xs font-bold transition",
                          selected
                            ? tag === "急单"
                              ? "border-[#e4b05f] bg-[#fff4d6] text-[#744800]"
                              : "border-[#93c6b4] bg-[#eaf7f1] text-[#155a45]"
                            : "border-[#d7ddd9] bg-[#f7f9f8] text-[#52615b] hover:border-[#aab8b3] hover:bg-white",
                        )}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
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

            {taskForm.includeTrial ? (
            <section className="overflow-hidden rounded-2xl border border-[#b8d5ca] bg-[#f7fbf9]">
              <div className="border-b border-[#dbe8e3] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="info">试稿</Badge>
                      <h3 className="font-bold text-[#24362e]">试稿配置</h3>
                    </div>
                    <p className="mt-1 text-xs text-[#74807b]">
                      接单人员先完成试稿，审核通过后再进入正式阶段。
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className={cn(buttonStyles.quiet, "min-h-9 px-3 text-[#a33a33]")}
                      onClick={() =>
                        setTaskForm((current) => ({
                          ...current,
                          includeTrial: false,
                        }))
                      }
                    >
                      删除试稿
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label="试稿范围" required>
                    <input
                      className={inputClass}
                      value={taskForm.trial.episodeRange}
                      onChange={(event) =>
                        setTaskForm((current) => ({
                          ...current,
                          trial: {
                            ...current.trial,
                            episodeRange: event.target.value,
                          },
                        }))
                      }
                    />
                  </Field>
                  <Field label="正常价格（USDC）" required className="hidden">
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={taskForm.trial.normalPrice}
                      onChange={(event) =>
                        setTaskForm((current) => ({
                          ...current,
                          trial: { ...current.trial, normalPrice: event.target.value },
                        }))
                      }
                    />
                  </Field>
                  <Field label="返修次数" required className="hidden">
                    <select
                      className={inputClass}
                      value={taskForm.trial.maxRevisions}
                      onChange={(event) =>
                        setTaskForm((current) => ({
                          ...current,
                          trial: { ...current.trial, maxRevisions: event.target.value },
                        }))
                      }
                    >
                      <option value="0">0 次</option>
                      <option value="1">1 次</option>
                      <option value="2">2 次</option>
                      <option value="3">3 次</option>
                    </select>
                  </Field>
                  <Field label="试稿截止时间" required>
                    <input
                      type="datetime-local"
                      className={inputClass}
                      value={taskForm.trial.deadline}
                      onChange={(event) =>
                        setTaskForm((current) => ({
                          ...current,
                          trial: { ...current.trial, deadline: event.target.value },
                        }))
                      }
                    />
                  </Field>
                  <Field label="逾期结算（USDC）" required className="hidden">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={taskForm.trial.overdueAmount}
                      onChange={(event) =>
                        setTaskForm((current) => ({
                          ...current,
                          trial: { ...current.trial, overdueAmount: event.target.value },
                        }))
                      }
                    />
                  </Field>
                  <Field label="驳回结算（USDC）" required className="hidden">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={taskForm.trial.rejectedAmount}
                      onChange={(event) =>
                        setTaskForm((current) => ({
                          ...current,
                          trial: { ...current.trial, rejectedAmount: event.target.value },
                        }))
                      }
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field
                      label="上传试稿文件"
                      required
                      hint="支持上传试稿说明或试稿素材文件；当前为本地 Mock，仅记录文件名。"
                    >
                      <div className="rounded-xl border border-[#cbd8d2] bg-white p-3">
                        <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#b7c8c1] bg-[#f8fbfa] px-4 text-center transition hover:border-[#7ba997] hover:bg-[#f1f8f5]">
                          <UploadCloud className="h-5 w-5 text-[#2d735c]" aria-hidden />
                          <span className="mt-2 text-sm font-bold text-[#284d41]">
                            {taskForm.trial.deliverableFileName ?? "选择试稿文件"}
                          </span>
                          <span className="mt-1 text-xs text-[#74807b]">
                            PDF / DOCX / TXT / ZIP
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.txt,.md,.zip"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              event.target.value = "";
                              if (!file) return;
                              setTaskForm((current) => ({
                                ...current,
                                trial: {
                                  ...current.trial,
                                  deliverables: file.name,
                                  deliverableFileName: file.name,
                                },
                              }));
                            }}
                          />
                        </label>
                        {taskForm.trial.deliverableFileName ? (
                          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#f3f7f5] px-3 py-2 text-xs">
                            <span className="min-w-0 truncate font-semibold text-[#315447]">
                              {taskForm.trial.deliverableFileName}
                            </span>
                            <button
                              type="button"
                              className="shrink-0 rounded-md px-2 py-1 font-bold text-[#a33a33] hover:bg-white"
                              onClick={() =>
                                setTaskForm((current) => ({
                                  ...current,
                                  trial: {
                                    ...current.trial,
                                    deliverables: "",
                                    deliverableFileName: undefined,
                                  },
                                }))
                              }
                            >
                              移除
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </Field>
                  </div>
                </div>
              </div>
            </section>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setTaskForm((current) => ({ ...current, includeTrial: true }))
                }
                className="flex min-h-20 w-full items-center justify-between rounded-2xl border border-dashed border-[#9dbeb2] bg-[#f7fbf9] px-5 text-left outline-none transition hover:border-[#6d9f8d] hover:bg-[#f0f8f5] focus-visible:ring-2 focus-visible:ring-[#16765b]"
              >
                <span>
                  <strong className="block text-sm text-[#285143]">添加试稿</strong>
                  <span className="mt-1 block text-xs text-[#74807b]">
                    可选阶段；添加后配置试稿范围、截止时间和试稿文件。
                  </span>
                </span>
                <Plus className="h-5 w-5 text-[#2d735c]" />
              </button>
            )}

            <section className="overflow-hidden rounded-2xl border border-[#dce3df]">
              <div className="flex flex-col gap-3 border-b border-[#e4e9e6] bg-[#f8faf9] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-[#24362e]">正式阶段配置</h3>
                  <p className="mt-1 text-xs text-[#74807b]">
                    每一阶段只需要选择对应集数和截止日期，审核结果独立记录。
                  </p>
                </div>
                <button
                  type="button"
                  className={cn(buttonStyles.secondary, "min-h-10")}
                  onClick={addTaskBatchDraft}
                >
                  <Plus className="h-4 w-4" />
                  增加一个阶段
                </button>
              </div>
              <div className="divide-y divide-[#e8ecea]">
                {taskForm.batches.map((batch, batchIndex) => (
                  <details key={batch.id} className="group" open={batchIndex === 0 ? true : undefined}>
                    <summary className="flex cursor-pointer list-none flex-col gap-3 px-4 py-4 transition hover:bg-[#fafcfb] sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e7f2ed] text-xs font-bold text-[#176049]">
                          {batchIndex + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#2a3d34]">
                            {batch.label} · {batch.episodeRange}
                          </p>
                          <p className="mt-1 text-xs text-[#7a8681]">
                            截止时间 · {formatDate(batch.deadline)}
                          </p>
                        </div>
                      </div>
                      <div className="text-xs sm:min-w-[180px] sm:text-right">
                        <span className="block text-[#89948f]">阶段配置</span>
                        <strong className="mt-0.5 block text-[#34463d]">
                          集数 + 截止日期
                        </strong>
                      </div>
                    </summary>
                    <div className="border-t border-[#edf0ee] bg-[#fcfdfc] px-4 pb-5 pt-4">
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Field label="阶段名称" required>
                          <input
                            className={inputClass}
                            value={batch.label}
                            onChange={(event) =>
                              updateTaskBatchDraft(batch.id, { label: event.target.value })
                            }
                          />
                        </Field>
                        <Field label="集数范围" required>
                          <select
                            className={inputClass}
                            value={batch.episodeRange}
                            onChange={(event) =>
                              updateTaskBatchDraft(batch.id, {
                                episodeRange: event.target.value,
                              })
                            }
                          >
                            {Array.from({ length: 12 }).map((_, optionIndex) => {
                              const start = optionIndex * 10 + 1;
                              const end = (optionIndex + 1) * 10;
                              const value = `第 ${start}–${end} 集`;
                              return (
                                <option key={value} value={value}>
                                  {value}
                                </option>
                              );
                            })}
                          </select>
                        </Field>
                        <Field label="正常价格（USDC）" required className="hidden">
                          <input
                            type="number"
                            min="1"
                            className={inputClass}
                            value={batch.normalPrice}
                            onChange={(event) =>
                              updateTaskBatchDraft(batch.id, {
                                normalPrice: event.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="返修次数" required className="hidden">
                          <select
                            className={inputClass}
                            value={batch.maxRevisions}
                            onChange={(event) =>
                              updateTaskBatchDraft(batch.id, {
                                maxRevisions: event.target.value,
                              })
                            }
                          >
                            <option value="0">0 次</option>
                            <option value="1">1 次</option>
                            <option value="2">2 次</option>
                            <option value="3">3 次</option>
                            <option value="4">4 次</option>
                          </select>
                        </Field>
                        <Field label="逾期结算金额（USDC）" required className="hidden">
                          <input
                            type="number"
                            min="0"
                            className={inputClass}
                            value={batch.overdueAmount}
                            onChange={(event) =>
                              updateTaskBatchDraft(batch.id, {
                                overdueAmount: event.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="驳回结算金额（USDC）" required className="hidden">
                          <input
                            type="number"
                            min="0"
                            className={inputClass}
                            value={batch.rejectedAmount}
                            onChange={(event) =>
                              updateTaskBatchDraft(batch.id, {
                                rejectedAmount: event.target.value,
                              })
                            }
                          />
                        </Field>
                        <div className="sm:col-span-2">
                          <Field label="截止日期" required>
                            <input
                              type="datetime-local"
                              className={inputClass}
                              value={batch.deadline}
                              onChange={(event) =>
                                updateTaskBatchDraft(batch.id, {
                                  deadline: event.target.value,
                                })
                              }
                            />
                          </Field>
                        </div>
                      </div>
                      {taskForm.batches.length > 1 && (
                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            className={cn(buttonStyles.quiet, "min-h-10 text-[#a33a33]")}
                            onClick={() =>
                              setTaskForm((current) => ({
                                ...current,
                                batches: current.batches.filter(
                                  (candidate) => candidate.id !== batch.id,
                                ),
                              }))
                            }
                          >
                            移除该阶段
                          </button>
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </section>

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
                  onChange={(event) =>
                    setTaskForm((current) => ({
                      ...current,
                      assignmentMode: event.target.value,
                    }))
                  }
                >
                  <option>公开申请后运营选人</option>
                  <option>定向邀请 · 首位接受锁定</option>
                </select>
              </Field>
            </div>

            {taskForm.assignmentMode.startsWith("定向邀请") && (
              <section className="overflow-hidden rounded-2xl border border-[#c8d9d2] bg-[#f8fbfa]">
                <div className="flex flex-col gap-3 border-b border-[#dfe8e4] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[#24362e]">选择邀请账号</h3>
                      <Badge tone={taskForm.invitedCreatorIds.length ? "success" : "warning"}>
                        已选 {taskForm.invitedCreatorIds.length} 人
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#74807b]">
                      支持多选；按星级排序后可搜索、筛选或批量选择当前结果。
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={cn(buttonStyles.quiet, "min-h-9 px-3")}
                      onClick={() => {
                        const selectableIds = taskInviteCandidates
                          .filter(
                            (creator) =>
                              creator.accountStatus === "正常" &&
                              creator.kycStatus === "已通过" &&
                              creator.regionEligible,
                          )
                          .map((creator) => creator.id);
                        setTaskForm((current) => ({
                          ...current,
                          invitedCreatorIds: Array.from(
                            new Set([
                              ...current.invitedCreatorIds,
                              ...selectableIds,
                            ]),
                          ),
                        }));
                      }}
                    >
                      全选当前结果
                    </button>
                    <button
                      type="button"
                      className={cn(buttonStyles.quiet, "min-h-9 px-3")}
                      disabled={!taskForm.invitedCreatorIds.length}
                      onClick={() =>
                        setTaskForm((current) => ({
                          ...current,
                          invitedCreatorIds: [],
                        }))
                      }
                    >
                      清空已选
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 border-b border-[#e3ebe7] p-4 md:grid-cols-[minmax(0,1fr)_150px_180px]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8983]" />
                    <input
                      value={taskInviteQuery}
                      onChange={(event) => setTaskInviteQuery(event.target.value)}
                      className={cn(inputClass, "pl-10")}
                      placeholder="搜索姓名或账号 ID"
                      aria-label="搜索邀请账号"
                    />
                  </div>
                  <select
                    value={taskInviteMinStars}
                    onChange={(event) => setTaskInviteMinStars(event.target.value)}
                    className={inputClass}
                    aria-label="按星级筛选账号"
                  >
                    <option>全部星级</option>
                    <option value="5">5 星</option>
                    <option value="4">4 星及以上</option>
                    <option value="3">3 星及以上</option>
                    <option value="1">1 星及以上</option>
                  </select>
                  <select
                    value={taskInviteSort}
                    onChange={(event) =>
                      setTaskInviteSort(event.target.value as "desc" | "asc")
                    }
                    className={inputClass}
                    aria-label="账号星级排序"
                  >
                    <option value="desc">星级：从高到低</option>
                    <option value="asc">星级：从低到高</option>
                  </select>
                </div>

                <div className="max-h-72 overflow-y-auto">
                  {taskInviteCandidates.map((creator) => {
                    const eligible =
                      creator.accountStatus === "正常" &&
                      creator.kycStatus === "已通过" &&
                      creator.regionEligible;
                    const checked = taskForm.invitedCreatorIds.includes(creator.id);
                    return (
                      <label
                        key={creator.id}
                        className={cn(
                          "flex min-h-16 items-center gap-3 border-b border-[#e8eeeb] px-4 py-3 transition last:border-b-0",
                          eligible
                            ? "cursor-pointer hover:bg-white"
                            : "cursor-not-allowed bg-[#f3f5f4] opacity-65",
                          checked && "bg-[#edf7f3]",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!eligible}
                          onChange={() =>
                            setTaskForm((current) => ({
                              ...current,
                              invitedCreatorIds: checked
                                ? current.invitedCreatorIds.filter(
                                    (creatorId) => creatorId !== creator.id,
                                  )
                                : [...current.invitedCreatorIds, creator.id],
                            }))
                          }
                          className="h-4 w-4 rounded border-[#9aaba4] accent-[#17634d]"
                        />
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dcece6] text-xs font-bold text-[#275b49]">
                          {creator.name.slice(0, 1)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm text-[#2a3d34]">
                              {creator.name}
                            </strong>
                            <span className="font-mono text-[10px] text-[#85918b]">
                              {creator.id}
                            </span>
                            {!eligible && <Badge tone="danger">当前不可邀请</Badge>}
                          </span>
                          <span className="mt-1 block text-xs text-[#75817c]">
                            已完成 {creator.completed} 单 · 按时率 {creator.onTimeRate}% ·{" "}
                            {creator.kycStatus}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-lg bg-[#fff7dd] px-2.5 py-1.5 text-xs font-bold text-[#8a620e]">
                          ★ {creator.stars || "未评级"}
                        </span>
                      </label>
                    );
                  })}
                  {!taskInviteCandidates.length && (
                    <div className="flex min-h-32 flex-col items-center justify-center px-5 text-center">
                      <Search className="h-6 w-6 text-[#98a39e]" />
                      <p className="mt-2 text-sm font-semibold text-[#596760]">
                        没有匹配账号
                      </p>
                      <p className="mt-1 text-xs text-[#84908a]">
                        尝试修改搜索词或降低星级筛选条件。
                      </p>
                    </div>
                  )}
                </div>
                <div className="border-t border-[#dfe8e4] bg-white px-4 py-3 text-xs text-[#74807b]">
                  共 {taskInviteCandidates.length} 个匹配账号；不可邀请账号仅展示，不能勾选。
                </div>
              </section>
            )}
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
        open={Boolean(reviewAction)}
        title={
          reviewAction === "approve" ? "确认审核通过" : reviewAction === "revise" ? "要求作品返修" : "拒绝作品"
        }
        description="审核结论一经提交将进入版本时间线，不会覆盖历史版本。"
        onClose={() => {
          setReviewAction(null);
          setActiveReviewTarget(null);
          setReviewAttachment(null);
        }}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={buttonStyles.secondary}
              onClick={() => {
                setReviewAction(null);
                setActiveReviewTarget(null);
                setReviewAttachment(null);
              }}
            >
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
              <Field
                label="驳回说明附件"
                hint="可上传 PDF、DOC、TXT、ZIP 或图片，单个文件不超过 10 MB。"
              >
                <div className="rounded-xl border border-dashed border-[#c9d5d0] bg-[#f8faf9] p-4">
                  {reviewAttachment ? (
                    <div className="flex items-center gap-3">
                      <FileCheck2 className="h-5 w-5 shrink-0 text-[#26705a]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#34463d]">
                          {reviewAttachment.name}
                        </p>
                        <p className="mt-1 text-xs text-[#7a8681]">
                          {formatUploadSize(reviewAttachment.size)} · 将随驳回结论一并保留
                        </p>
                      </div>
                      <button
                        type="button"
                        className={cn(buttonStyles.quiet, "min-h-9 px-3 text-[#9b3630]")}
                        onClick={() => setReviewAttachment(null)}
                      >
                        移除
                      </button>
                    </div>
                  ) : (
                    <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center rounded-lg text-center text-[#5c6b64] transition hover:bg-white">
                      <UploadCloud className="h-6 w-6 text-[#2f735e]" />
                      <span className="mt-2 text-sm font-semibold">选择说明文件</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt,.zip,image/png,image/jpeg"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (!file) return;
                          if (file.size > 10 * 1024 * 1024) {
                            setReviewError("驳回说明附件不能超过 10 MB。");
                            return;
                          }
                          setReviewError("");
                          setReviewAttachment({
                            name: file.name,
                            size: file.size,
                          });
                        }}
                      />
                    </label>
                  )}
                </div>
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
