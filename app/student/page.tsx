import type { Metadata } from "next";

import { StudentApp } from "@/components/student/student-app";
import "@/components/student/student.css";

export const metadata: Metadata = {
  title: "Join your class · Codey",
  description: "Join your class with the code your teacher shows and solve the session's problems with blocks.",
};

/** Student screen: join, wait for the teacher, then the session's worksheet. */
export default function StudentPage() {
  return <StudentApp />;
}
