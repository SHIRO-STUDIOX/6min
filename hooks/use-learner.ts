"use client";
import { useEffect, useState, useCallback } from "react";
import { loadLearner } from "@/lib/client/learner";
import { setCachedLearner, setIdentityHint } from "@/lib/client/learner-cache";
import type { Learner } from "@/lib/contracts/experience";

export function useLearner(initialModel: Learner | null = null) {
  const [model, setModel] = useState<Learner | null>(initialModel);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!initialModel) return;
    setModel(initialModel);
    setCachedLearner(initialModel);
    setIdentityHint(true);
  }, [initialModel]);
  const fetchLearner = useCallback(async (force = false) => {
    try {
      setModel(await loadLearner(force ? { force: true } : undefined));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "REQUEST_FAILED");
    }
  }, []);
  const reload = useCallback(() => fetchLearner(true), [fetchLearner]);
  useEffect(() => {
    if (initialModel) return;
    void fetchLearner(false);
  }, [fetchLearner, initialModel]);
  return { model, error, reload };
}
