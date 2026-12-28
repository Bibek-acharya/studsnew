import type { ReactNode } from "react";
import { Intro, Loading, LoginDialog, RefineDialog } from "./Screens";
import type { useRecommender } from "./useRecommender";
import Wizard, { FocusHeader } from "./Wizard";

/** Shows the screen the student is on. The children are the results and the dialogs only one recommender has. */
export default function Recommender<A extends { gpa: string; level: string }, R extends { id: number }>({
  flow, intro, finish, loading, login, answer, children, dialogs,
}: {
  flow: ReturnType<typeof useRecommender<A, R>>;
  intro: { title: string; text: string; picture: string };
  finish: string;
  loading: string;
  login: { text: string; href: string };
  answer: <K extends keyof A>(answers: A, id: K, value: A[K]) => A;
  children: ReactNode;
  dialogs: ReactNode;
}) {
  const { screen, dialog, close, steps } = flow;
  if (screen === "intro") return <Intro {...intro} resume={flow.resume} onStart={() => flow.start()} />;

  if (screen !== "results") {
    return (
      <div className="no-bottom-nav flex min-h-dvh flex-col bg-white">
        <FocusHeader action={flow.editing ? "Back to results" : "Save and exit"} onAction={flow.leave} onHome={flow.leave} />
        {screen === "loading" ? <Loading text={loading} /> : (
          <Wizard
            steps={steps}
            answers={flow.answers}
            index={flow.step}
            finish={finish}
            editing={flow.editing}
            onAnswer={(id, value) => flow.setAnswers(answer(flow.answers, id, value))}
            onStep={flow.setStep}
            onDone={() => flow.find()}
          />
        )}
      </div>
    );
  }

  return (
    <>
      {children}
      {/* Above the site's fixed header and phone tab bar. */}
      <div className="relative z-[200]">
        {dialogs}
        {dialog?.type === "login" && <LoginDialog {...login} onSkip={flow.skipLogin} onClose={close} />}
        {dialog?.type === "refine" && <RefineDialog steps={steps} onEdit={flow.edit} onRestart={flow.restart} onClose={close} />}
      </div>
    </>
  );
}
