-include .env

FORGE_STD_REV := 77041d2ce690e692d6e03cc812b57d1ddaa4d505
# This revision still contains BaseHook and HookMiner under src/utils.
V4_PERIPHERY_REV := 3779387e5d296f39df543d23524b050f89a62917

install:
	forge install --root "$(CURDIR)" --no-git \
		foundry-rs/forge-std@rev=$(FORGE_STD_REV) Uniswap/v4-periphery@rev=$(V4_PERIPHERY_REV)

build:
	forge build

test:
	forge test -vv

gas:
	forge test --gas-report

deploy:
	forge script script/Deploy.s.sol:Deploy --rpc-url $(UNICHAIN_SEPOLIA_RPC_URL) --broadcast -vvv

.PHONY: install build test gas deploy
