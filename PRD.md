# Dorm Marketplace - Product Requirements Document

## 1) Scope Cut (Exactly 3)

1. In-app payments are out of scope because Day 1 only needs listing and claiming, not transaction processing complexity.
2. Real-time chat between buyer and seller is out of scope because pickup coordination can happen outside the prototype.
3. Advanced search and recommendation features are out of scope because the MVP can work with a simple list and status filtering.

## 2) MVP Features (Exactly 3)

1. Sellers can create item listings with title, category, dorm pickup spot, and optional display price (or mark as free).
2. Students can view current listings and claim an available item, which immediately locks the item from other claimers.
3. Item lifecycle management supports claim expiration and seller overrides (mark sold / force remove) so stale or external sales are resolved.

## 3) Acceptance Criteria - Claim Item Flow (Given/When/Then)

1. Given an item is in Available status, when Student A and Student B try to claim it at nearly the same time, then exactly one claim succeeds and the other student sees the item is no longer available.
2. Given an item is Claimed with an expiration timer, when the timer expires before handoff confirmation, then the claim is automatically cleared and the item returns to Available status.
3. Given an item is currently Claimed, when the seller uses Mark as Sold or Force Remove, then the listing is immediately moved out of Available inventory and no further claims are accepted.
