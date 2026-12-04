import { useState, type FormEvent } from "react";
import { Bot, Send } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { askAiAgent, type AiAnswer } from "@/services/api";

export default function AiAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AiAnswer | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const symbols = answer?.symbols ?? [];
  const toolsUsed = answer?.toolsUsed ?? answer?.tools_used.map((tool) => ({
    tool,
    args: { symbol: undefined },
  })) ?? [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    if (trimmedQuestion.length < 2 || trimmedQuestion.length > 500) {
      setError("Enter a question with 2–500 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setAnswer(null);

    try {
      const result = await askAiAgent(trimmedQuestion);
      setAnswer(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 lg:py-10">
      <header className="mb-7">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Bot className="size-5" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">AI Assistant</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Ask about prices, holdings, or your transaction history.
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="rounded-xl border bg-card p-5">
        <label htmlFor="ai-question" className="text-sm font-medium">Your question</label>
        <textarea
          id="ai-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Example: What is the current price of BTC?"
          className="mt-2 w-full resize-none rounded-md border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          disabled={loading}
        />
        <div className="mt-3 flex items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground">
            {loading ? <span role="status">Waiting for the assistant...</span> : `${question.length}/500`}
          </span>
          <Button type="submit" className="h-9 px-4" disabled={loading}>
            <Send className="size-4" />
            {loading ? "Asking..." : "Ask assistant"}
          </Button>
        </div>
      </form>

      {error && (
        <div className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
          {error}
        </div>
      )}

      {!answer && !loading && !error && (
        <p className="mt-5 text-sm text-muted-foreground">Your answer will appear here.</p>
      )}

      {answer && (
        <section className="mt-5 rounded-xl border bg-card p-5" aria-live="polite">
          <h2 className="flex items-center gap-2 font-semibold">
            <Bot className="size-4 text-primary" aria-hidden="true" />
            {(answer.aiGenerated ?? answer.mode === "live") ? "AI-generated answer" : "Mock assistant answer"}
          </h2>
          <p className="mt-4 text-sm leading-6">{answer.summary}</p>
          {answer.key_points.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {answer.key_points.map((point, index) => <li key={index}>{point}</li>)}
            </ul>
          )}
          {symbols.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="text-muted-foreground">Assets referenced</span>
              {symbols.map((symbol) => (
                <Link key={symbol} to={`/trade/${encodeURIComponent(symbol)}`} className="font-medium underline">{symbol}</Link>
              ))}
            </div>
          )}
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-medium">Tools used</h3>
            {toolsUsed.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No tools were used.</p>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {toolsUsed.map(({ tool, args }, index) => (
                  <li key={index}><code>{tool}{args.symbol ? `(${args.symbol})` : "()"}</code></li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <p className="text-xs text-muted-foreground">{answer.disclaimer}</p>
            <Button type="button" variant="ghost" size="sm" onClick={() => setAnswer(null)}>Dismiss answer</Button>
          </div>
        </section>
      )}
    </div>
  );
}
