-include .env

install:
	forge install foundry-rs/forge-std
	forge install Uniswap/v4-periphery

build:
	forge build

test:
	forge test -vv

gas:
	forge test --gas-report

deploy:
	forge script script/Deploy.s.sol:Deploy --rpc-url $(UNICHAIN_SEPOLIA_RPC_URL) --broadcast -vvv

.PHONY: install build test gas deploy
