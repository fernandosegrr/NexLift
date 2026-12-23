import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { canonicalExerciseKey } from '../../utils/exerciseName';
import { getCurrentGoalTarget } from '../../utils/goalPlanner';

export function useGoals() {
    // Objetivos activos del usuario — lista pequeña, independiente del ejercicio
    // actual, se carga una sola vez (no en cada cambio de ejercicio).
    const [goals, setGoals] = useState([]);
    useEffect(() => {
        api.getGoals().then(setGoals).catch(() => {});
    }, []);
    return goals;
}

// Objetivo activo (no alcanzado) para el ejercicio actual, si existe — reusa la
// misma lógica de predicción que GoalCard.jsx (client/src/utils/goalPlanner.js),
// sin fusionarse con computeSuggestion/Smart Loading (algoritmos deliberadamente
// separados, ver CLAUDE.md).
export function useGoalChip(exerciseName, goals, goalSessions) {
    return useMemo(() => {
        if (!exerciseName || !goals || goals.length === 0) return null;
        const key = canonicalExerciseKey(exerciseName);
        const goal = goals.find(g => !g.achievedAt && canonicalExerciseKey(g.exerciseName) === key);
        if (!goal) return null;
        return getCurrentGoalTarget(goal, { sessions: goalSessions || [] });
    }, [exerciseName, goals, goalSessions]);
}
