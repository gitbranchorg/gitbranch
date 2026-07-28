#!/usr/bin/env npx tsx
/**
 * GitBranch Contract Unit Tests — wraps hardhat test
 * Run directly: npx tsx tests/contracts.test.ts
 * (delegates to: cd contracts && npx hardhat test)
 */
import { execSync } from "node:child_process";

console.log("Running Hardhat contract tests...\n");
try {
  execSync("cd contracts && npx hardhat test --network hardhat", {
    stdio: "inherit",
    timeout: 120_000,
  });
  process.exit(0);
} catch {
  process.exit(1);
}
