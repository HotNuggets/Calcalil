// ─── Family Portfolio Shares — data types & pure calculation (units method) ───
//
// Like a mutual fund: every deposit "buys" units at the current unit price,
// every withdrawal "sells" units. Unit price = portfolio value / total units.
// A member's share = their units / total units.

export type TxType = "deposit" | "withdrawal";

export interface Portfolio {
  id: string;
  name: string;
  current_value: number;
  current_value_date: string | null; // YYYY-MM-DD
  created_at: string;
}

export interface Member {
  id: string;
  name: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  member_id: string;
  tx_date: string; // YYYY-MM-DD
  type: TxType;
  amount: number;
  value_before: number;
  note: string | null;
  created_at: string;
}

export interface TxRow extends Transaction {
  unitPrice: number;
  units: number;        // units bought (+) or sold (−)
  valueAfter: number;
  warning: string | null;
}

export interface MemberShare {
  memberId: string;
  name: string;
  units: number;
  share: number;        // 0..1
  value: number;
  deposited: number;
  withdrawn: number;
  profit: number;       // value − deposited + withdrawn
}

export interface SharesResult {
  rows: TxRow[];        // chronological
  members: MemberShare[];
  totalUnits: number;
  unitPrice: number;
  totalValue: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalProfit: number;
}

const EPS = 1e-9;

export function sortTransactions(txs: Transaction[]): Transaction[] {
  return [...txs].sort((a, b) =>
    a.tx_date !== b.tx_date
      ? a.tx_date.localeCompare(b.tx_date)
      : a.created_at.localeCompare(b.created_at)
  );
}

export function computeShares(
  transactions: Transaction[],
  members: Member[],
  currentValue: number
): SharesResult {
  const units = new Map<string, number>();
  const deposited = new Map<string, number>();
  const withdrawn = new Map<string, number>();
  members.forEach((m) => {
    units.set(m.id, 0);
    deposited.set(m.id, 0);
    withdrawn.set(m.id, 0);
  });

  const totalUnitsNow = () => [...units.values()].reduce((s, u) => s + u, 0);
  const rows: TxRow[] = [];

  for (const tx of sortTransactions(transactions)) {
    if (!units.has(tx.member_id)) continue; // member was deleted
    let warning: string | null = null;
    let total = totalUnitsNow();

    // The existing units became worthless: start a fresh unit series.
    if (total > EPS && tx.value_before <= 0) {
      units.forEach((_, k) => units.set(k, 0));
      total = 0;
    }

    const unitPrice = total > EPS ? tx.value_before / total : 1;
    if (total <= EPS && tx.value_before > 0) {
      warning = "שווי התיק לפני הפעולה גדול מ-0, אך עדיין אין יחידות בתיק";
    }

    let delta = tx.amount / unitPrice;
    if (tx.type === "deposit") {
      deposited.set(tx.member_id, deposited.get(tx.member_id)! + tx.amount);
    } else {
      const memberUnits = units.get(tx.member_id)!;
      if (delta > memberUnits + EPS) {
        warning = `המשיכה גדולה מחלקו של בן המשפחה באותו מועד (₪${fmtNum(memberUnits * unitPrice)})`;
        delta = memberUnits; // clamp
      }
      delta = -delta;
      withdrawn.set(tx.member_id, withdrawn.get(tx.member_id)! + tx.amount);
    }
    units.set(tx.member_id, Math.max(0, units.get(tx.member_id)! + delta));

    const valueAfter =
      tx.type === "deposit" ? tx.value_before + tx.amount : Math.max(0, tx.value_before - tx.amount);

    rows.push({ ...tx, unitPrice, units: delta, valueAfter, warning });
  }

  const totalUnits = totalUnitsNow();
  const unitPrice = totalUnits > EPS ? currentValue / totalUnits : 0;

  const memberShares: MemberShare[] = members.map((m) => {
    const u = units.get(m.id)!;
    const value = u * unitPrice;
    const dep = deposited.get(m.id)!;
    const wd = withdrawn.get(m.id)!;
    return {
      memberId: m.id,
      name: m.name,
      units: u,
      share: totalUnits > EPS ? u / totalUnits : 0,
      value,
      deposited: dep,
      withdrawn: wd,
      profit: value - dep + wd,
    };
  });

  const totalDeposited = memberShares.reduce((s, m) => s + m.deposited, 0);
  const totalWithdrawn = memberShares.reduce((s, m) => s + m.withdrawn, 0);
  const totalValue = totalUnits > EPS ? currentValue : 0;

  return {
    rows,
    members: memberShares,
    totalUnits,
    unitPrice,
    totalValue,
    totalDeposited,
    totalWithdrawn,
    totalProfit: totalValue - totalDeposited + totalWithdrawn,
  };
}

// ─── Formatting ───────────────────────────────────────────────────────────────
export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString("he-IL", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmt(n: number): string {
  return `₪${fmtNum(n)}`;
}

export function fmtSigned(n: number): string {
  const s = fmt(Math.abs(n));
  return n > 0.5 ? `+${s}` : n < -0.5 ? `-${s}` : s;
}

export function fmtPct(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}

export function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
