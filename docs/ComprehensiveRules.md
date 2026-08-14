## Comprehensive Rulebook

### 1. Game Overview & Components

* **Players:** 4
* **Win Condition:** Be the last surviving player, or hold the highest life total when all hands are empty after the deck runs out.
* **Deck Structure:** A shared 32-card deck consisting of **4 copies each** of 8 distinct cards: *Red, Orange, Yellow, Green, Blue, Indigo, Violet,* and *Unicorn*.

---

### 2. Player State & Anatomy of a Card

#### Player State

Each player maintains the following state during play:

1. **Life**

   * Each player starts with **8 Life**.
   * Damage reduces Life.
   * Healing restores Life.
   * A player's Life cannot be reduced below 0.
   * If a player's Life reaches **0**, that player is immediately eliminated.

2. **Tags**

   * Tags are named status markers with a **duration counter**, written as `Tag Name X`.
   * Examples include `Infused 2`, `Marked 4`, and `Focused 2`.
   * Tags have **no intrinsic effect**. A Tag only matters when a card effect explicitly refers to it.
   * A player may have multiple different Tags at the same time.
   * A player may have only one Tag of each name at a time.

##### Gaining Tags

When a player gains a Tag they do not currently have, add that Tag with the listed duration. If a player gains a Tag they already have, replace its current duration with the newly listed duration.

**Example:**
A player with `Infused 3` who gains `Infused 2` now has `Infused 2`.

##### Removing Tags

When an effect removes a named Tag, remove that Tag and its entire remaining duration. When an effect says to **remove all Tags**, remove every Tag currently on that player.

##### Total Tag Duration

A player's **total Tag duration** is the sum of the duration counters of all Tags they currently have.

**Example:**
A player with `Infused 2`, `Marked 4`, and `Focused 2` has a total Tag duration of **8**.

A player with no Tags has a total Tag duration of **0**.

##### Tag Duration

During the **Cleanup & Draw Phase**, reduce the duration of every Tag on every surviving player by **1**. If a Tag's duration reaches **0**, remove it immediately.

* Each Tag has a duration counter (e.g., `2` means 2 rounds).

#### Card Anatomy

Every card features three primary components:

* **Name:** The card's identity (*e.g., Red, Unicorn*).
* **Speed:** A fixed numerical value determining resolution order (higher numbers resolve first).
* **Effect List:** An ordered sequence of actions executed when the card resolves. **Each individual effect specifies its own Target.**

```
┌──────────────────────────────────────┐
│ [NAME] RED                           │
│ [SPEED] 8                            │
├──────────────────────────────────────┤
│ 1. [TARGET: Left]  Deal 1 damage.    │
│ 2. [TARGET: Left]  Apply Burn 2.     │
└──────────────────────────────────────┘

```

---

### 3. Targeting Rules

To maintain fast, automatic play, card effects use **only** four explicit spatial targets:

| Target | Description |
| --- | --- |
| **Self** | The player who played the card. |
| **All** | Every active player currently in the game (including Self). |
| **Left** | The active player directly to the controller's left. |
| **Right** | The active player directly to the controller's right. |

> **Skipping Eliminated Players:** "Left" and "Right" always reference the nearest *active* (surviving) player in that direction. Eliminated players are ignored.

---

### 4. Setup

1. **Shuffle Deck:** Thoroughly shuffle the 32-card shared deck and place it in the center.
2. **Set Starting Life:** Each player sets their life total to **8**.
3. **Initial Hand:** Each player draws **4 cards** from the shared deck.

---

### 5. Round Structure

Each round proceeds through four sequential phases:

```
[1. Planning Phase] ➔ [2. Reveal Phase] ➔ [3. Resolution Phase] ➔ [4. Cleanup & Draw Phase]

```

#### Phase 1: Planning Phase

* All players simultaneously choose **1 card** from their hand and place it face down in front of them.
* Selected cards cannot be changed once placed face down.

#### Phase 2: Reveal Phase

* All players simultaneously flip their chosen card face up.

#### Phase 3: Resolution Phase

* Cards resolve one at a time in order from **Highest Speed to Lowest Speed**.
* **Speed Ties:** If two or more revealed cards have equal Speed, break the tie randomly (e.g., coin flip, roll a die) to establish which tied card resolves first.
* **Resolving a Card:** Execute the card's Effect List sequentially from top to bottom.
* If an effect checks for Tags, evaluate the target's current Tags at the exact moment that specific effect executes.


* **Mid-Phase Elimination:** If a player reaches 0 or lower Life, they are instantly eliminated. Any unresolved card played by an eliminated player is discarded without executing its effects.

#### Phase 4: Cleanup & Draw Phase

1. **Tag Decay:** Decrement the count of every active Tag on every surviving player by **1**.
* If a Tag's count reaches **0**, remove that Tag immediately.


2. **Draw:** Each surviving player draws **1 card** from the top of the shared deck.
* *If the shared deck is empty, players do not draw.*



---

### 6. Game End & Victory Conditions

#### Primary Victory (Elimination)

* The instant only **1 player remains alive**, that player wins immediately.

#### Secondary Victory (Deck-Out & Hand Empty)

* If the shared deck runs out of cards during Phase 4, the game continues using only the cards remaining in players' hands.
* When a round ends and **all surviving players have 0 cards in hand**, the game ends.
* **Winner:** The player with the **highest Life total**.
* **Ties:** If multiple surviving players are tied for the highest Life total, they share the victory.

---