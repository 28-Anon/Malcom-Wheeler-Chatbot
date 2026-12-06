import { useId, useState } from "react";
import type { FormEvent } from "react";
import styles from "./QuestionInput.module.css";

/** Longest question the user can send. Must match the limit enforced by the server. */
export const MAX_QUESTION_LENGTH = 200;

interface QuestionInputProps {
  onSubmit: (question: string) => void;
  disabled?: boolean;
}

/**
 * Free-text box for typing a question to Wheeler-Nicholson.
 * Empty questions are not sent, and questions over the length limit are blocked
 * with a message telling the user the limit.
 * @param onSubmit - Called with the trimmed question when the user sends it.
 * @param disabled - Stops sending while waiting for the server to reply.
 */
export function QuestionInput({ onSubmit, disabled = false }: QuestionInputProps) {
  const inputId = useId();
  const [question, setQuestion] = useState("");

  const trimmed = question.trim();
  const tooLong = trimmed.length > MAX_QUESTION_LENGTH;
  const canSend = trimmed.length > 0 && !tooLong && !disabled;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend) return;
    onSubmit(trimmed);
    setQuestion("");
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.heading}>
        <label htmlFor={inputId}>Ask your own question</label>
        <span id={`${inputId}-count`}>{trimmed.length}/{MAX_QUESTION_LENGTH}</span>
      </div>
      <div className={styles.controls}>
        <input
          id={inputId}
          type="text"
          placeholder="Ask a question…"
          enterKeyHint="send"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={disabled}
          aria-invalid={tooLong}
          aria-describedby={tooLong ? `${inputId}-error` : `${inputId}-count`}
          autoComplete="off"
        />
        <button type="submit" disabled={!canSend}>
          Send
        </button>
      </div>
      {tooLong && (
        <p id={`${inputId}-error`} className={styles.error} role="alert">
          Your question is too long. Please keep it to {MAX_QUESTION_LENGTH} characters or fewer.
        </p>
      )}
    </form>
  );
}
