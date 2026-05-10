# Design Brief

**Purpose**: Premium peer-to-peer blockchain wallet + deployer-only admin panel for Ubuntium ($UBT) — immutable, trustworthy, fintech-grade.

**Tone**: Minimalist brutalism with neon accents. No decorative fuzz. Every pixel serves clarity, trust signaling, or admin efficiency.

**Differentiation**: Dark-first, high-contrast brutalism + glowing cyan accents. Monospace technical data. Sharp edges. Admin panel mirrors wallet aesthetic — no separate design language.

**Color Palette**:
| Token | Light | Dark | Usage |
|---|---|---|---|
| **Background** | 0.98 0.01 240 | 0.11 0.01 240 | Page base (deep navy) |
| **Card** | 0.96 0.01 240 | 0.16 0.02 240 | Elevation layer, wallets, transactions, admin cards |
| **Primary** | 0.50 0.25 260 | 0.55 0.24 259 | CTA, nav active (electric blue) |
| **Accent** | 0.62 0.24 120 | 0.65 0.22 120 | Highlights, glowing elements, admin active tabs (neon cyan) |
| **Foreground** | 0.12 0.01 240 | 0.98 0.01 240 | Text, max contrast |
| **Muted** | 0.92 0.01 240 | 0.25 0.01 240 | Borders, secondary text, data grids |
| **Destructive** | 0.55 0.23 25 | 0.55 0.23 25 | Withdraw, send, vesting cliff phase (red) |

**Typography**: `Space Grotesk` (headers, nav, body) + `JetBrains Mono` (hashes, addresses, ledger data, admin task IDs).

**Structural Zones**:
| Zone | Surface | Treatment |
|---|---|---|
| **Header** | Card (0.16 0.02 240) | Sticky, nav tabs, brand, admin badge |
| **Main** | Background (0.11 0.01 240) | Transaction list, explorer, admin panel |
| **Wallet Cards** | Card (0.16 0.02 240) | Balance display, send/receive buttons |
| **Transaction Row** | Muted (0.25 0.01 240) | Monospace sender/receiver, date, amount |
| **Admin Tabs** | Card + Accent border-bottom | Tab nav for faucet, airdrop, vesting, locks |
| **Admin Data Grid** | Muted (0.25 0.01 240) | Monospace rows, action buttons on hover |
| **Allocation Cards** | Card + Accent glow | Percentage display, vesting phase timeline |
| **CTA Buttons** | Primary (0.55 0.24 259) | Send, confirm, deploy actions — hover lifts + glow |

**Admin Patterns**: Tabbed interface (faucet tasks, airdrop, vesting, locking). Data grids with monospace ledger style. Allocation breakdown cards with glowing accent borders. Vesting timeline visualizer (cliff in destructive red, release in accent cyan). Lock UI with calendar date picker. All access deployer-only via auth check.

**Motion**: `.slide-in` for transaction entries (0.4s). `.pulse-glow` on balance numbers (infinite, subtle). `.fade-in-up` for admin panel content. `.glow-pulse` on allocation cards. Smooth transitions all interactive states (0.3s).

**Signature Detail**: Glowing accent borders on block explorer cards and allocation breakdown — visual metaphor for immutable, tamper-evident chain links and value distribution transparency.
