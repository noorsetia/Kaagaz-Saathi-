import { createContext, useCallback, useContext, useMemo, useState } from "react";

const PanchayatCasesContext = createContext(null);

export function PanchayatCasesProvider({ children }) {
  const [cases, setCases] = useState([]);

  const addCase = useCallback((caseDetails) => {
    const newCase = {
      ...caseDetails,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      status: caseDetails.status ?? "pending",
      completedProcedureSteps: caseDetails.completedProcedureSteps ?? [],
    };
    setCases((currentCases) => [...currentCases, newCase]);
    return newCase;
  }, []);

  const removeCase = useCallback((caseId) => {
    setCases((currentCases) => currentCases.filter((currentCase) => currentCase.id !== caseId));
  }, []);

  const setCaseStatus = useCallback((caseId, status) => {
    if (status !== "pending" && status !== "done") {
      throw new Error(`Unsupported case status: ${status}`);
    }
    setCases((currentCases) => currentCases.map((currentCase) =>
      currentCase.id === caseId ? { ...currentCase, status } : currentCase,
    ));
  }, []);

  const setProcedureStep = useCallback((caseId, stepIndex, completed) => {
    setCases((currentCases) => currentCases.map((currentCase) => {
      if (currentCase.id !== caseId) return currentCase;
      const currentSteps = currentCase.completedProcedureSteps ?? [];
      const nextSteps = completed
        ? [...new Set([...currentSteps, stepIndex])]
        : currentSteps.filter((index) => index !== stepIndex);
      return { ...currentCase, completedProcedureSteps: nextSteps };
    }));
  }, []);

  const value = useMemo(
    () => ({ cases, addCase, removeCase, setCaseStatus, setProcedureStep }),
    [cases, addCase, removeCase, setCaseStatus, setProcedureStep],
  );
  return (
    <PanchayatCasesContext.Provider value={value}>
      {children}
    </PanchayatCasesContext.Provider>
  );
}

export function usePanchayatCases() {
  const context = useContext(PanchayatCasesContext);
  if (!context) {
    throw new Error("usePanchayatCases must be used inside PanchayatCasesProvider");
  }
  return context;
}
