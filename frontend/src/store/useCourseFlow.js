import { createContext, useContext } from "react";

export const CourseFlowContext = createContext(null);

export function useCourseFlow() {
  const ctx = useContext(CourseFlowContext);
  if (!ctx) {
    throw new Error("useCourseFlow must be used inside CourseFlowProvider");
  }
  return ctx;
}
