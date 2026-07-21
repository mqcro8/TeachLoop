"use client";

import { useMemo, useState } from "react";
import { demoLesson, sampleStudents } from "@/lib/demo-data";
import type { Diagnosis, LessonFollowUp, ParentNote, Quiz, QuizQuestion } from "@/lib/schemas";

type StudentResult = { name: string; answer: string; strength: string; diagnosis: Diagnosis };

async function callApi<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data as T;
}

function Spark({ children }: { children: React.ReactNode }) { return <span className="spark">✦</span>; }

export default function Home() {
  const [material, setMaterial] = useState(demoLesson.material);
  const [gradeLevel, setGradeLevel] = useState(demoLesson.gradeLevel);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<QuizQuestion | null>(null);
  const [studentName, setStudentName] = useState(sampleStudents[0].name);
  const [studentAnswer, setStudentAnswer] = useState(sampleStudents[0].answer);
  const [results, setResults] = useState<StudentResult[]>([]);
  const [followup, setFollowup] = useState<LessonFollowUp | null>(null);
  const [parentNote, setParentNote] = useState<ParentNote | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentStudent = useMemo(() => sampleStudents.find((s) => s.name === studentName) ?? sampleStudents[0], [studentName]);
  const question = selectedQuestion ?? quiz?.questions[0] ?? null;
  const run = async (name: string, action: () => Promise<void>) => {
    setBusy(name); setError(null);
    try { await action(); } catch (err) { setError(err instanceof Error ? err.message : "Unexpected error."); }
    finally { setBusy(null); }
  };
  const generateQuiz = () => run("quiz", async () => {
    const generated = await callApi<Quiz>("/api/generate-quiz", { material, gradeLevel });
    setQuiz(generated); setSelectedQuestion(generated.questions[0]); setResults([]); setFollowup(null); setParentNote(null);
  });
  const diagnose = () => run("diagnosis", async () => {
    if (!question) throw new Error("Generate a quiz first.");
    const diagnosis = await callApi<Diagnosis>("/api/diagnose", { question: question.prompt, correctAnswer: question.correctAnswer, keyConcept: question.keyConcept, studentAnswer });
    setResults((old) => [...old.filter((item) => item.name !== studentName), { name: studentName, answer: studentAnswer, strength: currentStudent.strength, diagnosis }]);
    setFollowup(null); setParentNote(null);
  });
  const createPlan = () => run("plan", async () => {
    const plan = await callApi<LessonFollowUp>("/api/lesson-followup", { diagnoses: results.map(({ name, answer, diagnosis }) => ({ studentName: name, studentAnswer: answer, ...diagnosis })) });
    setFollowup(plan);
  });
  const createParentNote = (result: StudentResult) => run("parent", async () => {
    const note = await callApi<ParentNote>("/api/parent-note", { studentName: result.name, history: [{ studentAnswer: result.answer, strength: result.strength, ...result.diagnosis }] });
    setParentNote(note);
  });

  return <main className="shell">
    <nav className="nav"><div className="brand"><span className="brand-mark">↻</span> TeachLoop</div><span className="nav-note">Teacher copilot <span>•</span> formative feedback</span></nav>
    <section className="hero"><div><p className="eyebrow"><Spark> </Spark> Closed-loop teaching</p><h1>See the <em>thinking</em><br />behind every answer.</h1><p className="lede">Turn class material into an assessment, uncover the shape of each error, and know exactly what to teach next.</p></div><div className="loop-card"><div className="loop-icon">↻</div><div><b>One insight, four actions</b><p>Quiz · Diagnose · Reteach · Connect home</p></div></div></section>
    {error && <div className="error" role="alert">{error}</div>}

    <section className="stage" id="material"><div className="stage-num">01</div><div className="stage-head"><p className="eyebrow">Start with your lesson</p><h2>Turn material into a<br />formative quiz.</h2></div><div className="stage-body material-grid"><div><label>Grade level</label><input value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} /><label>Class material</label><textarea value={material} onChange={(e) => setMaterial(e.target.value)} rows={10} /></div><div className="tip"><Spark> </Spark><p><b>Try the loaded example</b></p><p>It is a Grade 6 photosynthesis lesson with common, realistic misconceptions ready for a demo.</p><button className="primary" onClick={generateQuiz} disabled={busy !== null}>{busy === "quiz" ? "Building quiz…" : <>Generate quiz <span>→</span></>}</button></div></div></section>

    {quiz && <section className="stage reveal"><div className="stage-num">02</div><div className="stage-head"><p className="eyebrow">Check for understanding</p><h2>A quiz with concepts<br />built in.</h2></div><div className="stage-body"><div className="quiz-title"><div><span className="tag">{quiz.gradeLevel}</span><h3>{quiz.title}</h3></div><span>{quiz.questions.length} questions</span></div><div className="questions">{quiz.questions.map((item, index) => <button key={item.id} onClick={() => setSelectedQuestion(item)} className={`question ${question?.id === item.id ? "selected" : ""}`}><span>{String(index + 1).padStart(2, "0")}</span><div><b>{item.prompt}</b><small>{item.skillTag}</small></div><i>→</i></button>)}</div></div></section>}

    {question && <section className="stage reveal"><div className="stage-num">03</div><div className="stage-head"><p className="eyebrow">Find the why</p><h2>Diagnose the<br /><em>misconception.</em></h2><p className="sidecopy">Wrong is only the starting point. TeachLoop identifies the idea that needs attention—then gives you the next question to ask.</p></div><div className="stage-body diagnosis-grid"><div className="answer-card"><p className="mini-label">Selected question</p><h3>{question.prompt}</h3><p className="concept">Key concept: {question.keyConcept}</p><label>Student</label><select value={studentName} onChange={(e) => { const found = sampleStudents.find((s) => s.name === e.target.value)!; setStudentName(found.name); setStudentAnswer(found.answer); }} >{sampleStudents.map((student) => <option key={student.name}>{student.name}</option>)}</select><label>Student answer</label><textarea rows={4} value={studentAnswer} onChange={(e) => setStudentAnswer(e.target.value)} /><button className="primary" onClick={diagnose} disabled={busy !== null}>{busy === "diagnosis" ? "Reading thinking…" : <>Diagnose answer <span>→</span></>}</button></div><div className="diagnoses">{results.length === 0 ? <div className="empty"><Spark> </Spark><h3>Ready to see beneath the answer?</h3><p>Choose a sample student and diagnose their response.</p></div> : results.map((result) => <article className="diagnosis" key={result.name}><div className="diagnosis-top"><span className="avatar">{result.name[0]}</span><b>{result.name}</b><span className={`confidence ${result.diagnosis.confidence}`}>{result.diagnosis.confidence} confidence</span></div><p className="mislabel">{result.diagnosis.misconceptionDetected ? result.diagnosis.misconceptionLabel : "Concept understood"}</p><p>{result.diagnosis.teacherExplanation}</p><div className="socratic"><Spark> </Spark><div><small>Ask next</small><b>{result.diagnosis.socraticFollowUp}</b></div></div></article>)}</div></div></section>}

    {results.length > 0 && <section className="stage reveal"><div className="stage-num">04</div><div className="stage-head"><p className="eyebrow">Zoom out</p><h2>Turn individual<br />signals into a plan.</h2></div><div className="stage-body"><div className="class-action"><div><span className="people">◉ ◉ ◉</span><h3>{results.length} student {results.length === 1 ? "signal" : "signals"} ready to connect</h3><p>Aggregate the diagnoses into focused, class-wide reteaching priorities.</p></div><button className="dark-button" onClick={createPlan} disabled={busy !== null}>{busy === "plan" ? "Finding patterns…" : "Build reteach plan →"}</button></div>{followup && <div className="plan"><div className="whole-note"><p className="mini-label">Tomorrow's opening</p><h3>{followup.wholeClassNote}</h3></div><div className="priorities">{followup.topMisconceptions.map((item) => <article key={item.label}><span>{item.studentCount}</span><div><p className="mislabel">{item.label}</p><p>{item.reteachSuggestion}</p></div></article>)}</div></div>}</div></section>}

    {results.length > 0 && <section className="stage reveal last"><div className="stage-num">05</div><div className="stage-head"><p className="eyebrow">Bring families in</p><h2>Translate insight<br />with <em>care.</em></h2></div><div className="stage-body parent-grid"><div className="student-list">{results.map((result) => <button key={result.name} onClick={() => createParentNote(result)} disabled={busy !== null}><span className="avatar">{result.name[0]}</span><div><b>{result.name}</b><small>{result.diagnosis.misconceptionLabel ?? "Concept understood"}</small></div><i>→</i></button>)}</div><div className="note-card">{parentNote ? <><p className="mini-label">Parent-ready note</p><h3>Progress update</h3><p>{parentNote.fullNote}</p><div className="note-detail"><b>Try at home</b><span>{parentNote.suggestedHomeSupport}</span></div></> : <div className="empty"><Spark> </Spark><h3>A note that sounds human.</h3><p>Select a student to turn the diagnosis into a warm, specific family update.</p></div>}</div></div></section>}
    <footer>TeachLoop makes feedback specific enough to move learning forward.</footer>
  </main>;
}
