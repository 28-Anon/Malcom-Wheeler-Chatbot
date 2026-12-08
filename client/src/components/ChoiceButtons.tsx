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
  if (choices.length === 0) {
    return null;
  }

  return (
    <fieldset className={styles.choices}>
      <legend>{legend}</legend>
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
