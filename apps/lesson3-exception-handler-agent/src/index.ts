import "dotenv/config";
import { app } from "./graph.js";
import { MOCK_EXCEPTIONS } from "./mock/data.js";

async function main() {
  console.log("🚀 异常处理 Agent 启动...");
  for (const ex of MOCK_EXCEPTIONS) {
    console.log(`\n>>> 正在处理异常: ${ex.id} (${ex.type})`);
    await app.invoke({ exceptions: [ex] });
  }
}

main().catch(console.error);
