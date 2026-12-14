import type { Ref } from "react";
import coverArt from "../assets/illustrated-cover.jpg";
import styles from "./IllustratedCover.module.css";

interface IllustratedCoverProps {
  ref?: Ref<HTMLElement>;
  onStart: () => void;
  tools: React.ReactNode;
  onMessages: () => void;
}

/** Editorial cover, based on the desktop and phone Penpot boards. */
export function IllustratedCover({ ref, onStart, onMessages, tools }: IllustratedCoverProps) {
  return (
    <main ref={ref} tabIndex={-1} className={styles.cover} aria-labelledby="cover-title">
      <div className={styles.feature}>
        <img
          className={styles.art}
          src={coverArt}
          width={1100}
          height={1118}
          alt="Illustrated newsstand scene with a newsboy holding up a comic"
        />
        <div className={styles.copy}>
          <p className={styles.kicker}>An interactive comics history</p>
          <h1 id="cover-title">DC before<br /> the capes.</h1>
          <p className={styles.intro}>
            Interview Malcolm Wheeler-Nicholson, the soldier turned publisher who helped build the company that became DC Comics.
          </p>
          <button type="button" className={styles.start} onClick={onStart}>
            Begin the interview
          </button>
          <button type="button" className={styles.messages} onClick={onMessages}>Open messages</button>
        </div>
      </div>

      {/* Keep Begin first in keyboard order. */}
      <header className={styles.masthead}>{tools}</header>
      <footer className={styles.colophon}>
        The Major’s Desk<span> / Historical dramatisation</span>
      </footer>
    </main>
  );
}
