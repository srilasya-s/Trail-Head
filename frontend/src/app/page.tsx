"use client";

import { useMemo, useState } from "react";

type TrailheadResult = {
  task: string;
  step: string;
  time: string;
  note: string;
  conversation_id: string;
  messages: [string, string][];
};

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrailheadResult | null>(null);
  const [followup, setFollowup] = useState("");

  const parsedSteps = useMemo(() => {
    const clamp = (s: string) => {
      if (s.length <= 90) return s;
      return s.slice(0, 87).trimEnd() + "...";
    };

    if (!result?.step) return [];
    const raw = result.step;
    const parts = raw
      .split(/\r?\n|•|,/g)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.replace(/^[\-\*\d\.\)\s]+/, "").trim())
      .filter(Boolean)
      .map(clamp);
    return parts.length ? parts.slice(0, 3) : [clamp(raw.trim())];
  }, [result?.step]);

  const previousInstructions = useMemo(() => {
    if (!result?.messages?.length) return [];
    const assistants = result.messages.filter(([role]) => role === "assistant").map(([, content]) => content);
    // Drop the latest (already displayed) and show up to last 3 previous
    if (assistants.length <= 1) return [];
    return assistants.slice(0, -1).slice(-3);
  }, [result?.messages]);

  const handleSubmit = async () => {
    if (!text.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/trailhead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      alert("Backend is not reachable. Is FastAPI running?");
    } finally {
      setLoading(false);
    }
  };

  const handleFollowup = async () => {
    if (!followup.trim() || !result?.conversation_id) return;
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/followup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: followup, conversation_id: result.conversation_id }),
      });
      const data = await res.json();
      setResult(data);
      setFollowup("");
    } catch (err) {
      console.error(err);
      alert("Backend is not reachable. Is FastAPI running?");
    } finally {
      setLoading(false);
    }
  };

  const handleEnd = async () => {
    if (result?.conversation_id) {
      try {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/end`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversation_id: result.conversation_id }),
        });
      } catch {
        /* ignore end errors */
      }
    }
    setResult(null);
    setText("");
    setFollowup("");
  };

  return (
    <main className="relative min-h-screen bg-[#F7F1E3] text-[#1F2A44] flex items-center justify-center px-4 py-12 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[url('/background.jpg')] bg-center bg-contain bg-no-repeat opacity-70"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -z-5 left-6 top-1/2 -translate-y-1/2 h-64 w-64 bg-[url('/background.jpg')] bg-left bg-no-repeat bg-contain opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 -z-5 bg-[radial-gradient(circle_at_20%_20%,rgba(255,205,112,0.08),transparent_35%),radial-gradient(circle_at_80%_10%,rgba(52,122,183,0.08),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(196,89,74,0.06),transparent_25%)]" />
      <div className="relative w-full max-w-5xl grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="bg-[#FBF8F0] border border-[#E8E2D6] rounded-2xl shadow-sm p-6 lg:p-8 space-y-6">
          <header className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.25em] text-[#5B6680] uppercase">Trailhead</p>
            <h1 className="text-3xl font-semibold leading-tight text-[#1F2A44]">Get clear next steps.</h1>
            <p className="text-sm text-[#4A556A]">
              Write the situation in one or two sentences. We will return tiny steps you can do right now.
            </p>
          </header>

          <div className="grid gap-3">
            <label className="text-sm font-medium text-[#1F2A44]">What do you need to move forward?</label>
            <textarea
              className="w-full rounded-xl border border-[#E8E2D6] bg-white focus:border-[#F5A524] focus:ring-4 focus:ring-[#F5A524]/20 text-[#1F2A44] placeholder:text-[#8A93A5] p-4 min-h-[140px] resize-none transition"
              rows={5}
              placeholder="Example: I need to finish my presentation draft but I keep jumping between slides and never get one section done."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 rounded-xl bg-[#F5A524] text-[#1F1B16] font-semibold shadow-sm hover:bg-[#E59500] active:bg-[#CC7E00] transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Finding the next step..." : "Show me the next step"}
            </button>
            <div className="grid gap-2 sm:grid-cols-3 bg-[#F6F2E7] border border-[#E8E2D6] rounded-xl p-3 text-sm text-[#4A556A]">
              <div>
                <p className="font-semibold text-[#1F2A44]">01</p>
                <p>Describe where you are stuck.</p>
              </div>
              <div>
                <p className="font-semibold text-[#1F2A44]">02</p>
                <p>We cut it to three tiny steps.</p>
              </div>
              <div>
                <p className="font-semibold text-[#1F2A44]">03</p>
                <p>You act for the stated time box.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#FBF8F0] border border-[#E8E2D6] rounded-2xl shadow-sm p-6 lg:p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold tracking-[0.25em] text-[#5B6680] uppercase">Steps</p>
                <h2 className="text-2xl font-semibold leading-tight text-[#1F2A44]">Tiny moves</h2>
              </div>
              <span className="text-xs px-3 py-1 rounded-full border border-[#E8E2D6] bg-[#F6F2E7] text-[#2D3A50]">
                {result ? "Ready" : loading ? "Working" : "Waiting"}
              </span>
            </div>

          {result ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-[#5B6680] uppercase tracking-wide mb-1">Task</p>
                <p className="text-lg font-semibold text-[#1F2A44] leading-snug">{result.task}</p>
              </div>

              <div className="rounded-xl border border-[#E8E2D6] bg-white p-4 shadow-sm space-y-3">
                <p className="text-xs font-semibold text-[#5B6680] uppercase tracking-wide">Steps</p>
                <div className="flex flex-col gap-2">
                  {parsedSteps.map((step, idx) => (
                    <div key={idx} className="flex gap-3 items-start">
                      <span className="mt-[2px] inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#E8E2D6] text-xs font-semibold text-[#1F2A44] bg-[#F6F2E7]">
                        {idx + 1}
                      </span>
                      <p className="text-base leading-relaxed text-[#1F2A44]">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold text-[#5B6680] uppercase tracking-wide mb-1">Time</p>
                  <p className="text-base text-[#1F2A44]">{result.time}</p>
                </div>
                <div className="rounded-xl border border-[#E8E2D6] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold text-[#5B6680] uppercase tracking-wide mb-1">Note</p>
                  <p className="text-base text-[#1F2A44]">{result.note}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#E8E2D6] bg-[#F6F2E7] text-[#4A556A] text-sm px-4 py-10 text-center">
              Your steps will appear here.
            </div>
          )}

          {previousInstructions.length > 0 && (
            <div className="rounded-xl border border-[#E8E2D6] bg-white p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#5B6680] uppercase tracking-wide">Previous instructions</p>
                <span className="text-[11px] px-2 py-1 rounded-full border border-[#E8E2D6] bg-[#F6F2E7] text-[#2D3A50]">
                  Last {previousInstructions.length}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {previousInstructions
                  .slice()
                  .reverse()
                  .map((item, idx) => (
                    <div key={idx} className="rounded-lg border border-[#E8E2D6] bg-[#F6F2E7] px-3 py-2 text-sm text-[#1F2A44]">
                      {item}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {result && (
            <div className="mt-2 flex flex-col gap-3">
              <label className="text-sm font-medium text-[#1F2A44]">Any more questions?</label>
              <textarea
                className="w-full rounded-xl border border-[#E8E2D6] bg-white focus:border-[#F5A524] focus:ring-4 focus:ring-[#F5A524]/20 text-[#1F2A44] placeholder:text-[#8A93A5] p-3 min-h-[96px] resize-none transition"
                value={followup}
                onChange={(e) => setFollowup(e.target.value)}
                placeholder="Any questions?"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleFollowup}
                  disabled={loading || !followup.trim()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#347AB7] text-white font-semibold shadow-sm hover:bg-[#2C6A9E] active:bg-[#255A84] transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Send follow-up
                </button>
                <button
                  onClick={handleEnd}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#E8E2D6] bg-white text-[#1F2A44] font-semibold hover:bg-[#F6F2E7] transition"
                >
                  End conversation
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
