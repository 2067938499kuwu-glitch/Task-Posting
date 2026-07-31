export type TaskMessageSender = "creator" | "admin";

export interface TaskMessageImage {
  kind: "image";
  name: string;
  url: string;
}

export interface TaskMessage {
  id: string;
  taskId: string;
  sender: TaskMessageSender;
  senderName: string;
  body: string;
  sentAt: string;
  attachment?: TaskMessageImage;
}

export interface SendTaskMessageInput {
  taskId: string;
  sender: TaskMessageSender;
  senderName: string;
  body: string;
  attachment?: TaskMessageImage;
}

export const initialTaskMessages: readonly TaskMessage[] = [
  {
    id: "message-task-001-1",
    taskId: "task-001",
    sender: "creator",
    senderName: "林知遥",
    body: "已收到任务，请确认试稿部分是否需要保留片尾品牌字标。",
    sentAt: "2026-07-29T09:18:00.000Z",
  },
  {
    id: "message-task-001-2",
    taskId: "task-001",
    sender: "admin",
    senderName: "任务运营",
    body: "需要保留，试稿和正式卡次都使用同一版品牌字标规范。",
    sentAt: "2026-07-29T09:26:00.000Z",
  },
];
