import type { Ref } from "react";
import coverArt from "../assets/illustrated-cover.jpg";
import styles from "./IllustratedCover.module.css";

interface IllustratedCoverProps {
  ref?: Ref<HTMLElement>;
  onStart: () => void;
  tools: React.ReactNode;
  onNotebook: () => void;
}

/** Editorial cover, based on the desktop and phone Penpot boards. */
export function IllustratedCover({ ref, onStart, onNotebook, tools }: IllustratedCoverProps) {
  return (
    <main ref={ref} tabIndex={-1} className={styles.cover} aria-labelledby="cover-title">
      <header className={styles.masthead}>
        <span aria-hidden="true">W</span> The Major’s Desk
      </header>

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
            Interview Malcolm Wheeler-Nicholson, the publisher who helped build the company that became DC Comics.
          </p>
          <button type="button" className={styles.start} onClick={onStart}>
            Begin the interview
          </button>
          <button type="button" className={styles.book} onClick={onNotebook}>Open notebook</button>
        </div>
      </div>

      {/* Keep Begin first in keyboard order. */}
      <div className={styles.tools}><div className="desk-tools">{tools}</div></div>
      <footer className={styles.colophon}>
        The Major’s Desk<span> / Historical dramatisation</span>
      </footer>
    </main>
  );
}
