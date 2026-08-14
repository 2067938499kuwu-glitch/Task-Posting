export type NotificationKind =
  | "new_task"
  | "onboarding"
  | "deadline"
  | "overdue"
  | "terminated"
  | "review"
  | "withdrawal";

export type NotificationTone = "info" | "success" | "warning" | "danger";

export type ClientNotificationTarget =
  | { view: "market"; taskId?: string }
  | { view: "invitations"; taskId?: string }
  | { view: "workbench"; taskId: string }
  | { view: "account"; tab: "wallet" | "account" };

export type AdminNotificationTarget =
  | { page: "tasks"; taskId: string }
  | { page: "users"; onboardingId: string }
  | { page: "settlement"; withdrawalId: string };

export interface BusinessNotification<TTarget> {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  time: string;
  tone: NotificationTone;
  isRead: boolean;
  target: TTarget;
  actionLabel: string;
}

export const clientNotifications: readonly BusinessNotification<ClientNotificationTarget>[] = [
  {
    id: "client-notice-new-task",
    kind: "new_task",
    title: "有新任务发布",
    body: "古装悬疑短剧《烛火无声》已开放报名，预算与档期符合你的接单偏好。",
    time: "刚刚",
    tone: "info",
    isRead: false,
    target: { view: "market", taskId: "task-010" },
    actionLabel: "查看任务",
  },
  {
    id: "client-notice-onboarding-approved",
    kind: "onboarding",
    title: "入驻审核已通过",
    body: "你的历史作品审核通过，创作者接单权限已开通。",
    time: "20 分钟前",
    tone: "success",
    isRead: false,
    target: { view: "market" },
    actionLabel: "去接任务",
  },
  {
    id: "client-notice-deadline",
    kind: "deadline",
    title: "距截止时间还剩 1 天",
    body: "《逆光而行》第一阶段将于明日 20:00 截止，请及时提交任务成果。",
    time: "1 小时前",
    tone: "warning",
    isRead: false,
    target: { view: "workbench", taskId: "project-script-001" },
    actionLabel: "立即提交",
  },
  {
    id: "client-notice-overdue",
    kind: "overdue",
    title: "任务已逾期",
    body: "《第二间办公室》试稿已超过提交时间，请进入任务查看后续处理要求。",
    time: "昨天 21:10",
    tone: "danger",
    isRead: false,
    target: { view: "workbench", taskId: "project-script-002" },
    actionLabel: "查看任务",
  },
  {
    id: "client-notice-terminated",
    kind: "terminated",
    title: "合作已被终止",
    body: "《烛火无声》当前阶段合作已终止，剧本权限已收回，请查看任务记录。",
    time: "昨天 16:32",
    tone: "danger",
    isRead: true,
    target: { view: "workbench", taskId: "project-script-003" },
    actionLabel: "查看详情",
  },
  {
    id: "client-notice-review",
    kind: "review",
    title: "任务审核结果已更新",
    body: "《逆光而行》试稿审核通过，第一阶段完整剧本已开放。",
    time: "07 月 31 日",
    tone: "success",
    isRead: true,
    target: { view: "workbench", taskId: "project-script-001" },
    actionLabel: "查看审核",
  },
  {
    id: "client-notice-withdrawal",
    kind: "withdrawal",
    title: "提现已到账",
    body: "提现申请 withdrawal-success-001 已处理完成，请在钱包中查看到账记录。",
    time: "07 月 30 日",
    tone: "success",
    isRead: true,
    target: { view: "account", tab: "wallet" },
    actionLabel: "查看钱包",
  },
  {
    id: "client-notice-onboarding-rejected",
    kind: "onboarding",
    title: "入驻审核未通过",
    body: "历史作品材料信息不完整，请补充创作说明后重新提交。",
    time: "07 月 28 日",
    tone: "warning",
    isRead: true,
    target: { view: "market" },
    actionLabel: "查看结果",
  },
];

export const adminNotifications: readonly BusinessNotification<AdminNotificationTarget>[] = [
  {
    id: "admin-notice-task-published",
    kind: "new_task",
    title: "任务发布成功",
    body: "《烛火无声》已发布，正在等待符合条件的创作者报名。",
    time: "刚刚",
    tone: "success",
    isRead: false,
    target: { page: "tasks", taskId: "project-script-003" },
    actionLabel: "查看任务",
  },
  {
    id: "admin-notice-onboarding",
    kind: "onboarding",
    title: "有新的入驻审核",
    body: "林知遥提交了 2 个历史作品，等待内容审核。",
    time: "15 分钟前",
    tone: "warning",
    isRead: false,
    target: { page: "users", onboardingId: "onboarding-creator-001" },
    actionLabel: "立即审核",
  },
  {
    id: "admin-notice-deadline",
    kind: "deadline",
    title: "任务将在 1 天后截止",
    body: "《逆光而行》第一阶段尚未提交，请关注执行进度。",
    time: "1 小时前",
    tone: "warning",
    isRead: false,
    target: { page: "tasks", taskId: "project-script-001" },
    actionLabel: "跟进任务",
  },
  {
    id: "admin-notice-overdue",
    kind: "overdue",
    title: "任务已逾期未提交",
    body: "《第二间办公室》试稿已逾期，需确认延期或终止合作。",
    time: "昨天 21:10",
    tone: "danger",
    isRead: false,
    target: { page: "tasks", taskId: "project-script-002" },
    actionLabel: "立即处理",
  },
  {
    id: "admin-notice-review",
    kind: "review",
    title: "有新的任务待审核",
    body: "《逆光而行》试稿 V1 已提交，请在任务管理中完成审核。",
    time: "昨天 18:26",
    tone: "info",
    isRead: true,
    target: { page: "tasks", taskId: "project-script-001" },
    actionLabel: "进入审核",
  },
  {
    id: "admin-notice-terminated",
    kind: "terminated",
    title: "合作终止已生效",
    body: "《烛火无声》当前阶段已终止，创作者剧本访问权限已收回。",
    time: "07 月 31 日",
    tone: "danger",
    isRead: true,
    target: { page: "tasks", taskId: "project-script-003" },
    actionLabel: "查看记录",
  },
  {
    id: "admin-notice-withdrawal",
    kind: "withdrawal",
    title: "有新的提现申请",
    body: "提现申请 withdrawal-callback-002 等待财务复核。",
    time: "07 月 30 日",
    tone: "warning",
    isRead: true,
    target: { page: "settlement", withdrawalId: "withdrawal-callback-002" },
    actionLabel: "复核提现",
  },
];
