"use client";

import {
  Bell,
  Check,
  ChevronDown,
  FlaskConical,
  Globe2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AdminPortal,
  type AdminAuditEvent,
  type AdminMockFlags,
  type AdminRole,
} from "@/components/admin/AdminPortal";
import { ClientPortal } from "@/components/client/ClientPortal";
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
  kycResult: "passed" | "pending" | "restricted";
  walletRisk: "low" | "high";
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
    description: "账号限制与合规结论",
  },
  {
    value: "super_admin",
    label: "超级管理员",
    short: "超",
    description: "权限、规则与高风险开关",
  },
];

const defaultFlags: MockFlags = {
  currentCreatorId: "creator-demo-all",
  inviteOutcome: "success",
  scriptAccess: "active",
  uploadResult: "success",
  onboardingReview: "approved",
  kycResult: "passed",
  walletRisk: "low",
  chainResult: "success",
  duplicateCallback: true,
  permissionDenied: false,
};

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
  const [mockFlags, setMockFlags] = useState<MockFlags>(defaultFlags);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sessionAudits, setSessionAudits] = useState<AdminAuditEvent[]>([]);
  const [taskMessages, setTaskMessages] = useState<TaskMessage[]>([
    ...initialTaskMessages,
  ]);
  const [auditCount, setAuditCount] = useState(18);
  const nextToastId = useRef(0);
  const [timeZoneLabel, setTimeZoneLabel] = useState("Asia/Shanghai");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimeZoneLabel(
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai",
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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

  const adminMockFlags: AdminMockFlags = {
    chainResult: mockFlags.chainResult,
    paymentOutcome: mockFlags.chainResult,
    duplicateCallback: mockFlags.duplicateCallback,
    walletRisk: mockFlags.walletRisk,
    kycResult:
      mockFlags.kycResult === "passed"
        ? "passed"
        : mockFlags.kycResult === "pending"
          ? "review"
          : "failed",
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
      setAuditCount((count) => count + 1);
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
        kycResult: "passed",
        walletRisk: "low",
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

  const setFlag = <K extends keyof MockFlags>(key: K, value: MockFlags[K]) => {
    setMockFlags((flags) => ({ ...flags, [key]: value }));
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
          <span className="mock-stamp">
            <FlaskConical size={14} aria-hidden="true" />
            {t(locale, "mockEnvironment")}
          </span>
          <span className="timezone-label" title={t(locale, "timezone")}>
            <Globe2 size={15} aria-hidden="true" />
            {timeZoneLabel}
          </span>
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
          <button
            className="icon-button"
            type="button"
            aria-label="通知概览"
            onClick={() =>
              notify(
                `当前共有 ${taskMessages.length} 条项目消息`,
                surface === "client"
                  ? "可在创作台的“消息通知”中按项目查看。"
                  : "可在任务管理的“任务私信”中按项目查看。",
              )
            }
          >
            <Bell size={18} />
            <span className="notification-dot" />
          </button>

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

      <div className="demo-disclaimer" role="note">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>
          {t(locale, "mockDisclaimer")}
        </span>
        {role === "demo_all_access" &&
          mockFlags.currentCreatorId === "creator-demo-all" && (
          <span className="demo-account-chip">
            <Check size={13} aria-hidden="true" />
            creator-demo-all · 全权限已开启
          </span>
          )}
        <span className="audit-counter">本次会话审计事件 {auditCount}</span>
      </div>

      <main id="main-content">
        {surface === "client" ? (
          <ClientPortal
            role={role === "demo_all_access" ? "super_admin" : role}
            mockFlags={mockFlags}
            onAudit={notify}
            taskMessages={taskMessages}
            onSendTaskMessage={sendTaskMessage}
          />
        ) : (
          <AdminPortal
            role={toAdminRole(role)}
            mockFlags={adminMockFlags}
            externalAudits={sessionAudits}
            taskMessages={taskMessages}
            onSendTaskMessage={sendTaskMessage}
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
        className={`developer-fab ${developerOpen ? "is-open" : ""}`}
        type="button"
        onClick={() => setDeveloperOpen((open) => !open)}
        aria-expanded={developerOpen}
        aria-controls="developer-panel"
      >
        {developerOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        <span>
          {developerOpen
            ? locale === "zh-CN"
              ? "收起演示面板"
              : "Close controls"
            : t(locale, "developerDemo")}
        </span>
      </button>

      <aside
        className={`developer-panel ${developerOpen ? "is-open" : ""}`}
        id="developer-panel"
        aria-hidden={!developerOpen}
        inert={!developerOpen}
      >
        <div className="developer-panel-head">
          <div>
            <span className="eyebrow">
              <Settings2 size={14} />
              Developer demo
            </span>
            <h2>Mock 结果切换</h2>
            <p>仅影响本地演示；业务页面不会显示技术调试信息。</p>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="关闭开发者面板"
            onClick={() => setDeveloperOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <div className="mock-control-list">
          <MockSegment
            label="创作者场景"
            value={mockFlags.currentCreatorId}
            options={[
              ["creator-demo-all", "全权限演示账号"],
              ["creator-001", "未评级 / KYC"],
              ["creator-002", "一星 / 申诉"],
              ["creator-003", "三星 / 创作"],
              ["creator-004", "五星 / 提现"],
              ["creator-005", "限制接单"],
              ["creator-006", "冻结账号"],
            ]}
            onChange={(value) => {
              setFlag("currentCreatorId", value);
              if (value === "creator-demo-all") {
                setRole("demo_all_access");
              } else if (role === "demo_all_access") {
                setRole("creator");
              }
            }}
          />
          <MockSegment
            label="多人邀请结果"
            value={mockFlags.inviteOutcome}
            options={[
              ["success", "当前用户锁定"],
              ["claimed", "已被他人领取"],
            ]}
            onChange={(value) => setFlag("inviteOutcome", value as MockFlags["inviteOutcome"])}
          />
          <MockSegment
            label="剧本访问权限"
            value={mockFlags.scriptAccess}
            options={[
              ["active", "有效"],
              ["expired", "已过期"],
              ["frozen", "账号冻结"],
            ]}
            onChange={(value) => setFlag("scriptAccess", value as MockFlags["scriptAccess"])}
          />
          <MockSegment
            label="作品上传结果"
            value={mockFlags.uploadResult}
            options={[
              ["success", "扫描通过"],
              ["failed", "扫描失败"],
              ["duplicate", "重复提交"],
            ]}
            onChange={(value) => setFlag("uploadResult", value as MockFlags["uploadResult"])}
          />
          <MockSegment
            label="新人入驻审核"
            value={mockFlags.onboardingReview}
            options={[
              ["pending", "待审核"],
              ["supplement", "补充材料"],
              ["approved", "已通过"],
              ["rejected", "已拒绝"],
            ]}
            onChange={(value) =>
              setFlag("onboardingReview", value as MockFlags["onboardingReview"])
            }
          />
          <MockSegment
            label="身份验证"
            value={mockFlags.kycResult}
            options={[
              ["passed", "通过"],
              ["pending", "待复核"],
              ["restricted", "地区受限"],
            ]}
            onChange={(value) => setFlag("kycResult", value as MockFlags["kycResult"])}
          />
          <MockSegment
            label="钱包风险"
            value={mockFlags.walletRisk}
            options={[
              ["low", "低风险"],
              ["high", "高风险拦截"],
            ]}
            onChange={(value) => setFlag("walletRisk", value as MockFlags["walletRisk"])}
          />
          <MockSegment
            label="模拟链上结果"
            value={mockFlags.chainResult}
            options={[
              ["success", "成功"],
              ["timeout", "超时"],
              ["failed", "失败"],
              ["unknown", "状态未知"],
            ]}
            onChange={(value) => setFlag("chainResult", value as MockFlags["chainResult"])}
          />

          <label className="mock-toggle">
            <span>
              <strong>重复链上回调</strong>
              <small>验证幂等，不重复记账</small>
            </span>
            <input
              type="checkbox"
              checked={mockFlags.duplicateCallback}
              onChange={(event) => setFlag("duplicateCallback", event.target.checked)}
            />
            <span className="toggle-track" aria-hidden="true" />
          </label>
          <label className="mock-toggle">
            <span>
              <strong>模拟越权拒绝</strong>
              <small>记录被拒操作与角色</small>
            </span>
            <input
              type="checkbox"
              checked={mockFlags.permissionDenied}
              onChange={(event) => setFlag("permissionDenied", event.target.checked)}
            />
            <span className="toggle-track" aria-hidden="true" />
          </label>
        </div>

        <button
          className="button button-secondary button-block"
          type="button"
          onClick={() => {
            setMockFlags(defaultFlags);
            notify("Mock 结果已重置", "已恢复推荐演示路径。");
          }}
        >
          <RotateCcw size={16} />
          重置推荐场景
        </button>
      </aside>

      {developerOpen && (
        <button
          className="drawer-backdrop"
          type="button"
          aria-label="关闭开发者面板"
          onClick={() => setDeveloperOpen(false)}
        />
      )}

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

function MockSegment({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="mock-segment">
      <legend>{label}</legend>
      <div>
        {options.map(([optionValue, optionLabel]) => (
          <button
            type="button"
            key={optionValue}
            className={optionValue === value ? "is-active" : ""}
            onClick={() => onChange(optionValue)}
          >
            {optionLabel}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
