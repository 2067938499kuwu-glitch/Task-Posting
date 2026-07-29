import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("产品拆分客户端、管理端、集中数据和状态机", async () => {
  const [page, shell, client, admin, data, engine, i18n] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("components/AppShell.tsx", root), "utf8"),
    readFile(new URL("components/client/ClientPortal.tsx", root), "utf8"),
    readFile(new URL("components/admin/AdminPortal.tsx", root), "utf8"),
    readFile(new URL("lib/mock-data.ts", root), "utf8"),
    readFile(new URL("lib/mock-engine.ts", root), "utf8"),
    readFile(new URL("lib/i18n.ts", root), "utf8"),
  ]);

  assert.match(page, /AppShell/);
  assert.match(shell, /ClientPortal/);
  assert.match(shell, /AdminPortal/);
  assert.match(`${shell}\n${i18n}`, /链上交易、KYC、钱包风险与通知均为可切换 Mock/);
  assert.match(data, /export const creators/);
  assert.match(data, /export const tasks/);
  assert.match(engine, /acceptInvitationAtomically/);
  assert.match(engine, /applyWithdrawalCallbackIdempotently/);
  assert.match(client, /动态水印|水印/);
  assert.match(client, /无法绝对阻止|拍照|人工转录/);
  assert.match(client, /创作工作台/);
  assert.match(client, /个人中心/);
  assert.match(client, /accept="\.zip,application\/zip"/);
  assert.match(client, /role="tablist"/);
  assert.doesNotMatch(client, /download\s*=/i);
  assert.match(admin, /权限|越权/);
  assert.match(admin, /审计/);
  assert.match(admin, /单个 ZIP 压缩包/);
  assert.match(shell, /demo_all_access/);
});
