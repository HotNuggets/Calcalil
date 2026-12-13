import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../contexts/AuthContext";
import {
  computeShares,
  todayISO,
  fmt,
  type Portfolio,
  type Member,
  type Transaction,
  type TxType,
  type SharesResult,
} from "./PortfolioSharesPageModel";

export interface PortfolioSharesPageVM {
  loading: boolean;
  busy: boolean;

  // Portfolios
  portfolios: Portfolio[];
  selected: Portfolio | null;
  selectPortfolio: (id: string) => void;
  newPortfolioName: string;
  setNewPortfolioName: (v: string) => void;
  addPortfolio: () => Promise<void>;
  renamePortfolio: () => Promise<void>;
  deletePortfolio: () => Promise<void>;

  // Members
  members: Member[];
  newMemberName: string;
  setNewMemberName: (v: string) => void;
  addMember: () => Promise<void>;
  renameMember: (id: string) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;

  // Transaction form
  txDate: string;
  setTxDate: (v: string) => void;
  txMemberId: string;
  setTxMemberId: (v: string) => void;
  txType: TxType;
  setTxType: (v: TxType) => void;
  txAmount: number | "";
  setTxAmount: (v: number | "") => void;
  txValueBefore: number | "";
  setTxValueBefore: (v: number | "") => void;
  txNote: string;
  setTxNote: (v: string) => void;
  isFirstTransaction: boolean;
  addTransaction: () => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  // Current value
  currentValueInput: number | "";
  setCurrentValueInput: (v: number | "") => void;
  currentValueDateInput: string;
  setCurrentValueDateInput: (v: string) => void;
  saveCurrentValue: () => Promise<void>;

  // Results
  result: SharesResult;
  memberName: (id: string) => string;
}

const num = (v: unknown) => Number(v ?? 0);

const toPortfolio = (r: any): Portfolio => ({
  id: r.id,
  name: r.name,
  current_value: num(r.current_value),
  current_value_date: r.current_value_date,
  created_at: r.created_at,
});

const toTransaction = (r: any): Transaction => ({
  id: r.id,
  member_id: r.member_id,
  tx_date: r.tx_date,
  type: r.type,
  amount: num(r.amount),
  value_before: num(r.value_before),
  note: r.note,
  created_at: r.created_at,
});

const fail = (msg: string, error: unknown) => {
  console.error(msg, error);
  alert(msg);
};

export const usePortfolioSharesPageVM = (): PortfolioSharesPageVM => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [members, setMembers] = useState<Member[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [newPortfolioName, setNewPortfolioName] = useState("");
  const [newMemberName, setNewMemberName] = useState("");

  const [txDate, setTxDate] = useState(todayISO());
  const [txMemberId, setTxMemberId] = useState("");
  const [txType, setTxType] = useState<TxType>("deposit");
  const [txAmount, setTxAmount] = useState<number | "">("");
  const [txValueBefore, setTxValueBeforeRaw] = useState<number | "">("");
  const [valueTouched, setValueTouched] = useState(false);
  const [txNote, setTxNote] = useState("");

  const [currentValueInput, setCurrentValueInput] = useState<number | "">("");
  const [currentValueDateInput, setCurrentValueDateInput] = useState(todayISO());

  const selected = portfolios.find((p) => p.id === selectedId) ?? null;

  // ── Load portfolios ──
  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("portfolios")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at");
      if (error) fail("שגיאה בטעינת התיקים", error);
      const list = (data ?? []).map(toPortfolio);
      setPortfolios(list);
      setSelectedId((prev) => (list.some((p) => p.id === prev) ? prev : list[0]?.id ?? ""));
      setLoading(false);
    })();
  }, [user]);

  // ── Load members + transactions of the selected portfolio ──
  useEffect(() => {
    if (!user || !selectedId) {
      setMembers([]);
      setTransactions([]);
      return;
    }
    (async () => {
      const [m, t] = await Promise.all([
        supabase.from("portfolio_members").select("*").eq("portfolio_id", selectedId).order("created_at"),
        supabase.from("portfolio_transactions").select("*").eq("portfolio_id", selectedId),
      ]);
      if (m.error) fail("שגיאה בטעינת בני המשפחה", m.error);
      if (t.error) fail("שגיאה בטעינת ההפקדות", t.error);
      setMembers((m.data ?? []).map((r: any) => ({ id: r.id, name: r.name, created_at: r.created_at })));
      setTransactions((t.data ?? []).map(toTransaction));
    })();
  }, [user, selectedId]);

  // Keep form inputs in sync with the selected portfolio
  useEffect(() => {
    setCurrentValueInput(selected && selected.current_value > 0 ? selected.current_value : "");
    setCurrentValueDateInput(selected?.current_value_date ?? todayISO());
  }, [selected?.id, selected?.current_value, selected?.current_value_date]);

  useEffect(() => {
    if (!members.some((m) => m.id === txMemberId)) setTxMemberId(members[0]?.id ?? "");
  }, [members, txMemberId]);

  const currentValue = selected?.current_value ?? 0;
  const result = useMemo(
    () => computeShares(transactions, members, currentValue),
    [transactions, members, currentValue]
  );

  // ── Suggested "value before" for the chosen date ──
  const suggestedValueBefore = useMemo(() => {
    const prior = result.rows.filter((r) => r.tx_date <= txDate);
    const last = prior[prior.length - 1];
    const cvDate = selected?.current_value_date;
    if (selected && cvDate && cvDate <= txDate && (!last || cvDate >= last.tx_date)) {
      return selected.current_value;
    }
    return last ? Math.round(last.valueAfter * 100) / 100 : 0;
  }, [result.rows, txDate, selected]);

  useEffect(() => {
    if (!valueTouched) setTxValueBeforeRaw(suggestedValueBefore);
  }, [suggestedValueBefore, valueTouched]);

  const setTxValueBefore = (v: number | "") => {
    setValueTouched(true);
    setTxValueBeforeRaw(v);
  };

  // No earlier transaction → this one opens the portfolio (value before = 0)
  const isFirstTransaction = !result.rows.some((r) => r.tx_date <= txDate);

  const memberName = useCallback(
    (id: string) => members.find((m) => m.id === id)?.name ?? "—",
    [members]
  );

  const updatePortfolioLocal = (p: Portfolio) =>
    setPortfolios((list) => list.map((x) => (x.id === p.id ? p : x)));

  // ── Portfolios ──
  const addPortfolio = async () => {
    const name = newPortfolioName.trim();
    if (!user || !name) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("portfolios")
      .insert({ user_id: user.id, name })
      .select()
      .single();
    setBusy(false);
    if (error) return fail("שגיאה ביצירת התיק", error);
    const p = toPortfolio(data);
    setPortfolios((list) => [...list, p]);
    setSelectedId(p.id);
    setNewPortfolioName("");
  };

  const renamePortfolio = async () => {
    if (!selected) return;
    const name = prompt("שם חדש לתיק:", selected.name)?.trim();
    if (!name || name === selected.name) return;
    const { error } = await supabase.from("portfolios").update({ name }).eq("id", selected.id);
    if (error) return fail("שגיאה בשינוי שם התיק", error);
    updatePortfolioLocal({ ...selected, name });
  };

  const deletePortfolio = async () => {
    if (!selected) return;
    if (!confirm(`למחוק את התיק "${selected.name}" כולל כל בני המשפחה וההפקדות? לא ניתן לבטל.`)) return;
    const { error } = await supabase.from("portfolios").delete().eq("id", selected.id);
    if (error) return fail("שגיאה במחיקת התיק", error);
    const rest = portfolios.filter((p) => p.id !== selected.id);
    setPortfolios(rest);
    setSelectedId(rest[0]?.id ?? "");
  };

  // ── Members ──
  const addMember = async () => {
    const name = newMemberName.trim();
    if (!user || !selected || !name) return;
    if (members.some((m) => m.name === name)) return alert("כבר קיים בן משפחה בשם הזה");
    const { data, error } = await supabase
      .from("portfolio_members")
      .insert({ user_id: user.id, portfolio_id: selected.id, name })
      .select()
      .single();
    if (error) return fail("שגיאה בהוספת בן משפחה", error);
    setMembers((list) => [...list, { id: data.id, name: data.name, created_at: data.created_at }]);
    setNewMemberName("");
  };

  const renameMember = async (id: string) => {
    const m = members.find((x) => x.id === id);
    if (!m) return;
    const name = prompt("שם חדש:", m.name)?.trim();
    if (!name || name === m.name) return;
    const { error } = await supabase.from("portfolio_members").update({ name }).eq("id", id);
    if (error) return fail("שגיאה בשינוי השם", error);
    setMembers((list) => list.map((x) => (x.id === id ? { ...x, name } : x)));
  };

  const deleteMember = async (id: string) => {
    const m = members.find((x) => x.id === id);
    if (!m) return;
    const count = transactions.filter((t) => t.member_id === id).length;
    const msg = count
      ? `למחוק את "${m.name}" ואת ${count} הפעולות שלו/ה? חלוקת התיק תחושב מחדש.`
      : `למחוק את "${m.name}"?`;
    if (!confirm(msg)) return;
    const { error } = await supabase.from("portfolio_members").delete().eq("id", id);
    if (error) return fail("שגיאה במחיקת בן המשפחה", error);
    setMembers((list) => list.filter((x) => x.id !== id));
    setTransactions((list) => list.filter((t) => t.member_id !== id));
  };

  // ── Transactions ──
  const addTransaction = async () => {
    if (!user || !selected) return;
    if (!txMemberId) return alert("יש לבחור בן משפחה");
    if (!txDate) return alert("יש לבחור תאריך");
    const amount = Number(txAmount);
    if (!(amount > 0)) return alert("יש להזין סכום גדול מ-0");
    const valueBefore = isFirstTransaction ? 0 : Number(txValueBefore);
    if (txValueBefore === "" && !isFirstTransaction) return alert("יש להזין את שווי התיק לפני הפעולה");
    if (valueBefore < 0) return alert("שווי התיק לא יכול להיות שלילי");

    // Simulate before saving to catch impossible withdrawals
    const candidate: Transaction = {
      id: "__new__",
      member_id: txMemberId,
      tx_date: txDate,
      type: txType,
      amount,
      value_before: valueBefore,
      note: txNote.trim() || null,
      created_at: new Date().toISOString(),
    };
    const sim = computeShares([...transactions, candidate], members, currentValue);
    const simRow = sim.rows.find((r) => r.id === "__new__");
    if (simRow?.warning && txType === "withdrawal") return alert(simRow.warning);

    setBusy(true);
    const { data, error } = await supabase
      .from("portfolio_transactions")
      .insert({
        user_id: user.id,
        portfolio_id: selected.id,
        member_id: txMemberId,
        tx_date: txDate,
        type: txType,
        amount,
        value_before: valueBefore,
        note: candidate.note,
      })
      .select()
      .single();
    if (error) {
      setBusy(false);
      return fail("שגיאה בשמירת הפעולה", error);
    }
    setTransactions((list) => [...list, toTransaction(data)]);

    // The transaction is the newest known valuation → update the current value
    if (simRow && (!selected.current_value_date || txDate >= selected.current_value_date)) {
      const newValue = Math.round(simRow.valueAfter * 100) / 100;
      const { error: e2 } = await supabase
        .from("portfolios")
        .update({ current_value: newValue, current_value_date: txDate })
        .eq("id", selected.id);
      if (e2) fail("הפעולה נשמרה, אך עדכון שווי התיק נכשל", e2);
      else updatePortfolioLocal({ ...selected, current_value: newValue, current_value_date: txDate });
    }
    setBusy(false);

    setTxAmount("");
    setTxNote("");
    setValueTouched(false);
  };

  const deleteTransaction = async (id: string) => {
    const t = transactions.find((x) => x.id === id);
    if (!t) return;
    const label = t.type === "deposit" ? "ההפקדה" : "המשיכה";
    if (!confirm(`למחוק את ${label} של ${memberName(t.member_id)} בסך ${fmt(t.amount)}?`)) return;
    const { error } = await supabase.from("portfolio_transactions").delete().eq("id", id);
    if (error) return fail("שגיאה במחיקת הפעולה", error);
    setTransactions((list) => list.filter((x) => x.id !== id));
  };

  // ── Current value ──
  const saveCurrentValue = async () => {
    if (!selected) return;
    const v = Number(currentValueInput);
    if (currentValueInput === "" || v < 0) return alert("יש להזין שווי תיק תקין");
    if (!currentValueDateInput) return alert("יש לבחור תאריך");
    setBusy(true);
    const { error } = await supabase
      .from("portfolios")
      .update({ current_value: v, current_value_date: currentValueDateInput })
      .eq("id", selected.id);
    setBusy(false);
    if (error) return fail("שגיאה בשמירת שווי התיק", error);
    updatePortfolioLocal({ ...selected, current_value: v, current_value_date: currentValueDateInput });
  };

  const selectPortfolio = (id: string) => {
    setSelectedId(id);
    setValueTouched(false);
  };

  return {
    loading,
    busy,
    portfolios,
    selected,
    selectPortfolio,
    newPortfolioName,
    setNewPortfolioName,
    addPortfolio,
    renamePortfolio,
    deletePortfolio,
    members,
    newMemberName,
    setNewMemberName,
    addMember,
    renameMember,
    deleteMember,
    txDate,
    setTxDate: (v) => {
      setTxDate(v);
      setValueTouched(false);
    },
    txMemberId,
    setTxMemberId,
    txType,
    setTxType,
    txAmount,
    setTxAmount,
    txValueBefore,
    setTxValueBefore,
    txNote,
    setTxNote,
    isFirstTransaction,
    addTransaction,
    deleteTransaction,
    currentValueInput,
    setCurrentValueInput,
    currentValueDateInput,
    setCurrentValueDateInput,
    saveCurrentValue,
    result,
    memberName,
  };
};
