#!/usr/bin/env bash
# GitBranch full test runner
# Usage:
#   ./tests/run.sh              — all suites
#   ./tests/run.sh api          — API suite only
#   ./tests/run.sh webhook      — Webhook suite only
#   ./tests/run.sh onchain      — On-chain suite only
#   ./tests/run.sh db           — DB suite only
#   ./tests/run.sh frontend     — Frontend suite only
#   ./tests/run.sh contracts    — Hardhat unit tests only

set -euo pipefail

SUITE="${1:-all}"

echo "════════════════════════════════════════════════════════════"
echo "  GitBranch Test Runner  |  $(date '+%Y-%m-%d %H:%M:%S')"
echo "════════════════════════════════════════════════════════════"

PASS=0
FAIL=0

run_e2e() {
  if [ "$SUITE" = "all" ] || [ "$SUITE" = "$1" ]; then
    if npx tsx tests/e2e.ts --suite "$1"; then
      PASS=$((PASS + 1))
    else
      FAIL=$((FAIL + 1))
    fi
  fi
}

run_contracts() {
  if [ "$SUITE" = "all" ] || [ "$SUITE" = "contracts" ]; then
    echo ""
    echo "── Contract Unit Tests (Hardhat) ──────────────────────────"
    if (cd contracts && npx hardhat test --network hardhat); then
      echo "✅ Contract tests passed"
      PASS=$((PASS + 1))
    else
      echo "❌ Contract tests failed"
      FAIL=$((FAIL + 1))
    fi
  fi
}

run_e2e api
run_e2e webhook
run_e2e onchain
run_e2e db
run_e2e frontend
run_contracts

echo ""
echo "════════════════════════════════════════════════════════════"
echo "  FINAL: suites passed=$PASS  failed=$FAIL"
echo "════════════════════════════════════════════════════════════"

[ "$FAIL" -eq 0 ] && exit 0 || exit 1
