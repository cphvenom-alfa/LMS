"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";

type Question = { question: string; type: "mcq"|"true_false"|"short_answer"; options: string[]; correctAnswer: string; marks: number; explanation: string };

function defaultQuestion(): Question {
  return { question: "", type: "mcq", options: ["","","",""], correctAnswer: "", marks: 1, explanation: "" };
}

export default function CreateQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: courseId } = use(params);
  const router = useRouter();
  const utils  = api.useUtils();

  const [meta, setMeta] = useState({ title: "", description: "", duration: "", passingMarks: "0" });
  const [questions, setQuestions] = useState<Question[]>([defaultQuestion()]);
  const [expanded, setExpanded] = useState<Set<number>>(new Set([0]));
  const [createdQuizId, setCreatedQuizId] = useState<string | null>(null);
  const [step, setStep] = useState<"meta"|"questions">("meta");

  const createQuiz    = api.quiz.create.useMutation();
  const addQuestion   = api.quiz.addQuestion.useMutation();
  const publishQuiz   = api.quiz.publish.useMutation({ onSuccess: () => router.push(`/courses/${courseId}`) });

  function toggleQ(i: number) {
    setExpanded(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
  }

  async function handleCreateQuiz() {
    const q = await createQuiz.mutateAsync({
      courseId,
      title:        meta.title,
      description:  meta.description || undefined,
      duration:     meta.duration ? parseInt(meta.duration) : undefined,
      passingMarks: parseInt(meta.passingMarks) || 0,
    });
    setCreatedQuizId(q!.id);
    setStep("questions");
  }

  async function handlePublish() {
    if (!createdQuizId) return;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]!;
      await addQuestion.mutateAsync({ quizId: createdQuizId, ...q, order: i });
    }
    await publishQuiz.mutateAsync({ id: createdQuizId });
  }

  function updateQ(i: number, field: keyof Question, val: any) {
    setQuestions(prev => prev.map((q, j) => j === i ? { ...q, [field]: val } : q));
  }
  function updateOption(qi: number, oi: number, val: string) {
    setQuestions(prev => prev.map((q, j) => j === qi ? { ...q, options: q.options.map((o, k) => k === oi ? val : o) } : q));
  }

  const totalMarks = questions.reduce((s, q) => s + q.marks, 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Create Quiz</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {step === "meta" ? "Step 1: Quiz settings" : `Step 2: Add questions (${totalMarks} total marks)`}
        </p>
      </div>

      <div className="px-8 py-6 max-w-3xl">
        {step === "meta" ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Quiz Title *</label>
              <input placeholder="e.g. Chapter 1 Quiz" value={meta.title}
                onChange={e => setMeta(p => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
              <textarea rows={3} placeholder="Quiz instructions..." value={meta.description}
                onChange={e => setMeta(p => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Duration (minutes)</label>
                <input type="number" min="1" placeholder="Leave blank for no limit" value={meta.duration}
                  onChange={e => setMeta(p => ({ ...p, duration: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
              </div>
              <div>
                {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Passing Marks</label>
                <input type="number" min="0" value={meta.passingMarks}
                  onChange={e => setMeta(p => ({ ...p, passingMarks: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
              </div>
            </div>
            <Button onClick={handleCreateQuiz} disabled={!meta.title || createQuiz.isPending}
              className="w-full rounded-xl h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
              {createQuiz.isPending ? "Saving..." : "Next: Add Questions →"}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
<div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/** biome-ignore lint/a11y/useKeyWithClickEvents: <explanation> */}
{/** biome-ignore lint/a11y/noStaticElementInteractions: <explanation> */}
<div className="flex items-center gap-3 px-5 py-3.5 cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleQ(i)}>
                  <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <p className="flex-1 text-sm font-semibold text-gray-800 truncate">
                    {q.question || "New Question"}
                  </p>
                  <span className="text-xs text-gray-400">{q.marks} mark{q.marks !== 1 ? "s" : ""}</span>
                  {questions.length > 1 && (
                    <button type="button" onClick={e => { e.stopPropagation(); setQuestions(prev => prev.filter((_, j) => j !== i)); }}
                      className="p-1 text-red-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  {expanded.has(i) ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </div>

                {expanded.has(i) && (
                  <div className="border-t border-gray-50 px-5 py-4 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Question *</label>
                        <textarea rows={2} placeholder="Enter your question" value={q.question}
                          onChange={e => updateQ(i, "question", e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none" />
                      </div>
                      <div>
                        {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Type</label>
                        <Select value={q.type} onValueChange={val => updateQ(i, "type", val)}>
                          <SelectTrigger className="rounded-xl border-gray-200 bg-gray-50 h-10 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            <SelectItem value="mcq">MCQ</SelectItem>
                            <SelectItem value="true_false">True / False</SelectItem>
                            <SelectItem value="short_answer">Short Answer</SelectItem>
                          </SelectContent>
                        </Select>
                        <div className="mt-2">
                          {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Marks</label>
                          <input type="number" min="1" value={q.marks}
                            onChange={e => updateQ(i, "marks", parseInt(e.target.value) || 1)}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none" />
                        </div>
                      </div>
                    </div>

                    {q.type === "mcq" && (
                      <div>
                        {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-2">Options</label>
                        <div className="grid grid-cols-2 gap-2">
                          {q.options.map((opt, oi) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
<input key={oi} placeholder={`Option ${oi + 1}`} value={opt}
                              onChange={e => updateOption(i, oi, e.target.value)}
                              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none" />
                          ))}
                        </div>
                      </div>
                    )}

                    {q.type === "true_false" && (
                      <div>
                        {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Correct Answer</label>
                        <div className="flex gap-3">
                          {["True","False"].map(v => (
                            <button key={v} type="button" onClick={() => updateQ(i, "correctAnswer", v)}
                              className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-bold transition ${
                                q.correctAnswer === v ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-gray-200 text-gray-500"
                              }`}>{v}</button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">
                        {q.type === "mcq" ? "Correct Answer (must match one option exactly)" : q.type === "short_answer" ? "Expected Answer" : ""}
                      </label>
                      {(q.type === "mcq" || q.type === "short_answer") && (
                        <input placeholder="Correct answer" value={q.correctAnswer}
                          onChange={e => updateQ(i, "correctAnswer", e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none" />
                      )}
                    </div>

                    <div>
                      {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Explanation (shown after submission)</label>
                      <input placeholder="Optional explanation" value={q.explanation}
                        onChange={e => updateQ(i, "explanation", e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none" />
                    </div>
                  </div>
                )}
              </div>
            ))}

            <button type="button" onClick={() => { setQuestions(p => [...p, defaultQuestion()]); setExpanded(p => new Set([...p, questions.length])); }}
              className="w-full rounded-2xl border-2 border-dashed border-indigo-200 py-3.5 text-sm font-bold text-indigo-500 hover:bg-indigo-50 transition flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" /> Add Question
            </button>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("meta")} className="flex-1 rounded-xl h-12 border-gray-200">← Back</Button>
              <Button onClick={handlePublish}
                disabled={questions.some(q => !q.question || !q.correctAnswer) || publishQuiz.isPending || addQuestion.isPending}
                className="flex-1 rounded-xl h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
                {publishQuiz.isPending || addQuestion.isPending ? "Publishing..." : `Publish Quiz (${totalMarks} marks)`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
