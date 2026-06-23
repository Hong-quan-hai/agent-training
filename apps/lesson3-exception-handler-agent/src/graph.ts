import { ChatOpenAI } from "@langchain/openai";
import { StateGraph, START, END, Annotation } from "@langchain/langgraph";
import { MOCK_GIT_LOGS } from "./mock/data.js";
import { z } from "zod";

// 状态定义
export const GraphState = Annotation.Root({
  exceptions: Annotation<any[]>({ reducer: (x, y) => y ?? x, default: () => [] }),
  currentException: Annotation<any | null>({ reducer: (x, y) => y ?? x, default: () => null }),
  diagnosticReport: Annotation<any | null>({ reducer: (x, y) => y ?? x, default: () => null }),
  status: Annotation<string>({ reducer: (x, y) => y, default: () => "idle" }),
});

// Mock 模式：无 API Key 时用预置规则分流；有 Key 时自动切换真实 LLM
const model = process.env.OPENAI_API_KEY
  ? new ChatOpenAI({ temperature: 0 })
  : {
      withStructuredOutput: (schema: any) => ({
        invoke: async (input: string) => {
          console.log("⚠️ [Mock Mode] 无 API Key，按预置规则分流（纯字符串匹配，非 LLM）。");
          return input.includes("TypeError") ? { isCodeBug: true } : { isCodeBug: false };
        }
      })
    } as any;

// 节点 1: 过滤
async function filterNode(state: typeof GraphState.State) {
  console.log("\n[Node: Filter] 检查异常类型...");
  const ex = state.exceptions[0];
  const schema = z.object({ isCodeBug: z.boolean() });
  // prompt 必须包含 type 和 message — 真实 LLM 需要两者做判断
  // 原来的 `判断是否为代码 Bug: ${ex.message}` 缺少 type，mock 模式下会误分类
  const res = await model.withStructuredOutput(schema).invoke(
    `异常类型: ${ex.type}\n异常信息: ${ex.message}\n判断是否为代码 Bug`
  );
  
  return {
    currentException: res.isCodeBug ? ex : null,
    exceptions: state.exceptions.slice(1),
    status: res.isCodeBug ? "diagnosing" : "filtered"
  };
}

// 节点 2: 诊断
async function diagnoseNode(state: typeof GraphState.State) {
  console.log("[Node: Diagnose] 提取堆栈信息...");
  const ex = state.currentException!;
  const fileMatch = ex.stack.match(/at\s+(.+)\s+\((.+):(\d+):(\d+)\)/);
  const file = fileMatch ? fileMatch[2] : "unknown";
  
  return {
    diagnosticReport: { file, introductionVersion: ex.bundleId }
  };
}

// 节点 3: 溯源
async function traceNode(state: typeof GraphState.State) {
  console.log("[Node: Trace] 关联 Git 记录...");
  const report = state.diagnosticReport!;
  const git = MOCK_GIT_LOGS[report.file] || { author: "System" };
  
  return {
    diagnosticReport: { ...report, author: git.author, reason: `由 ${git.author} 引入` }
  };
}

// 节点 4: 告警
async function notifyNode(state: typeof GraphState.State) {
  const report = state.diagnosticReport!;
  console.log(`📢 [告警] 发现真 Bug！负责人: ${report.author}, 位置: ${report.file}`);
  return { status: "notified" };
}

// 构图
const workflow = new StateGraph(GraphState)
  .addNode("filter", filterNode)
  .addNode("diagnose", diagnoseNode)
  .addNode("trace", traceNode)
  .addNode("notify", notifyNode)
  .addEdge(START, "filter")
  .addConditionalEdges("filter", (s) => s.currentException ? "diagnose" : END)
  .addEdge("diagnose", "trace")
  .addEdge("trace", "notify")
  .addEdge("notify", END);

export const app = workflow.compile();
