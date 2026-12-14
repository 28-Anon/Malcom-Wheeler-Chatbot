import { useId, useRef, useState } from "react";
import type { usePreferences } from "../usePreferences";
import { isReaderView, titles, type DeskView, type ReaderView } from "../navigation";
import { AppearanceSettings } from "./AppearanceSettings";
import { DeskBar } from "./DeskBar";

interface Props {
  view: ReaderView;
  navigate: (view: DeskView) => void;
  display: ReturnType<typeof usePreferences>;
}

// Only fictional options until authenticated profile endpoints exist.
function SampleForm({ cancel }: { cancel: () => void }) {
  const [notice, setNotice] = useState("");
  return (
    <form onChange={() => setNotice("")} onSubmit={event => {
      event.preventDefault();
      setNotice("Nothing was saved. Saving a profile requires an account.");
    }}>
      <label>Display name
        <select required defaultValue="Alex Reed">
          <option value="">Choose a sample name</option>
          <option>Alex Reed</option><option>Sam Green</option>
        </select>
      </label>
      <label>Email address
        <select required defaultValue="alex@example.com">
          <option value="">Choose a sample email</option>
          <option>alex@example.com</option><option>sam@example.com</option>
        </select>
      </label>
      <div className="reader-actions">
        <button className="primary">Save changes (demo)</button>
        <button type="button" onClick={cancel}>Cancel</button>
      </div>
      <p role="status">{notice}</p>
    </form>
  );
}

function Account({ navigate, editing, changeView, edit }: Pick<Props, "navigate"> & {
  editing: boolean;
  changeView: (value: boolean) => void;
  edit: React.RefObject<HTMLButtonElement | null>;
}) {
  const id = useId();
  const confirmation = useRef<HTMLDialogElement>(null);
  return (
    <section>
      <div className="reader-person">
        <span aria-hidden="true">AR</span>
        <div><strong>Alex Reed</strong>Reader profile · Demo</div>
      </div>
      <p className="reader-notice">Accounts are unavailable. These sample details cannot be saved.</p>
      {editing ? <SampleForm cancel={() => changeView(false)} /> : (
        <>
          <dl>
            <dt>Display name</dt><dd>Alex Reed</dd>
            <dt>Email address</dt><dd>alex@example.com</dd>
          </dl>
          <button className="primary" ref={edit} onClick={() => changeView(true)}>Edit profile</button>
          <button className="reader-link" onClick={() => navigate("notebook")}>
            <strong>Your notebook</strong>Revisit your latest comic and transcript.
          </button>
          <button className="reader-link" onClick={() => navigate("settings")}>
            <strong>Settings</strong>Appearance, text size and privacy.
          </button>
          <button className="reader-preview" onClick={event => { event.currentTarget.focus(); confirmation.current?.showModal(); }}>Preview sign out</button>
        </>
      )}
      <dialog ref={confirmation} className="reader-confirm" aria-labelledby={id+"-question"} aria-describedby={id+"-reason"}>
        <h2 id={id+"-question"}>Sign out?</h2>
        <p id={id+"-reason"}>Sign out is unavailable. You’re viewing a sample profile. Your conversation will stay open.</p>
        <button disabled>Sign out</button>
        <button onClick={() => confirmation.current?.close()}>Cancel</button>
      </dialog>
    </section>
  );
}

function Settings({ navigate }: Pick<Props, "navigate">) {
  return (
    <section className="reader-settings">
      <h2>Reading &amp; sound</h2>
      <button className="reader-link" onClick={() => navigate("appearance")}>
        <strong>Appearance</strong>Light, dark and system themes, text size and motion.
      </button>
      <h2>Account &amp; privacy</h2>
      <button className="reader-link" onClick={() => navigate("account")}>
        <strong>Account</strong>View the sample profile.
      </button>
      <button className="reader-link" onClick={() => navigate("privacy")}>
        <strong>Privacy policy</strong>What the app stores and where.
      </button>
    </section>
  );
}

/**
 * Privacy policy (#107). Describes only what the app really does: no accounts, no cookies, no analytics.
 * Keep it in step with conversationStorage.ts, preferences.ts and the server's sessionStore.ts.
 */
function Privacy() {
  return (
    <section className="reader-settings reader-privacy">
      <p className="reader-notice">Last updated 13 December 2026.</p>
      <h2>What we collect</h2>
      <ul>
        <li>The replies you pick and the questions you type (up to 200 characters each).</li>
        <li>Nothing else. There are no real accounts: the Account page shows a sample profile, and no name, email or password is ever asked for.</li>
      </ul>
      <h2>Where it is kept</h2>
      <ul>
        <li><strong>On our server:</strong> your conversation’s progress (rapport, topics and where you are) is held in memory only, never in a database or file. It is deleted when the server restarts, or sooner when more than 1,000 conversations are open. To stop people sending too many requests, the server also counts requests from each IP address for one minute.</li>
        <li><strong>In your browser:</strong> the current conversation is saved in this browser’s local storage, so it carries on if you refresh the page. Your theme, text size and motion choices are saved there too. This saved copy stays on your device.</li>
      </ul>
      <h2>What we don’t do</h2>
      <ul>
        <li>No cookies, analytics, adverts or tracking.</li>
        <li>No sharing or selling of anything you type. Nothing is sent to any third party, including AI services: Malcolm’s replies are written in advance by our team.</li>
      </ul>
      <h2>Removing your data</h2>
      <ul>
        <li>Ending a conversation or starting a new one removes the saved conversation from your browser.</li>
        <li>Clearing this site’s data in your browser settings removes everything, including your appearance choices.</li>
        <li>A transcript is only saved to your computer if you choose Download transcript in the Notebook.</li>
      </ul>
      <h2>Terms of use</h2>
      <p>The Major’s Desk is an educational project. Malcolm Wheeler-Nicholson’s replies are a dramatised portrayal based on historical sources, not his own words, and may simplify events. Please don’t type personal information into the chat.</p>
    </section>
  );
}

export function ReaderPage({ view, navigate, display }: Props) {
  const [editing, setEditing] = useState(false);
  const edit = useRef<HTMLButtonElement>(null);
  function changeView(next: boolean) {
    setEditing(next);
    requestAnimationFrame(() => {
      if (next) document.getElementById("reader-title")?.focus();
      else edit.current?.focus();
    });
  }
  const from = window.history.state?.from;
  const previous = isReaderView(from) ? titles[from].toLowerCase() : from;
  return (
    <main className="reader-page interview-shell" data-view={view} aria-labelledby="reader-title"
      onKeyDown={event => {
        if (editing && event.key === "Escape" && !event.currentTarget.querySelector(":popover-open")) changeView(false);
      }}>
      <header><DeskBar display={display} navigate={navigate} view={view} /></header>
      <p className="reader-kicker">Reader preferences</p>
      <h1 id="reader-title" tabIndex={-1}>{editing ? "Edit profile" : titles[view]}</h1>
      <div className="reader-grid">
        <nav aria-label="Reader preferences">
          {Object.entries(titles).map(([key, title]) => key === view
            ? <strong key={key} aria-current="page">{title}</strong>
            : <button key={key} onClick={() => navigate(key as ReaderView)}>{title}</button>)}
        </nav>
        <div>
          {view === "account" && <Account navigate={navigate} editing={editing} changeView={changeView} edit={edit} />}
          {view === "settings" && <Settings navigate={navigate} />}
          {view === "appearance" && <AppearanceSettings preferences={display.preferences}
            saved={display.saved} onChange={display.update} />}
          {view === "privacy" && <Privacy />}
          {!editing && previous && <button className="reader-back" onClick={() => window.history.back()}>
            <span aria-hidden="true">← </span>Back to {previous}
          </button>}
        </div>
      </div>
      <footer className="desk-footer">The Major’s Desk　/　{titles[view]}</footer>
    </main>
  );
}
