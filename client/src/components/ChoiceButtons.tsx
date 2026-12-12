import { useId } from "react";
import type { ChoiceView } from "../types/dialogue";
import styles from "./ChoiceButtons.module.css";

interface ChoiceButtonsProps {
  choices: ChoiceView[];
  legend?: string;
  onChoose: (choiceId: string) => void;
  disabled?: boolean;
}

/**
 * Groups the current replies under one accessible label. Native buttons use
 * the same click handler for touch, pointer, Enter and Space activation.
 * @param props.choices - Replies in the order supplied by the server.
 * @param props.onChoose - Receives the selected reply's ID once per activation.
 * @param props.disabled - Prevents selection while a reply is pending.
 */
export function ChoiceButtons({ choices, onChoose, disabled = false, legend = "Choose a reply" }: ChoiceButtonsProps) {
  const countId = useId();
  if (choices.length === 0) {
    return null;
  }

  return (
    // The option count is read with the group name, e.g. "What will you ask next? 3 options" (#205)
    <fieldset className={styles.choices} aria-describedby={countId}>
      <legend>{legend}</legend>
      <span id={countId} className={styles.visuallyHidden}>
        {choices.length === 1 ? "1 option" : `${choices.length} options`}
      </span>
      {choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          onClick={() => onChoose(choice.id)}
          disabled={disabled}
          className={choice.asked ? styles.asked : undefined}
        >
          {choice.text}
          {choice.asked && <span className={styles.visuallyHidden}> (already asked)</span>}
        </button>
      ))}
    </fieldset>
  );
}
