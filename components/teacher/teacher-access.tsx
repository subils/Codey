/* Teacher view. Spec: lib/teacher/access.ts (per-class teacher keys) and lib/contracts.ts. */

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  API,
  CreateClassInput,
  TeacherClassLoginInput,
  type CreateClassData,
  type TeacherClassLoginData,
} from "@/lib/contracts";
import { apiRequest, errorMessage } from "@/lib/teacher/api-client";
import { CLASS_STORAGE_KEY } from "@/lib/teacher/teacher-data-provider";

import { ArrowRight } from "./icons";
import { TeacherLoginForm } from "./teacher-login-form";
import { Collapse, InlineError, buttonPrimary, buttonQuiet } from "./ui";

type Mode = "create" | "return" | "admin";

const MODES: { id: Mode; label: string }[] = [
  { id: "create", label: "New class" },
  { id: "return", label: "My class" },
  { id: "admin", label: "Admin PIN" },
];

const INTRO: Record<Mode, string> = {
  create: "Create a class: you get a code for your students and a teacher key for you. No account, no PIN.",
  return: "Back to a class you created: type its class code and your teacher key.",
  admin: "Codey's team PIN: every class, including the demo.",
};

const inputClass =
  "mt-2 h-12 w-full rounded-button border border-line bg-surface px-4 text-[16px] text-ink outline-none transition-[border-color,box-shadow] duration-160 ease-calm placeholder:text-ink-faint focus:border-ink focus:shadow-[0_0_0_3px_rgb(22_22_22/0.08)] aria-invalid:border-heat-wrong";

/** Remembers the class so the dashboard opens on it (teacher-data-provider). */
function rememberClass(classId: string) {
  try {
    window.localStorage.setItem(CLASS_STORAGE_KEY, classId);
  } catch {
    // Storage blocked: the dashboard falls back to its default class.
  }
}

/** The teacher's way in: create a class, come back with code + key, or the admin PIN. */
export function TeacherAccess({ initialMode = "create" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [created, setCreated] = useState<CreateClassData | null>(null);

  if (created) return <ClassCreated created={created} />;

  return (
    <div className="rounded-card border border-line bg-surface px-7 py-8 shadow-lift">
      <h1 className="text-[26px] leading-[1.1] font-[620] tracking-[-0.03em] text-ink">Teacher access</h1>
      <div role="tablist" aria-label="How to enter" className="mt-5 grid grid-cols-3 gap-1 rounded-full bg-surface-sunk p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`h-9 rounded-full text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-160 ease-calm ${
              mode === m.id ? "bg-surface text-ink shadow-soft" : "text-ink-soft hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mt-4 text-[14px] leading-[1.5] text-ink-soft">{INTRO[mode]}</p>
      {mode === "create" && <CreateClassForm onCreated={setCreated} />}
      {mode === "return" && <ClassLoginForm />}
      {mode === "admin" && <TeacherLoginForm />}
    </div>
  );
}

function CreateClassForm({ onCreated }: { onCreated: (data: CreateClassData) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = CreateClassInput.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the class name.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const data = await apiRequest<CreateClassData>(API.classes, { method: "POST", body: parsed.data });
      rememberClass(data.id);
      onCreated(data);
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
      <div>
        <label htmlFor="class-name" className="text-[13.5px] font-semibold text-ink">
          Class name
        </label>
        <input
          id="class-name"
          name="name"
          autoFocus
          maxLength={80}
          placeholder="e.g. 1st ESO B · Programming"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "class-name-error" : undefined}
          className={inputClass}
        />
        <Collapse open={Boolean(error)} id="class-name-error">
          <div className="pt-2">{error && <InlineError>{error}</InlineError>}</div>
        </Collapse>
      </div>
      <button type="submit" disabled={pending || name.trim().length === 0} className={`${buttonPrimary} w-full`}>
        {pending ? "Creating…" : "Create class"}
        {!pending && <ArrowRight className="size-4" />}
      </button>
    </form>
  );
}

function ClassLoginForm() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = TeacherClassLoginInput.safeParse({ joinCode, key });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the code and the key.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const data = await apiRequest<TeacherClassLoginData>(API.teacherClassLogin, {
        method: "POST",
        body: { joinCode, key },
      });
      rememberClass(data.classId);
      router.replace("/teacher/students");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
      <div>
        <label htmlFor="class-code" className="text-[13.5px] font-semibold text-ink">
          Class code
        </label>
        <input
          id="class-code"
          name="joinCode"
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={6}
          placeholder="82K4KM"
          value={joinCode}
          onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
          aria-invalid={error ? true : undefined}
          className={`${inputClass} font-mono tracking-[0.2em] uppercase`}
        />
      </div>
      <div>
        <label htmlFor="teacher-key" className="text-[13.5px] font-semibold text-ink">
          Teacher key
        </label>
        <input
          id="teacher-key"
          name="key"
          type="password"
          autoCapitalize="characters"
          autoComplete="current-password"
          spellCheck={false}
          maxLength={12}
          placeholder="XXXX-XXXX"
          value={key}
          onChange={(event) => setKey(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "class-login-error" : undefined}
          className={`${inputClass} font-mono tracking-[0.2em] uppercase`}
        />
        <Collapse open={Boolean(error)} id="class-login-error">
          <div className="pt-2">{error && <InlineError>{error}</InlineError>}</div>
        </Collapse>
      </div>
      <button
        type="submit"
        disabled={pending || joinCode.trim().length === 0 || key.trim().length === 0}
        className={`${buttonPrimary} w-full`}
      >
        {pending ? "Checking…" : "Open my class"}
        {!pending && <ArrowRight className="size-4" />}
      </button>
    </form>
  );
}

/** Shown once after creating a class: the code for students and the key to keep. */
function ClassCreated({ created }: { created: CreateClassData }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(`Codey · ${created.name}\nClass code: ${created.joinCode}\nTeacher key: ${created.teacherKey}`);
      setCopied(true);
    } catch {
      // Clipboard blocked: the key stays on screen to write down.
    }
  }

  return (
    <div className="rounded-card border border-line bg-surface px-7 py-8 shadow-lift">
      <p className="text-[13px] font-semibold text-ink-soft">Class created</p>
      <h1 className="mt-1 text-[24px] leading-[1.15] font-[620] tracking-[-0.03em] text-ink">{created.name}</h1>

      <section className="mt-6 rounded-[18px] border border-line px-4 py-4">
        <p className="text-[12.5px] font-medium text-ink-soft">Class code · for your students</p>
        <p className="mt-1 font-mono text-[34px] leading-none font-semibold tracking-[0.12em] text-ink">{created.joinCode}</p>
        <p className="mt-2 text-[12.5px] leading-[1.45] text-ink-soft">They open Codey and type it with their name.</p>
      </section>

      <section className="mt-3 rounded-[18px] border border-ink bg-surface-sunk/60 px-4 py-4">
        <p className="text-[12.5px] font-medium text-ink-soft">Teacher key · only for you</p>
        <p className="mt-1 font-mono text-[26px] leading-none font-semibold tracking-[0.12em] text-ink">{created.teacherKey}</p>
        <p className="mt-2 text-[12.5px] leading-[1.45] text-ink-soft">
          Keep it: with the class code it opens this class from any device. It is also shown in your dashboard
          while you stay logged in on this browser.
        </p>
        <button type="button" onClick={copyKey} className={`${buttonQuiet} mt-2 -ml-3`}>
          {copied ? "Copied" : "Copy code and key"}
        </button>
      </section>

      <button
        type="button"
        onClick={() => {
          router.replace("/teacher/students");
          router.refresh();
        }}
        className={`${buttonPrimary} mt-6 w-full`}
      >
        Go to my class <ArrowRight className="size-4" />
      </button>
    </div>
  );
}
