#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
rpc_url=http://127.0.0.1:8546
frontend_url=http://127.0.0.1:3001

for tool in anvil cast forge make node npm; do
  command -v "$tool" >/dev/null || { printf 'Missing command: %s\n' "$tool" >&2; exit 1; }
done

if [[ ! -f "$root/contracts/lib/v4-periphery/src/utils/BaseHook.sol" || ! -f "$root/contracts/lib/forge-std/src/Script.sol" ]]; then
  make -C "$root/contracts" install
fi
if [[ ! -x "$root/frontend/node_modules/.bin/next" ]]; then
  npm --prefix "$root/frontend" ci
fi

if cast chain-id --rpc-url "$rpc_url" >/dev/null 2>&1; then
  printf 'Port 8546 already has an RPC server. Stop it before starting a fresh demo.\n' >&2
  exit 1
fi

logs=$(mktemp -d)
anvil_pid=
frontend_pid=
cleanup() {
  if [[ -n "$frontend_pid" ]]; then kill "$frontend_pid" 2>/dev/null || true; fi
  if [[ -n "$anvil_pid" ]]; then kill "$anvil_pid" 2>/dev/null || true; fi
  rm -f -- "$logs/anvil" "$logs/deploy"
  rmdir -- "$logs"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

anvil --host 127.0.0.1 --port 8546 --chain-id 31337 --hardfork cancun --allow-origin "$frontend_url" --silent >"$logs/anvil" 2>&1 &
anvil_pid=$!
for _ in {1..50}; do
  if ! kill -0 "$anvil_pid" 2>/dev/null; then cat "$logs/anvil" >&2; exit 1; fi
  if cast chain-id --rpc-url "$rpc_url" >/dev/null 2>&1; then break; fi
  sleep 0.1
done

export BELLOWS_DEMO_TRADER=$(cast rpc --rpc-url "$rpc_url" eth_accounts | node -pe 'JSON.parse(require("node:fs").readFileSync(0, "utf8"))[0]')
printf 'Deploying Bellows to local Anvil…\n'
if ! (cd "$root/contracts" && forge script script/DeployDemo.s.sol:DeployDemo --rpc-url "$rpc_url" \
  --broadcast --unlocked --sender "$BELLOWS_DEMO_TRADER" --slow --color never) >"$logs/deploy" 2>&1; then
  cat "$logs/deploy" >&2
  exit 1
fi

demo_address() {
  awk -v label="$1" '$1 == label { print $2; exit }' "$logs/deploy"
}

export BELLOWS_DEMO_HOOK=$(demo_address BELLOWS_HOOK)
export BELLOWS_DEMO_ROUTER=$(demo_address BELLOWS_ROUTER)
export BELLOWS_DEMO_TOKEN0=$(demo_address BELLOWS_TOKEN0)
export BELLOWS_DEMO_TOKEN1=$(demo_address BELLOWS_TOKEN1)
export BELLOWS_DEMO_BLOCK=$(cast block-number --rpc-url "$rpc_url")
export BELLOWS_DEMO_SNAPSHOT=$(cast rpc --rpc-url "$rpc_url" evm_snapshot | tr -d '"')
export BELLOWS_DEMO_SESSION=${logs##*/}
export BELLOWS_DEMO=1

printf '\nOpen %s/demo for the Bellows walkthrough. Ctrl+C stops both servers.\n\n' "$frontend_url"
(cd "$root/frontend" && exec ./node_modules/.bin/next dev --hostname 127.0.0.1 --port 3001) &
frontend_pid=$!
wait "$frontend_pid"
