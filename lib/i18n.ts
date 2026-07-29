export const supportedLocales = ["zh-CN", "en"] as const;
export type SupportedLocale = (typeof supportedLocales)[number];

export const defaultLocale: SupportedLocale = "zh-CN";

const messages = {
  "zh-CN": {
    client: "客户端",
    admin: "管理端",
    mockEnvironment: "本地 Mock 环境",
    timezone: "用户所在时区",
    utc: "协调世界时（UTC）",
    localeLabel: "界面语言",
    mockDisclaimer:
      "演示环境：链上交易、KYC、钱包风险与通知均为可切换 Mock，不会产生真实资金或身份验证。",
    developerDemo: "开发者演示",
    demoRole: "演示角色",
  },
  en: {
    client: "Creator",
    admin: "Admin",
    mockEnvironment: "Local mock environment",
    timezone: "Local time zone",
    utc: "Coordinated Universal Time (UTC)",
    localeLabel: "Interface language",
    mockDisclaimer:
      "Demo only: chain, KYC, wallet risk and notifications are simulated. No real funds or identity checks.",
    developerDemo: "Demo controls",
    demoRole: "Demo role",
  },
} as const;

export type MessageKey = keyof (typeof messages)["zh-CN"];

export function t(locale: SupportedLocale, key: MessageKey) {
  return messages[locale][key];
}

export function formatZonedTime(
  value: string | number | Date,
  options?: {
    locale?: SupportedLocale;
    timeZone?: string;
    includeZone?: boolean;
  },
) {
  const {
    locale = defaultLocale,
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
    includeZone = true,
  } = options ?? {};

  return new Intl.DateTimeFormat(locale, {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(includeZone ? { timeZoneName: "short" } : {}),
  }).format(new Date(value));
}

export function formatUtcTime(value: string | number | Date) {
  return `${new Date(value).toISOString().replace("T", " ").slice(0, 16)} UTC`;
}
