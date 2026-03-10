"use client";

import React, { createContext, useContext, useReducer, useEffect, type ReactNode } from "react";
import { Student, AttendanceLog } from "./types";
import { api } from "./api";

interface AppState {
  isAuthenticated: boolean;
  students: Student[];
  attendanceLogs: AttendanceLog[];
  loading: boolean;
  error: string | null;
}

type Action =
  | { type: "LOGIN" }
  | { type: "LOGOUT" }
  | { type: "SET_STUDENTS"; payload: Student[] }
  | { type: "ADD_STUDENT"; payload: Student }
  | { type: "UPDATE_STUDENT"; payload: Student }
  | { type: "DELETE_STUDENT"; payload: string }
  | { type: "SET_ATTENDANCE"; payload: AttendanceLog[] }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "LOAD_STATE"; payload: AppState };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "LOGIN":
      return { ...state, isAuthenticated: true };
    case "LOGOUT":
      localStorage.removeItem("token");
      return { ...state, isAuthenticated: false, students: [], attendanceLogs: [] };
    case "SET_STUDENTS":
      return { ...state, students: action.payload };
    case "ADD_STUDENT":
      return { ...state, students: [...state.students, action.payload] };
    case "UPDATE_STUDENT":
      return {
        ...state,
        students: state.students.map((s) => (s.id === action.payload.id ? action.payload : s)),
      };
    case "DELETE_STUDENT":
      return {
        ...state,
        students: state.students.filter((s) => s.id !== action.payload),
        attendanceLogs: state.attendanceLogs.filter((a) => a.studentId !== action.payload),
      };
    case "SET_ATTENDANCE": {
      const newLogMap = new Map(action.payload.map((l) => [`${l.studentId}-${l.date}`, l]));
      const existing = state.attendanceLogs.filter(
        (l) => !newLogMap.has(`${l.studentId}-${l.date}`)
      );
      return { ...state, attendanceLogs: [...existing, ...action.payload] };
    }
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "LOAD_STATE":
      return { ...action.payload, loading: false, error: null };
    default:
      return state;
  }
}

const initialState: AppState = {
  isAuthenticated: false,
  students: [],
  attendanceLogs: [],
  loading: false,
  error: null,
};

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  getStudentAttendance: (studentId: string) => AttendanceLog[];
  getAttendanceForDate: (date: string) => AttendanceLog[];
  loadStudents: () => Promise<void>;
  loadAttendanceForDate: (date: string) => Promise<void>;
  saveAttendance: (attendance: { studentId: string; date: string; isPresent: boolean }[]) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      dispatch({ type: "LOGIN" });
    }
  }, []);

  useEffect(() => {
    if (state.isAuthenticated) {
      loadStudents();
    }
  }, [state.isAuthenticated]);

  const loadStudents = async () => {
    dispatch({ type: "SET_LOADING", payload: true });
    try {
      const students = await api.getStudents();
      dispatch({ type: "SET_STUDENTS", payload: students });
      dispatch({ type: "SET_ERROR", payload: null });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err instanceof Error ? err.message : "Failed to load students" });
    } finally {
      dispatch({ type: "SET_LOADING", payload: false });
    }
  };

  const loadAttendanceForDate = async (date: string) => {
    try {
      const logs = await api.getAttendanceByDate(date);
      dispatch({ type: "SET_ATTENDANCE", payload: logs });
    } catch (err) {
      console.error("Failed to load attendance:", err);
    }
  };

  const saveAttendance = async (attendance: { studentId: string; date: string; isPresent: boolean }[]) => {
    await api.saveAttendance(attendance);
    if (attendance.length > 0) {
      await loadAttendanceForDate(attendance[0].date);
    }
  };

  const getStudentAttendance = (studentId: string) =>
    state.attendanceLogs
      .filter((l) => l.studentId === studentId)
      .sort((a, b) => b.date.localeCompare(a.date));

  const getAttendanceForDate = (date: string) =>
    state.attendanceLogs.filter((l) => l.date === date);

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        getStudentAttendance,
        getAttendanceForDate,
        loadStudents,
        loadAttendanceForDate,
        saveAttendance,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
