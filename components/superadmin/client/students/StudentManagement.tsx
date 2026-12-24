"use client";

import { useCallback, useEffect, useState } from "react";
import { Toast } from "@/components/ui/Toast";
import { studentAdminApi, type Student, type StudentMessage } from "@/services/studentAdminApi";
import ActionDialog, { type Action } from "./ActionDialog";
import StudentDetail from "./StudentDetail";
import StudentDirectory from "./StudentDirectory";
import { Messages, ReportedStudents, VerificationRequests } from "./StudentViews";
import { btn } from "./ui";

export type StudentView = "all" | "reported" | "verification" | "messages";

const TITLES: Record<StudentView, string> = { all: "All Students", reported: "Reported Students", verification: "Verification Requests", messages: "Emails & Notifications" };

export default function StudentManagement({ view }: { view: StudentView }) {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [messages, setMessages] = useState<StudentMessage[]>([]);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<number | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });

  const load = useCallback(() => {
    Promise.all([studentAdminApi.list(), view === "messages" ? studentAdminApi.messages() : Promise.resolve([])])
      .then(([s, m]) => {
        setStudents(s);
        setMessages(m);
        setError("");
      })
      .catch((e: Error) => setError(e.message || "Could not load students."));
  }, [view]);
  useEffect(load, [load]);

  const say = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type }), 3500);
  };

  const run = async (work: Promise<void>, message: string) => {
    try {
      await work;
      say(message);
      load();
    } catch (e) {
      say(e instanceof Error ? e.message : "Something went wrong.", "error");
    }
  };

  const openDocument = (studentId: number, docId: number) => {
    // Opened before the fetch so the popup blocker treats it as this click.
    const win = window.open("", "_blank");
    studentAdminApi.document(studentId, docId)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        if (win) win.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      })
      .catch((e: Error) => {
        win?.close();
        say(e.message, "error");
      });
  };

  const shared = { students: students ?? [], onView: setDetail, onAction: setAction, run };

  return (
    <div className="flex flex-col gap-4">
      {detail === null && <h1 className="text-2xl font-bold text-[#0B1035]">{TITLES[view]}</h1>}
      {error && <p role="alert" className="text-sm text-[#B91C1C]">{error} <button type="button" className={btn} onClick={load}>Retry</button></p>}
      {!students && !error && <p className="text-sm text-[#5B6178]">Loading students…</p>}
      {students && detail !== null && (
        <StudentDetail id={detail} version={version} onBack={() => setDetail(null)} onAction={setAction} run={run} onView={openDocument} />
      )}
      {students && detail === null && (
        view === "all" ? <StudentDirectory {...shared} />
        : view === "reported" ? <ReportedStudents {...shared} />
        : view === "verification" ? <VerificationRequests {...shared} />
        : <Messages {...shared} messages={messages} />
      )}
      {action && (
        <ActionDialog
          action={action}
          onClose={() => setAction(null)}
          onDone={(message) => {
            if (action.kind === "delete") setDetail(null);
            setAction(null);
            setVersion((v) => v + 1);
            say(message);
            load();
          }}
        />
      )}
      <Toast message={toast.message} type={toast.type} />
    </div>
  );
}
