// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @notice Rolling, swap-weighted view of which way flow is going.
/// @dev EWMA so we keep one slot per pool instead of a ring buffer.
library FlowMeter {
    struct Meter {
        int256 net; // EWMA of signed notional, WAD
        uint256 gross; // EWMA of absolute notional, WAD
    }

    uint256 internal constant WAD = 1e18;

    /// @dev alpha = 2 / (window + 1), the usual EWMA span conversion.
    function alpha(uint32 window) internal pure returns (uint256) {
        return (2 * WAD) / (uint256(window) + 1);
    }

    /// @param signedAmount positive = buy flow (taking the sell side), negative = sell flow.
    function update(Meter storage m, int256 signedAmount, uint32 window) internal {
        uint256 a = alpha(window);
        uint256 abs = signedAmount < 0 ? uint256(-signedAmount) : uint256(signedAmount);

        m.net = (m.net * int256(WAD - a) + signedAmount * int256(a)) / int256(WAD);
        m.gross = (m.gross * (WAD - a) + abs * a) / WAD;
    }

    /// @return -10_000 when flow is all sells, +10_000 when it is all buys, 0 when even.
    function imbalanceBps(Meter storage m) internal view returns (int256) {
        if (m.gross == 0) return 0;
        return (m.net * 10_000) / int256(m.gross);
    }
}
