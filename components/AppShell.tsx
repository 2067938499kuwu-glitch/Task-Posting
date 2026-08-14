"use client";

import {
  Check,
  ChevronDown,
  LayoutGrid,
  MonitorSmartphone,
  RotateCcw,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  AdminPortal,
  type AdminAuditEvent,
  type AdminDemoScene,
  type AdminMockFlags,
  type AdminRole,
  type TaskRow,
} from "@/components/admin/AdminPortal";
import {
  ClientPortal,
  type ClientDemoScene,
} from "@/components/client/ClientPortal";
import {
  defaultLocale,
  supportedLocales,
  t,
  type SupportedLocale,
} from "@/lib/i18n";
import {
  initialTaskMessages,
  type SendTaskMessageInput,
  type TaskMessage,
} from "@/lib/task-messages";

export type DemoRole =
  | "demo_all_access"
  | "creator"
  | "task_operator"
  | "content_reviewer"
  | "finance"
  | "risk_officer"
  | "super_admin";

export type MockFlags = {
  currentCreatorId: string;
  inviteOutcome: "success" | "claimed";
  scriptAccess: "active" | "expired" | "frozen";
  uploadResult: "success" | "failed" | "duplicate";
  onboardingReview: "pending" | "supplement" | "approved" | "rejected";
  chainResult: "success" | "timeout" | "failed" | "unknown";
  duplicateCallback: boolean;
  permissionDenied: boolean;
};

const roles: Array<{
  value: DemoRole;
  label: string;
  short: string;
  description: string;
}> = [
  {
    value: "demo_all_access",
    label: "全权限演示账号",
    short: "演",
    description: "客户端与管理端全部演示权限",
  },
  {
    value: "creator",
    label: "创作者",
    short: "创",
    description: "发现、申请、交付与提现",
  },
  {
    value: "task_operator",
    label: "任务运营",
    short: "运",
    description: "发布、邀请与选定执行者",
  },
  {
    value: "content_reviewer",
    label: "内容审核",
    short: "审",
    description: "作品审核与质量评分",
  },
  {
    value: "finance",
    label: "财务结算",
    short: "财",
    description: "提现复核与模拟链上处理",
  },
  {
    value: "risk_officer",
    label: "账号风控",
    short: "风",
    description: "合规记录与操作审计",
  },
  {
    value: "super_admin",
    label: "超级管理员",
    short: "超",
    description: "权限与规则配置",
  },
];

const defaultFlags: MockFlags = {
  currentCreatorId: "creator-demo-all",
  inviteOutcome: "success",
  scriptAccess: "active",
  uploadResult: "success",
  onboardingReview: "approved",
  chainResult: "success",
  duplicateCallback: true,
  permissionDenied: false,
};

type DemoScene<T> = {
  id: string;
  label: string;
  helper: string;
  scene: T;
};

const clientScenes: DemoScene<ClientDemoScene>[] = [
  { id: "client-market", label: "接单广场", helper: "公开任务列表", scene: { view: "market" } },
  { id: "client-task-detail", label: "任务详情", helper: "报名与资格提示", scene: { view: "market", focusTaskId: "task-010" } },
  { id: "client-invitations", label: "邀请列表", helper: "待接受与历史邀请", scene: { view: "invitations" } },
  { id: "client-workbench", label: "任务中心", helper: "制作、审核与交付", scene: { view: "workbench" } },
  { id: "client-messages", label: "消息通知", helper: "业务消息中心", scene: { view: "messages" } },
  { id: "client-rating", label: "星级履约", helper: "评分与履约记录", scene: { view: "rating" } },
  { id: "client-account", label: "账号设置", helper: "账号与资料设置", scene: { view: "account", accountTab: "account" } },
  { id: "client-wallet", label: "我的钱包", helper: "余额、提现与记录", scene: { view: "account", accountTab: "wallet" } },
  { id: "client-security", label: "安全中心", helper: "设备与访问记录", scene: { view: "account", accountTab: "security" } },
  { id: "client-login", label: "登录弹窗", helper: "未登录访问状态", scene: { view: "market", overlay: "login" } },
  { id: "client-onboarding", label: "入驻审核", helper: "历史作品提交弹窗", scene: { view: "market", overlay: "onboarding" } },
  { id: "client-growth", label: "成长中心", helper: "星级成长详情", scene: { view: "workbench", overlay: "growth" } },
];

const adminScenes: DemoScene<AdminDemoScene>[] = [
  { id: "admin-dashboard", label: "运营看板", helper: "指标、进度与风险", scene: { page: "dashboard" } },
  { id: "admin-tasks", label: "任务管理", helper: "全状态任务列表", scene: { page: "tasks", taskMode: "list" } },
  { id: "admin-operations", label: "任务操作", helper: "阶段与生产流程", scene: { page: "tasks", taskMode: "operations" } },
  { id: "admin-review", label: "内容审核", helper: "交付版本审核页", scene: { page: "tasks", taskMode: "review" } },
  { id: "admin-task-form", label: "创建任务", helper: "任务发布表单", scene: { page: "tasks", taskMode: "list", taskDialog: "form" } },
  { id: "admin-task-preview", label: "发布预览", helper: "提交前确认弹窗", scene: { page: "tasks", taskMode: "list", taskDialog: "preview" } },
  { id: "admin-approve", label: "审核通过", helper: "质量评分弹窗", scene: { page: "tasks", taskMode: "review", reviewAction: "approve" } },
  { id: "admin-revise", label: "要求返修", helper: "返修原因与期限", scene: { page: "tasks", taskMode: "review", reviewAction: "revise" } },
  { id: "admin-reject", label: "拒绝作品", helper: "结构化拒绝弹窗", scene: { page: "tasks", taskMode: "review", reviewAction: "reject" } },
  { id: "admin-contract", label: "合同签约", helper: "条款与签约流程", scene: { page: "tasks", taskMode: "operations", overlay: "contract" } },
  { id: "admin-termination", label: "终止项目", helper: "风险确认弹窗", scene: { page: "tasks", taskMode: "operations", overlay: "termination" } },
  { id: "admin-users", label: "用户与星级", helper: "入驻与履约档案", scene: { page: "users" } },
  { id: "admin-history", label: "履约历史", helper: "用户历史详情弹窗", scene: { page: "users", overlay: "history" } },
  { id: "admin-balances", label: "余额账本", helper: "结算余额视图", scene: { page: "settlement", settlementTab: "balances" } },
  { id: "admin-withdrawals", label: "提现申请", helper: "全部提现状态", scene: { page: "settlement", settlementTab: "withdrawals" } },
  { id: "admin-payment", label: "手动打款", helper: "钱包核对弹窗", scene: { page: "settlement", settlementTab: "withdrawals", overlay: "payment" } },
  { id: "admin-payment-message", label: "提现留言", helper: "处理说明弹窗", scene: { page: "settlement", settlementTab: "withdrawals", overlay: "withdrawal-message" } },
  { id: "admin-notifications", label: "管理通知", helper: "通知浮层", scene: { page: "dashboard", overlay: "notifications" } },
];

type Toast = { id: number; title: string; detail?: string; tone?: "success" | "warn" };

function toAdminRole(role: DemoRole): AdminRole {
  if (role === "demo_all_access") return "super_admin";
  if (role === "task_operator") return "operations";
  if (role === "risk_officer") return "risk";
  return role;
}

export function AppShell() {
  const [surface, setSurface] = useState<"client" | "admin">("client");
  const [locale, setLocale] = useState<SupportedLocale>(defaultLocale);
  const [role, setRole] = useState<DemoRole>("demo_all_access");
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [developerOpen, setDeveloperOpen] = useState(false);
  const [sceneTab, setSceneTab] = useState<"client" | "admin">("client");
  const [activeSceneId, setActiveSceneId] = useState("client-workbench");
  const [clientDemoScene, setClientDemoScene] = useState<ClientDemoScene>({
    view: "workbench",
  });
  const [adminDemoScene, setAdminDemoScene] = useState<AdminDemoScene>({
    page: "dashboard",
  });
  const [portalRevision, setPortalRevision] = useState(0);
  const [mockFlags, setMockFlags] = useState<MockFlags>(defaultFlags);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sessionAudits, setSessionAudits] = useState<AdminAuditEvent[]>([]);
  const [taskMessages, setTaskMessages] = useState<TaskMessage[]>([
    ...initialTaskMessages,
  ]);
  const [publishedTasks, setPublishedTasks] = useState<TaskRow[]>([]);
  const nextToastId = useRef(0);

  const currentRole = useMemo(
    () => roles.find((item) => item.value === role) ?? roles[0],
    [role],
  );

  const sendTaskMessage = useCallback((input: SendTaskMessageInput) => {
    const body = input.body.trim();
    if (!body && !input.attachment) return;
    setTaskMessages((messages) => [
      ...messages,
      {
        ...input,
        body: body || "图片",
        id: `message-${input.taskId}-${Date.now()}`,
        sentAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const syncPublishedTask = useCallback((task: TaskRow) => {
    setPublishedTasks((current) => [
      task,
      ...current.filter((item) => item.id !== task.id),
    ]);
  }, []);

  const adminMockFlags: AdminMockFlags = {
    chainResult: mockFlags.chainResult,
    paymentOutcome: mockFlags.chainResult,
    duplicateCallback: mockFlags.duplicateCallback,
    permissionDenied: mockFlags.permissionDenied,
  };

  const notify = useCallback(
    (
      title: string,
      detail?: string,
      tone: "success" | "warn" = "success",
      recordSessionAudit = true,
    ) => {
      const id = ++nextToastId.current;
      setToasts((items) => [...items.slice(-2), { id, title, detail, tone }]);
      if (recordSessionAudit) {
        setSessionAudits((events) => [
          {
            id: `AUD-SESSION-${String(id).padStart(4, "0")}`,
            at: new Date(Date.UTC(2026, 6, 28, 12, 0, id % 60)).toISOString(),
            operator: `DEMO-${currentRole.label}`,
            role: toAdminRole(role),
            action: title,
            target: surface === "client" ? "CLIENT-SESSION" : "ADMIN-SESSION",
            result: tone === "warn" ? "拒绝" : "成功",
            detail,
          },
          ...events,
        ]);
      }
      window.setTimeout(() => {
        setToasts((items) => items.filter((item) => item.id !== id));
      }, 3600);
    },
    [currentRole.label, role, surface],
  );

  const changeRole = (nextRole: DemoRole) => {
    setRole(nextRole);
    if (nextRole === "demo_all_access") {
      setMockFlags((flags) => ({
        ...flags,
        currentCreatorId: "creator-demo-all",
        scriptAccess: "active",
        uploadResult: "success",
        onboardingReview: "approved",
        inviteOutcome: "success",
        chainResult: "success",
        permissionDenied: false,
      }));
    }
    setRoleMenuOpen(false);
    if (nextRole !== "creator" && nextRole !== "demo_all_access") setSurface("admin");
    notify(
      `已切换为${roles.find((item) => item.value === nextRole)?.label}`,
      "仅用于 Demo 权限演示，正式产品不支持用户自行切换角色。",
    );
  };

  const showClientScene = (item: DemoScene<ClientDemoScene>) => {
    setRole("demo_all_access");
    setSurface("client");
    setSceneTab("client");
    setActiveSceneId(item.id);
    setClientDemoScene(item.scene);
    setPortalRevision((revision) => revision + 1);
    setDeveloperOpen(false);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 0);
  };

  const showAdminScene = (item: DemoScene<AdminDemoScene>) => {
    setRole("demo_all_access");
    setSurface("admin");
    setSceneTab("admin");
    setActiveSceneId(item.id);
    setAdminDemoScene(item.scene);
    setPortalRevision((revision) => revision + 1);
    setDeveloperOpen(false);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 0);
  };

  const resetShowcase = () => {
    setMockFlags(defaultFlags);
    setRole("demo_all_access");
    setSurface("client");
    setSceneTab("client");
    setActiveSceneId("client-workbench");
    setClientDemoScene({ view: "workbench" });
    setPortalRevision((revision) => revision + 1);
    notify("展示状态已重置", "已恢复全权限账号与默认成功结果。", "success");
  };

  return (
    <div className={`product-shell surface-${surface}`}>
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>

      <header className="global-header">
        <div className="brand-lockup" aria-label="远图 Yuantu">
          <span className="brand-mark" aria-hidden="true">
            远
          </span>
          <span className="brand-name">
            远图 <small>YUANTU</small>
          </span>
        </div>

        <nav className="surface-switch" aria-label="产品端切换">
          <button
            className={surface === "client" ? "is-active" : ""}
            type="button"
            onClick={() => setSurface("client")}
          >
            {t(locale, "client")}
          </button>
          <button
            className={surface === "admin" ? "is-active" : ""}
            type="button"
            onClick={() => setSurface("admin")}
          >
            {t(locale, "admin")}
          </button>
        </nav>

        <div className="global-actions">
          <label className="locale-control">
            <span className="sr-only">{t(locale, "localeLabel")}</span>
            <select
              aria-label={t(locale, "localeLabel")}
              value={locale}
              onChange={(event) =>
                setLocale(event.target.value as SupportedLocale)
              }
            >
              {supportedLocales.map((supportedLocale) => (
                <option key={supportedLocale} value={supportedLocale}>
                  {supportedLocale === "zh-CN"
                    ? "简体中文"
                    : "English · Shell"}
                </option>
              ))}
            </select>
          </label>
          <div className="role-switcher">
            <button
              className="role-trigger"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={roleMenuOpen}
              onClick={() => setRoleMenuOpen((open) => !open)}
            >
              <span className="role-avatar" aria-hidden="true">
                {currentRole.short}
              </span>
              <span className="role-trigger-copy">
                <small>{t(locale, "demoRole")}</small>
                <strong>{currentRole.label}</strong>
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            {roleMenuOpen && (
              <div className="role-menu" role="listbox" aria-label="选择演示角色">
                <div className="role-menu-heading">
                  <div>
                    <strong>角色切换器</strong>
                    <p>只用于展示权限边界</p>
                  </div>
                  <ShieldCheck size={18} aria-hidden="true" />
                </div>
                {roles.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    role="option"
                    aria-selected={item.value === role}
                    onClick={() => changeRole(item.value)}
                  >
                    <span className="role-avatar" aria-hidden="true">
                      {item.short}
                    </span>
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </span>
                    {item.value === role && <Check size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="main-content">
        {surface === "client" ? (
          <ClientPortal
            key={`client-${portalRevision}`}
            role={role === "demo_all_access" ? "super_admin" : role}
            mockFlags={mockFlags}
            demoScene={clientDemoScene}
            externalTasks={publishedTasks}
            onAudit={notify}
            taskMessages={taskMessages}
            onSendTaskMessage={sendTaskMessage}
            topbarAction={
              <label className="locale-control">
                <span className="sr-only">{t(locale, "localeLabel")}</span>
                <select
                  aria-label={t(locale, "localeLabel")}
                  value={locale}
                  onChange={(event) =>
                    setLocale(event.target.value as SupportedLocale)
                  }
                >
                  {supportedLocales.map((supportedLocale) => (
                    <option key={supportedLocale} value={supportedLocale}>
                      {supportedLocale === "zh-CN"
                        ? "简体中文"
                        : "English · Shell"}
                    </option>
                  ))}
                </select>
              </label>
            }
          />
        ) : (
          <AdminPortal
            key={`admin-${portalRevision}`}
            role={toAdminRole(role)}
            mockFlags={adminMockFlags}
            demoScene={adminDemoScene}
            externalAudits={sessionAudits}
            taskMessages={taskMessages}
            onSendTaskMessage={sendTaskMessage}
            onTaskPublished={syncPublishedTask}
            onAudit={(event: AdminAuditEvent) =>
              {
                setSessionAudits((events) => [
                  event,
                  ...events,
                ]);
                notify(
                  event.action,
                  `${event.operator} · ${event.target}${event.detail ? ` · ${event.detail}` : ""}`,
                  event.result === "成功" ? "success" : "warn",
                  false,
                );
              }
            }
          />
        )}
      </main>

      <button
        type="button"
        className={`developer-fab ${developerOpen ? "is-open" : ""}`}
        aria-expanded={developerOpen}
        aria-controls="showcase-panel"
        onClick={() => setDeveloperOpen((open) => !open)}
      >
        <Settings2 size={17} aria-hidden="true" />
        页面与状态
      </button>

      {developerOpen && (
        <button
          type="button"
          className="drawer-backdrop"
          aria-label="关闭页面与状态面板"
          onClick={() => setDeveloperOpen(false)}
        />
      )}

      <aside
        id="showcase-panel"
        className={`developer-panel ${developerOpen ? "is-open" : ""}`}
        aria-hidden={!developerOpen}
        inert={!developerOpen}
      >
        <div className="developer-panel-head">
          <div>
            <span className="eyebrow"><LayoutGrid size={13} /> Showcase navigator</span>
            <h2>页面与状态</h2>
            <p>直接打开全部已设计页面、弹窗和异常结果，无需按业务流程逐层触发。</p>
          </div>
          <button type="button" className="icon-button" aria-label="关闭" onClick={() => setDeveloperOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="showcase-overview">
          <span><MonitorSmartphone size={16} /> 可展示场景</span>
          <strong>{clientScenes.length + adminScenes.length}</strong>
          <small>客户端 {clientScenes.length} · 管理端 {adminScenes.length}</small>
        </div>

        <section className="developer-section" aria-labelledby="scene-heading">
          <div className="developer-section-heading">
            <div>
              <h3 id="scene-heading">页面直达</h3>
              <p>选择后会自动切换为全权限演示账号</p>
            </div>
          </div>
          <div className="showcase-tabs" role="tablist" aria-label="页面端选择">
            <button type="button" role="tab" aria-selected={sceneTab === "client"} className={sceneTab === "client" ? "is-active" : ""} onClick={() => setSceneTab("client")}>客户端</button>
            <button type="button" role="tab" aria-selected={sceneTab === "admin"} className={sceneTab === "admin" ? "is-active" : ""} onClick={() => setSceneTab("admin")}>管理端</button>
          </div>
          <div className="showcase-grid">
            {(sceneTab === "client" ? clientScenes : adminScenes).map((item) => (
              <button
                key={item.id}
                type="button"
                className={activeSceneId === item.id ? "is-active" : ""}
                onClick={() => sceneTab === "client" ? showClientScene(item as DemoScene<ClientDemoScene>) : showAdminScene(item as DemoScene<AdminDemoScene>)}
              >
                <strong>{item.label}</strong>
                <small>{item.helper}</small>
                {activeSceneId === item.id && <Check size={15} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </section>

        <section className="developer-section" aria-labelledby="state-heading">
          <div className="developer-section-heading">
            <div>
              <h3 id="state-heading">交互结果预设</h3>
              <p>预设后在对应页面执行操作即可看到结果</p>
            </div>
          </div>
          <div className="mock-control-list">
            <fieldset className="mock-segment">
              <legend>创作者数据</legend>
              <div>
                {[
                  ["creator-demo-all", "全权限"],
                  ["creator-001", "五星"],
                  ["creator-004", "一星"],
                ].map(([value, label]) => (
                  <button key={value} type="button" className={mockFlags.currentCreatorId === value ? "is-active" : ""} onClick={() => setMockFlags((flags) => ({ ...flags, currentCreatorId: value }))}>{label}</button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mock-segment">
              <legend>邀请领取</legend>
              <div>
                {([ ["success", "领取成功"], ["claimed", "已被领取"] ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={mockFlags.inviteOutcome === value ? "is-active" : ""} onClick={() => setMockFlags((flags) => ({ ...flags, inviteOutcome: value }))}>{label}</button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mock-segment">
              <legend>剧本访问</legend>
              <div>
                {([ ["active", "有效"], ["expired", "已过期"], ["frozen", "已冻结"] ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={mockFlags.scriptAccess === value ? "is-active" : ""} onClick={() => setMockFlags((flags) => ({ ...flags, scriptAccess: value }))}>{label}</button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mock-segment">
              <legend>文件上传</legend>
              <div>
                {([ ["success", "成功"], ["failed", "扫描失败"], ["duplicate", "重复文件"] ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={mockFlags.uploadResult === value ? "is-active" : ""} onClick={() => setMockFlags((flags) => ({ ...flags, uploadResult: value }))}>{label}</button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mock-segment">
              <legend>入驻审核</legend>
              <div>
                {([ ["pending", "待审核"], ["supplement", "补材料"], ["approved", "已通过"], ["rejected", "已拒绝"] ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={mockFlags.onboardingReview === value ? "is-active" : ""} onClick={() => setMockFlags((flags) => ({ ...flags, onboardingReview: value }))}>{label}</button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mock-segment">
              <legend>提现 / 打款结果</legend>
              <div>
                {([ ["success", "成功"], ["timeout", "超时"], ["failed", "失败"], ["unknown", "未知"] ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={mockFlags.chainResult === value ? "is-active" : ""} onClick={() => setMockFlags((flags) => ({ ...flags, chainResult: value }))}>{label}</button>
                ))}
              </div>
            </fieldset>

            <label className="mock-toggle">
              <span><strong>重复回调</strong><small>展示幂等拦截提示与记录</small></span>
              <input type="checkbox" checked={mockFlags.duplicateCallback} onChange={(event) => setMockFlags((flags) => ({ ...flags, duplicateCallback: event.target.checked }))} />
              <span className="toggle-track" aria-hidden="true" />
            </label>
            <label className="mock-toggle">
              <span><strong>强制权限拒绝</strong><small>展示禁用操作、拒绝提示和审计事件</small></span>
              <input type="checkbox" checked={mockFlags.permissionDenied} onChange={(event) => setMockFlags((flags) => ({ ...flags, permissionDenied: event.target.checked }))} />
              <span className="toggle-track" aria-hidden="true" />
            </label>
          </div>
        </section>

        <button type="button" className="showcase-reset" onClick={resetShowcase}>
          <RotateCcw size={15} />
          恢复默认展示状态
        </button>
      </aside>

      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div className={`toast toast-${toast.tone ?? "success"}`} key={toast.id}>
            <span className="toast-icon">
              {toast.tone === "warn" ? <ShieldCheck size={17} /> : <Check size={17} />}
            </span>
            <span>
              <strong>{toast.title}</strong>
              {toast.detail && <small>{toast.detail}</small>}
            </span>
            <button
              type="button"
              aria-label="关闭提示"
              onClick={() =>
                setToasts((items) => items.filter((item) => item.id !== toast.id))
              }
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
