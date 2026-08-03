"use client";

import {
  Bell,
  Check,
  ChevronDown,
  ShieldCheck,
  X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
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
  const [mockFlags, setMockFlags] = useState<MockFlags>(defaultFlags);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sessionAudits, setSessionAudits] = useState<AdminAuditEvent[]>([]);
  const [taskMessages, setTaskMessages] = useState<TaskMessage[]>([
    ...initialTaskMessages,
  ]);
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

      <main id="main-content">
        {surface === "client" ? (
          <ClientPortal
            role={role === "demo_all_access" ? "super_admin" : role}
            mockFlags={mockFlags}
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
