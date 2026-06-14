import { useState } from "react";

export function useLoanCalculatorVM() {
  const [selectedOption, setSelectedOption] = useState<"monthly" | "loan" | null>(null);
  const [loanOption, setLoanOption] = useState<"spizer" | "keren" | null>(null);

  const [loanAmount, setLoanAmount] = useState<number | null>(null);
  const [monthlyPayment, setMonthlyPayment] = useState<number | null>(null);
  const [months, setMonths] = useState<number | null>(null);
  const [interest, setInterest] = useState<number | null>(null);

  const [result, setResult] = useState<any>(null);

  const isClicked = selectedOption !== null;

  const chooseCalculationType = (option: "monthly" | "loan") => {
    setSelectedOption(option);
    setResult(null); 
  };

  const chooseRepaymentMethod = (method: "spizer" | "keren") => {
    setLoanOption(method);
    setResult(null);
  };

  const calculate = () => {
  if (!months || !interest) return;

  const r = interest / 100 / 12;
  const n = months;

  if (loanOption === "spizer") {
    if (selectedOption === "monthly" && loanAmount) {
      const M = (loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const monthlyRounded = Math.round(M);
      const totalRepayment = Math.round(M * n);
      const totalInterest = Math.round(totalRepayment - loanAmount);
      setResult({ monthlyPayment: monthlyRounded, totalRepayment, totalInterest });
    }

    if (selectedOption === "loan" && monthlyPayment) {
      const P = (monthlyPayment * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));
      const totalRepayment = Math.round(monthlyPayment * n);
      const totalInterest = Math.round(totalRepayment - P);
      setResult({ monthlyPayment, totalRepayment, totalInterest });
    }
  }

  if (loanOption === "keren") {
    if (loanAmount) {
      const principalPortion = loanAmount / n;
      const firstPayment = Math.round(principalPortion + loanAmount * r);
      const lastPayment = Math.round(principalPortion + principalPortion * r);

      // Total repayment: sum of all payments = principal + total interest
      // Total interest = sum of (remaining balance * r) for each month
      let totalInterest = 0;
      for (let i = 0; i < n; i++) {
        const remainingBalance = loanAmount - principalPortion * i;
        totalInterest += remainingBalance * r;
      }
      const totalRepayment = Math.round(loanAmount + totalInterest);
      totalInterest = Math.round(totalInterest);

      setResult({ firstPayment, lastPayment, totalRepayment, totalInterest });
    }
  }
};

  return {
    isClicked,
    selectedOption,
    loanOption,
    chooseCalculationType,
    chooseRepaymentMethod,
    loanAmount,
    setLoanAmount,
    monthlyPayment,
    setMonthlyPayment,
    months,
    setMonths,
    interest,
    setInterest,
    calculate,
    result,
  };
}