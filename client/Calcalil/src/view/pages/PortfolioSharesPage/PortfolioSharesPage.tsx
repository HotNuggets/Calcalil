import React from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { usePortfolioSharesPageVM } from "./PortfolioSharesPageVM";
import { fmt, fmtNum, fmtPct, fmtSigned, fmtDate, type TxType } from "./PortfolioSharesPageModel";
import styles from "./PortfolioSharesPage.module.scss";
import PageHeader from "../../components/HeaderComponent/PageHeader/PageHeader";
import Footer from "../../components/Footer/Footer";

const COLORS = ["#4F46E5", "#0EA5E9", "#7C3AED", "#059669", "#EA580C", "#EC4899", "#F59E0B", "#10B981"];

const numberInput = (setter: (v: number | "") => void) => (e: React.ChangeEvent<HTMLInputElement>) =>
  setter(e.target.value === "" ? "" : Number(e.target.value));

const PortfolioSharesPage: React.FC = () => {
  const vm = usePortfolioSharesPageVM();
  const r = vm.result;

  if (vm.loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>טוען נתונים...</p>
      </div>
    );
  }

  const chartData = r.members
    .filter((m) => m.value > 0)
    .map((m) => ({ name: m.name, value: Math.round(m.value) }));

  const colorOf = (memberId: string) =>
    COLORS[Math.max(0, vm.members.findIndex((m) => m.id === memberId)) % COLORS.length];

  const rowsNewestFirst = [...r.rows].reverse();

  return (
    <div className={styles.container}>
      <PageHeader showBackButton={true} />

      <div className={styles.content}>
        <h1 className={styles.title}>חלוקת תיק השקעות משפחתי</h1>
        <p className={styles.subtitle}>
          מפקידים לתיק אחד עבור כמה בני משפחה? הכלי מחשב לכל אחד את חלקו ההוגן בתיק,
          כולל הרווחים, לפי מועד כל הפקדה.
        </p>

        {/* ── Portfolio selector ── */}
        <div className={styles.portfolioBar}>
          {vm.portfolios.length > 0 && (
            <div className={styles.portfolioSelect}>
              <label htmlFor="portfolio">תיק:</label>
              <select
                id="portfolio"
                value={vm.selected?.id ?? ""}
                onChange={(e) => vm.selectPortfolio(e.target.value)}
                className={styles.select}
              >
                {vm.portfolios.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button className={`${styles.button} ${styles.secondary}`} onClick={vm.renamePortfolio}>
                ✏️ שנה שם
              </button>
              <button className={`${styles.button} ${styles.danger}`} onClick={vm.deletePortfolio}>
                🗑️ מחק תיק
              </button>
            </div>
          )}
          <div className={styles.inlineForm}>
            <input
              type="text"
              placeholder="שם תיק חדש (לדוגמה: תיק בבית ההשקעות)"
              value={vm.newPortfolioName}
              onChange={(e) => vm.setNewPortfolioName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && vm.addPortfolio()}
              className={styles.input}
            />
            <button className={styles.button} onClick={vm.addPortfolio} disabled={vm.busy}>
              + תיק חדש
            </button>
          </div>
        </div>

        {!vm.selected ? (
          <div className={styles.card}>
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>💼</div>
              <div className={styles.emptyText}>עדיין אין תיק</div>
              <div className={styles.emptySubtext}>צור תיק חדש כדי להתחיל לעקוב אחרי ההפקדות</div>
            </div>
          </div>
        ) : (
          <>
            {/* ── Summary ── */}
            <div className={styles.summaryGrid}>
              <div className={`${styles.summaryCard} ${styles.savings}`}>
                <div className={styles.summaryLabel}>שווי התיק</div>
                <div className={styles.summaryValue}>{fmt(r.totalValue)}</div>
                {vm.selected.current_value_date && (
                  <div className={styles.summaryNote}>נכון ל-{fmtDate(vm.selected.current_value_date)}</div>
                )}
              </div>
              <div className={`${styles.summaryCard} ${styles.income}`}>
                <div className={styles.summaryLabel}>הופקד נטו</div>
                <div className={styles.summaryValue}>{fmt(r.totalDeposited - r.totalWithdrawn)}</div>
                {r.totalWithdrawn > 0 && (
                  <div className={styles.summaryNote}>
                    הפקדות {fmt(r.totalDeposited)} · משיכות {fmt(r.totalWithdrawn)}
                  </div>
                )}
              </div>
              <div className={`${styles.summaryCard} ${r.totalProfit >= 0 ? styles.income : styles.expense}`}>
                <div className={styles.summaryLabel}>רווח / הפסד</div>
                <div className={`${styles.summaryValue} ${r.totalProfit >= 0 ? styles.positive : styles.negative}`}>
                  {fmtSigned(r.totalProfit)}
                </div>
                {r.totalDeposited - r.totalWithdrawn > 0 && (
                  <div className={styles.summaryNote}>
                    {fmtPct(r.totalProfit / (r.totalDeposited - r.totalWithdrawn))} על הכסף שהופקד
                  </div>
                )}
              </div>
            </div>

            <div className={styles.grid}>
              {/* ── Results column ── */}
              <div>
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}>👨‍👩‍👧 חלק כל בן משפחה</h2>
                  {chartData.length > 0 ? (
                    <>
                      <div className={styles.chartContainer}>
                        <ResponsiveContainer>
                          <PieChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              outerRadius={100}
                              dataKey="value"
                              nameKey="name"
                              labelLine={false}
                              label={(entry: any) =>
                                `${String(entry?.name ?? "")} ${(Number(entry?.percent ?? 0) * 100).toFixed(0)}%`
                              }
                            >
                              {r.members
                                .filter((m) => m.value > 0)
                                .map((m) => (
                                  <Cell key={m.memberId} fill={colorOf(m.memberId)} />
                                ))}
                            </Pie>
                            <Tooltip
                              formatter={(value: any, name: any, props: any) => [
                                `${fmt(Number(value ?? 0))} (${(Number(props?.payload?.percent ?? 0) * 100).toFixed(1)}%)`,
                                name,
                              ]}
                            />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      <div className={styles.tableWrap}>
                        <table className={styles.table}>
                          <thead>
                            <tr>
                              <th>בן משפחה</th>
                              <th>חלק בתיק</th>
                              <th>שווי</th>
                              <th>הופקד</th>
                              <th>נמשך</th>
                              <th>רווח</th>
                            </tr>
                          </thead>
                          <tbody>
                            {r.members.map((m) => (
                              <tr key={m.memberId}>
                                <td>
                                  <span className={styles.dot} style={{ background: colorOf(m.memberId) }} />
                                  {m.name}
                                </td>
                                <td><strong>{fmtPct(m.share)}</strong></td>
                                <td>{fmt(m.value)}</td>
                                <td>{fmt(m.deposited)}</td>
                                <td>{m.withdrawn > 0 ? fmt(m.withdrawn) : "—"}</td>
                                <td className={m.profit >= 0 ? styles.positive : styles.negative}>
                                  {fmtSigned(m.profit)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className={styles.emptyState}>
                      <div className={styles.emptyIcon}>📊</div>
                      <div className={styles.emptyText}>אין עדיין הפקדות</div>
                      <div className={styles.emptySubtext}>הוסף בני משפחה והפקדה ראשונה כדי לראות את החלוקה</div>
                    </div>
                  )}
                </div>

                <div className={`${styles.card} ${styles.explain}`}>
                  <h2 className={styles.cardTitle}>💡 איך זה מחושב?</h2>
                  <p>
                    החישוב עובד כמו בקרן נאמנות: התיק מחולק ל"יחידות". כל הפקדה קונה יחידות לפי
                    שווי היחידה באותו יום (שווי התיק חלקי מספר היחידות), וכל משיכה מוכרת יחידות.
                  </p>
                  <p>
                    לכן מי שהפקיד מוקדם נהנה מכל הצמיחה שהייתה מאז, ומי שהפקיד מאוחר לא "לוקח"
                    רווחים שנצברו לפניו. חלקו של כל בן משפחה = היחידות שלו חלקי כל היחידות.
                  </p>
                  <p className={styles.hint}>
                    כדי שהחלוקה תהיה מדויקת, הזינו בכל פעולה את <strong>שווי התיק רגע לפני ההפקדה או המשיכה</strong>,
                    כפי שמופיע באפליקציה או בדוח של בית ההשקעות.
                  </p>
                </div>
              </div>

              {/* ── Input column ── */}
              <div>
                {/* Current value */}
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}>📈 שווי התיק היום</h2>
                  <div className={styles.cardContent}>
                    <div className={styles.inputGrid}>
                      <label className={styles.field}>
                        <span>שווי נוכחי (₪)</span>
                        <input
                          type="number"
                          min={0}
                          value={vm.currentValueInput}
                          onChange={numberInput(vm.setCurrentValueInput)}
                          className={styles.input}
                        />
                      </label>
                      <label className={styles.field}>
                        <span>נכון לתאריך</span>
                        <input
                          type="date"
                          value={vm.currentValueDateInput}
                          onChange={(e) => vm.setCurrentValueDateInput(e.target.value)}
                          className={styles.input}
                        />
                      </label>
                    </div>
                    <button className={styles.button} onClick={vm.saveCurrentValue} disabled={vm.busy}>
                      💾 עדכן שווי
                    </button>
                    <div className={styles.fieldHint}>
                      השווי מתעדכן אוטומטית אחרי כל הפקדה או משיכה. עדכנו אותו מדי פעם לפי בית ההשקעות.
                    </div>
                  </div>
                </div>

                {/* Members */}
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}>👥 בני המשפחה</h2>
                  <div className={styles.cardContent}>
                    <div className={styles.inlineForm}>
                      <input
                        type="text"
                        placeholder="שם (לדוגמה: אני, נועה, איתי)"
                        value={vm.newMemberName}
                        onChange={(e) => vm.setNewMemberName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && vm.addMember()}
                        className={styles.input}
                      />
                      <button className={`${styles.button} ${styles.secondary}`} onClick={vm.addMember}>
                        הוסף
                      </button>
                    </div>
                    {vm.members.length > 0 && (
                      <div className={styles.memberList}>
                        {vm.members.map((m) => (
                          <div key={m.id} className={styles.memberItem}>
                            <span className={styles.dot} style={{ background: colorOf(m.id) }} />
                            <span className={styles.memberName}>{m.name}</span>
                            <button className={styles.iconBtn} onClick={() => vm.renameMember(m.id)} title="שנה שם">
                              ✏️
                            </button>
                            <button className={styles.deleteButton} onClick={() => vm.deleteMember(m.id)} title="מחק">
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* New transaction */}
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}>➕ הפקדה / משיכה</h2>
                  {vm.members.length === 0 ? (
                    <div className={styles.fieldHint}>הוסיפו קודם בן משפחה אחד לפחות.</div>
                  ) : (
                    <div className={styles.cardContent}>
                      <div className={styles.typeToggle}>
                        {(["deposit", "withdrawal"] as TxType[]).map((t) => (
                          <button
                            key={t}
                            className={vm.txType === t ? styles.toggleActive : styles.toggle}
                            onClick={() => vm.setTxType(t)}
                          >
                            {t === "deposit" ? "⬆️ הפקדה" : "⬇️ משיכה"}
                          </button>
                        ))}
                      </div>
                      <div className={styles.inputGrid}>
                        <label className={styles.field}>
                          <span>עבור</span>
                          <select
                            value={vm.txMemberId}
                            onChange={(e) => vm.setTxMemberId(e.target.value)}
                            className={styles.select}
                          >
                            {vm.members.map((m) => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className={styles.field}>
                          <span>תאריך</span>
                          <input
                            type="date"
                            value={vm.txDate}
                            onChange={(e) => vm.setTxDate(e.target.value)}
                            className={styles.input}
                          />
                        </label>
                        <label className={styles.field}>
                          <span>סכום (₪)</span>
                          <input
                            type="number"
                            min={0}
                            value={vm.txAmount}
                            onChange={numberInput(vm.setTxAmount)}
                            className={styles.input}
                          />
                        </label>
                        <label className={styles.field}>
                          <span>שווי התיק לפני הפעולה (₪)</span>
                          <input
                            type="number"
                            min={0}
                            value={vm.isFirstTransaction ? 0 : vm.txValueBefore}
                            disabled={vm.isFirstTransaction}
                            onChange={numberInput(vm.setTxValueBefore)}
                            className={styles.input}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        placeholder="הערה (לא חובה)"
                        value={vm.txNote}
                        onChange={(e) => vm.setTxNote(e.target.value)}
                        className={styles.input}
                      />
                      <div className={styles.fieldHint}>
                        {vm.isFirstTransaction
                          ? "זו הפעולה הראשונה בתיק, ולכן שווי התיק לפניה הוא 0."
                          : "הוזן אוטומטית לפי הפעולה האחרונה או השווי האחרון שעודכן. אם התיק השתנה מאז, עדכנו לפי בית ההשקעות."}
                      </div>
                      <button className={styles.saveButton} onClick={vm.addTransaction} disabled={vm.busy}>
                        {vm.busy ? "שומר..." : vm.txType === "deposit" ? "💾 שמור הפקדה" : "💾 שמור משיכה"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── History ── */}
            {r.rows.length > 0 && (
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>🧾 היסטוריית פעולות</h2>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>תאריך</th>
                        <th>בן משפחה</th>
                        <th>פעולה</th>
                        <th>סכום</th>
                        <th>שווי לפני</th>
                        <th>שווי יחידה</th>
                        <th>יחידות</th>
                        <th>הערה</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {rowsNewestFirst.map((row) => (
                        <tr key={row.id} className={row.warning ? styles.warnRow : undefined}>
                          <td>{fmtDate(row.tx_date)}</td>
                          <td>{vm.memberName(row.member_id)}</td>
                          <td>
                            <span className={row.type === "deposit" ? styles.badgeDeposit : styles.badgeWithdraw}>
                              {row.type === "deposit" ? "הפקדה" : "משיכה"}
                            </span>
                          </td>
                          <td>{fmt(row.amount)}</td>
                          <td>{fmt(row.value_before)}</td>
                          <td>{fmtNum(row.unitPrice, 4)}</td>
                          <td className={row.units >= 0 ? styles.positive : styles.negative}>
                            {row.units >= 0 ? "+" : ""}{fmtNum(row.units, 2)}
                          </td>
                          <td>
                            {row.note}
                            {row.warning && <div className={styles.warning}>⚠️ {row.warning}</div>}
                          </td>
                          <td>
                            <button
                              className={styles.deleteButton}
                              onClick={() => vm.deleteTransaction(row.id)}
                              title="מחק פעולה"
                            >
                              ×
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default PortfolioSharesPage;
