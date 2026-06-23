export interface Exception {
  id: string;
  type: string;
  message: string;
  stack: string;
  bundleId: string;
  timestamp: string;
}

export const MOCK_EXCEPTIONS: Exception[] = [
  {
    id: "ex_101",
    type: "TypeError",
    message: "Cannot read property 'price' of undefined",
    stack: "TypeError: Cannot read property 'price' of undefined\n    at CartService.calculate (src/services/CartService.ts:24:12)\n    at ...",
    bundleId: "shopping-cart-v1.0.5",
    timestamp: "2026-05-26T14:00:00Z"
  },
  {
    id: "ex_102",
    type: "WebScannerError",
    message: "Suspicious UA detected",
    stack: "Error: 403 Forbidden\n    at SecurityMiddleware.check (src/middleware/Security.ts:15:9)",
    bundleId: "unknown",
    timestamp: "2026-05-26T14:10:00Z"
  }
];

export const MOCK_GIT_LOGS: Record<string, any> = {
  "src/services/CartService.ts": {
    hash: "f2e4a1b",
    author: "Li Si",
    date: "2026-05-26T09:00:00Z",
    message: "refactor: simplify cart logic"
  }
};
