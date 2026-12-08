import styles from "./AboutSection.module.css";

/**
 * About this app (issue #69). A collapsible footer section, so opening it never
 * resets the conversation. Explains that the dialogue is our own writing, gives a
 * short real biography with sources, and says how DC characters are used.
 */
export function AboutSection() {
  return (
    <footer className={styles.about}>
      <details>
        <summary>About this app</summary>

        <h2>Our own writing, not real quotes</h2>
        <p>
          Everything Malcolm Wheeler-Nicholson says in this app was written by our team in his
          voice. It is a dramatised conversation based on historical sources, not a record of
          anything he actually said.
        </p>

        <h2>Who he was</h2>
        <p>
          Malcolm Wheeler-Nicholson (1890–1965) was a US Army cavalry officer who served in the
          Philippines, on the Mexican border and in Siberia. After leaving the Army he wrote
          adventure stories for pulp magazines. In 1935 he founded National Allied Publications,
          whose <cite>New Fun</cite> was one of the first comic books made of all-new material.
          He also launched <cite>New Comics</cite> and <cite>Detective Comics</cite>, but debts
          forced him out of the business in 1938, shortly before Superman appeared. The company
          he started became DC Comics.
        </p>

        <h2>DC characters</h2>
        <p>
          Superman, Batman and other DC characters are mentioned by name only. This app uses no
          DC artwork, logos or images. All illustrations are created for this project.
        </p>

        <h2>Sources</h2>
        <ul>
          <li>
            Jones, G. (2004). <cite>Men of tomorrow: Geeks, gangsters, and the birth of the comic
            book</cite>. Basic Books.
          </li>
          <li>
            Goulart, R. (1986). <cite>Ron Goulart’s great history of comic books</cite>.
            Contemporary Books.
          </li>
          <li>
            Wheeler-Nicholson, N. (2018). <cite>DC Comics before Superman: Major Malcolm
            Wheeler-Nicholson’s pulp comics</cite>. Hermes Press.
          </li>
          <li>
            Encyclopaedia Britannica. (n.d.). <cite>New Fun</cite>.{" "}
            <a href="https://www.britannica.com/topic/New-Fun">britannica.com/topic/New-Fun</a>
          </li>
        </ul>
      </details>
    </footer>
  );
}
