# LIORAH: A Peer-to-Peer Independent Digital Currency System

Document ID: LIO-011 · Version: Research Draft v1.0 · Publication status: Internal research draft

> **Provenance.** Generated research draft prepared from the consolidated requirements baseline. The owner-approved LIO-011 manuscript has not been supplied; when it is, it replaces this text in full. Generated from `scripts/build-website.py` — do not edit by hand.

## 1. Abstract

We describe LIORAH, a research design for an independent peer-to-peer electronic cash system that operates on its own blockchain. Ownership is established by digital signatures; the order of transactions is secured by a chain of proof-of-work that independent nodes verify for themselves. The design is deliberately derived from Bitcoin, as described by Satoshi Nakamoto in 2008 and implemented in Bitcoin Core, and changes only what a separate network requires: a distinct network identity, a distinct Genesis Block and a documented, integer-defined issuance schedule with no premine or privileged allocation. This draft states the design, credits its origins, and lists the open research questions — chiefly the security of a small proof-of-work network — that must be resolved before any network is operated.

## 2. Introduction

Payments on the internet ordinarily rely on trusted intermediaries to prevent the same money being spent twice. Nakamoto's contribution was to replace that trust with a public, append-only history whose ordering is made costly to rewrite by computational work, so that participants need trust only the rules and the majority of computing power, not any particular party [1].

LIORAH does not seek to improve on that idea. Its purpose is narrower: to establish, as an independent research project, a separately operated chain built on the maintained Bitcoin Core codebase [2], and to document every decision transparently enough that the network could, in principle, outlive its founder. LIORAH is not a token on an existing blockchain and is not an investment offering.

## 3. Transactions

A coin is defined as a chain of digital signatures. Value is held in *unspent transaction outputs* (UTXOs), each locked by a script — typically a requirement to present a signature from a particular public key. A transaction consumes one or more existing outputs as inputs, proves the right to spend each one, and creates new outputs. The sum of outputs may not exceed the sum of inputs; any difference is a fee to the miner.

Signatures alone prove authorisation but not uniqueness: an owner could sign two conflicting transactions. Preventing this double spend without a central ledger keeper is the problem the rest of the system solves.

## 4. Distributed Timestamp Server

Each block commits to a set of transactions through a Merkle root and to the previous block through its hash. The result is a timestamped chain in which altering any historical transaction changes every later block hash. A transaction is considered to exist at the time its block was accepted, and conflicting spends are resolved by the order the chain records.

## 5. Proof of Work

To make that ordering costly to rewrite, a block is valid only if the double SHA-256 hash of its 80-byte header is numerically below a target. Finding such a header requires, on average, a predictable amount of hashing; checking it requires one hash. Difficulty is periodically recalculated so that blocks arrive, on average, every 600 seconds regardless of total hash power.

Nodes accept the valid chain with the greatest cumulative work — not merely the longest. To alter a past block an attacker must redo its work and that of every block after it, and then overtake the honest chain.

LIORAH's initial research configuration reuses SHA-256d and Bitcoin-derived retargeting. Alternatives such as RandomX and ASERT are research candidates and are not adopted (see §15).

## 6. Peer-to-Peer Network

Nodes broadcast new transactions and blocks to their peers. Miners collect transactions into candidate blocks and search for proof of work; when one is found it is broadcast, and nodes accept it only if every transaction is valid and not already spent. Nodes express acceptance by building the next block on top of it. Temporary forks resolve when one branch accumulates more work.

LIORAH uses its own network magic, ports and address formats and disables Bitcoin's peer discovery so that the two networks never connect. Research nodes are isolated from the public internet and administrative RPC interfaces bind to localhost only.

## 7. Mining Incentives

The first transaction in each block — the coinbase — creates new coins for the block's miner and collects the transaction fees. This both distributes the currency without a central issuer and rewards the expenditure of work that secures the chain. As the subsidy halves toward zero, fees are intended to become the sole incentive.

LIORAH grants no premine, no founder or investor allocation and no mandatory developer or charity share of any block. Whether fees alone can secure a small network over the long term is an open question (§15).

## 8. Blockchain Storage

Raw blocks are stored in append-only files; the set of currently unspent outputs is maintained separately in a key-value database (LevelDB in Bitcoin Core) so that validating a new transaction does not require scanning history. Because transactions are committed through Merkle trees, old spent transactions could in principle be pruned while preserving block headers, and Bitcoin Core supports pruned operation. Header storage grows by only 80 bytes per block.

## 9. Simplified Payment Verification

A client can verify that a transaction is included in the chain without running a full node by keeping only block headers and requesting a Merkle branch linking the transaction to a block. This proves inclusion and the work built on top, but not validity: an SPV client trusts that the majority of hash power enforces the rules. Operators who need full assurance — and every research node in LIORAH's infrastructure — run full validation.

## 10. Combining and Splitting Value

Transactions may have multiple inputs and multiple outputs, so value can be combined from several smaller outputs and split into a payment and change. Amounts are integers in the smallest unit, the Lumi: 1 LIRH = 100,000,000 Lumi, giving eight decimal places of precision.

## 11. Privacy

The ledger is public, so privacy depends on keeping the link between keys and identities private. Using a new address for each payment limits linkage, though multi-input transactions can reveal common ownership. LIORAH inherits Bitcoin's pseudonymous — not anonymous — model. As a project rule, no personal information, including that of any child connected with the project's inspiration, is ever to be written to the chain.

## 12. Mathematical Security Model

Following Nakamoto [1], consider an honest chain and an attacker chain racing to extend from the same point. Let *p* be the probability that the honest network finds the next block and *q* = 1 − *p* the probability that the attacker does. The probability that an attacker ever catches up from *z* blocks behind is the gambler's-ruin result:

```
q_z = 1  if p ≤ q;    q_z = (q / p)^z  if p > q
```

When a recipient waits for *z* confirmations, the attacker's progress in that time is approximately Poisson-distributed with mean λ = z·q/p, giving the probability of a successful double spend:

```
P = 1 − Σ_k=0..z (λ^k e^−λ / k!) · (1 − (q/p)^z−k)
```

The probability falls exponentially with *z* while *q* < *p*. The model's crucial assumption is that honest nodes control most hash power. For a new SHA-256d chain that assumption is weak: an attacker can rent or redirect hash power from far larger networks, so *q* may exceed *p*, in which case the formula offers no protection at any depth. This is the central security limitation of LIORAH's initial design.

## 13. Monetary Policy

The block subsidy begins at 50 LIRH (5,000,000,000 Lumi) and halves every 210,000 blocks by integer right-shift:

```
subsidy(h) = 5,000,000,000 >> ⌊h / 210,000⌋ Lumi
```

The subsidy reaches zero after 33 halvings, at height 6,930,000. Summing the schedule gives a scheduled issuance of 20,999,999.97690000 LIRH, just below the nominal 21,000,000 LIRH because of rounding at each halving. If, as in Bitcoin, the Genesis coinbase output is not spendable, the potentially spendable issuance is 20,999,949.97690000 LIRH. There is no premine, no privileged allocation, no mandatory tax and no tail emission. Coinbase outputs mature after 100 blocks. These figures are design values; no LIRH exists.

## 14. Independent Open-Source Research

LIORAH is built from a maintained Bitcoin Core release rather than original cryptography or the obsolete 2009 implementation. Upstream copyright and license notices are preserved, and Bitcoin's inventions are attributed to their authors. Changes are kept minimal and documented in an architecture decision log. The project is self-funded and non-commercial; source publication, public contribution and any network operation each require separate review and approval.

## 15. Limitations and Research Requirements

- **Small-network security.** SHA-256d hash power is abundantly rentable; majority attacks on a new chain are cheap. Mitigations (alternative proof of work, checkpoints, merged mining) each carry trade-offs and none is adopted.

- **Difficulty stability.** Bitcoin's 2016-block retargeting reacts slowly to large hash-rate swings typical of small networks; ASERT and similar algorithms require evaluation.

- **Long-term fee security.** Whether fees can sustain security after subsidy decline is unresolved for any small network.

- **Replay and identity separation.** Transactions must not be valid on Bitcoin or any other chain; this requires explicit testing.

- **Legal scope.** Genesis generation, mining and network operation are conditional on legal clarification.

- **Naming.** The LIRH symbol and the LIORAH name and logo are provisional pending clearance.

- **Review.** No independent security review has been performed.

## 16. Conclusion

LIORAH proposes nothing new in cryptography or consensus. It proposes to apply Bitcoin's well-understood design to an independent, carefully documented research network with a transparent, privilege-free monetary schedule — and to be candid that a small proof-of-work chain faces serious, unsolved security problems. The project will proceed only as each milestone is tested, reviewed and authorised.

## 17. References

- S. Nakamoto, “Bitcoin: A Peer-to-Peer Electronic Cash System,” 2008. [https://bitcoin.org/bitcoin.pdf](https://bitcoin.org/bitcoin.pdf)

- Bitcoin Core contributors, Bitcoin Core source code. [https://github.com/bitcoin/bitcoin](https://github.com/bitcoin/bitcoin)

- Bitcoin developer documentation. [https://developer.bitcoin.org/](https://developer.bitcoin.org/)

- Satoshi Nakamoto Institute, primary-source archive. [https://nakamotoinstitute.org/](https://nakamotoinstitute.org/)

- R. C. Merkle, “Protocols for Public Key Cryptosystems,” IEEE Symposium on Security and Privacy, 1980.

- A. Back, “Hashcash — A Denial of Service Counter-Measure,” 2002.
