// Agent NERO — Type Definitions
// All interfaces and types for the persistent agent pool

import Anthropic from "@anthropic-ai/sdk";

// ─── Agent Configuration ────────────────────────────────────────────────────

export type ApiKeyInput = string | (() => Promise<string>);

export type ModelChoice = "opus" | "sonnet";

export const MODEL_MAP: Record<ModelChoice, string> = {
  opus: "claude-opus-4-6",
  sonnet: "claude-sonnet-4-6",
};

export interface AgentConfig {
  name: string;
  role: string;
  systemPrompt: string;
  model: ModelChoice;
  tags: string[];
  maxHistoryMessages: number;
  maxTokensPerResponse: number;
}

// ─── Agent State ────────────────────────────────────────────────────────────

export type AgentStatus = "idle" | "busy" | "error";

export interface AgentState {
  config: AgentConfig;
  status: AgentStatus;
  errorMessage?: string;
  messageCount: number;
  tokensUsed: number;
  createdAt: Date;
  lastActiveAt: Date;
}

// ─── Conversation Types ─────────────────────────────────────────────────────

export type MessageParam = Anthropic.MessageParam;
export type ContentBlock = Anthropic.ContentBlock;
export type ToolUseBlock = Anthropic.ToolUseBlock;
export type ToolResultBlockParam = Anthropic.ToolResultBlockParam;
export type Tool = Anthropic.Tool;

// ─── Memory Bus ─────────────────────────────────────────────────────────────

export interface MemoryEntry {
  key: string;
  value: string;
  writtenBy: string;
  writtenAt: Date;
  version: number;
}

// ─── Agent Tool Definitions ─────────────────────────────────────────────────

export interface AgentToolExecutor {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<string>;
}

// ─── Pool Status ────────────────────────────────────────────────────────────

export interface AgentStatusReport {
  name: string;
  role: string;
  status: AgentStatus;
  model: ModelChoice;
  messageCount: number;
  tokensUsed: number;
  tags: string[];
  createdAt: string;
  lastActiveAt: string;
  errorMessage?: string;
}

export interface PoolStatusReport {
  totalAgents: number;
  agents: AgentStatusReport[];
  memoryEntries: number;
}
