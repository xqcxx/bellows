// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {ERC20} from "solmate/src/tokens/ERC20.sol";

/// @notice Open-faucet token for the testnet demo. Anyone can mint.
contract TestToken is ERC20 {
    constructor(string memory name_, string memory symbol_, uint8 decimals_) ERC20(name_, symbol_, decimals_) {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /// @notice Faucet: 1,000 units, for judges clicking around.
    function faucet() external {
        _mint(msg.sender, 1_000 * 10 ** decimals);
    }
}
