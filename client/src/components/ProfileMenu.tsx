import { useLayoutEffect, useId, useRef, useState, type ReactNode } from "react";
import "./ProfileMenu.css";

interface Props {
  scheme: "light" | "dark";
  size: number;
  controls: ReactNode;
  onSettings: () => void;
  onNotebook: (trigger: HTMLButtonElement) => void;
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

export function ProfileMenu({ scheme, size, controls, onNotebook, onSettings }: Props) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const account = useRef<HTMLDialogElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const edit = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState(false);

  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    if (visible) {
      account.current?.showModal();
      title.current?.focus();
    }
  }, [visible]);

  function open() {
    menu.current?.hidePopover();
    trigger.current?.focus();
    setVisible(true);
  }
  function close() {
    account.current?.close();
    setVisible(false);
    setEditing(false);
    trigger.current?.focus();
  }
  function changeView(next: boolean) {
    setEditing(next);
    requestAnimationFrame(() => {
      if (next) title.current?.focus();
      else edit.current?.focus();
    });
  }
  function notebook() {
    close();
    if (trigger.current) onNotebook(trigger.current);
  }

  return (
    <>
      <button className="reader-trigger" ref={trigger} popoverTarget={id} aria-label="Profile menu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="7" r="4" /><path d="M3 22a9 9 0 0 1 18 0" />
        </svg>
      </button>
      <div popover="auto" id={id} className="reader-menu" ref={menu}>
        <button onClick={open}>Account</button>
        <small>Reader profile · Demo</small>
        <button onClick={() => { menu.current?.hidePopover(); onSettings(); }}>Settings</button>
      </div>
      {visible && <dialog className="reader-page interview-shell" ref={account} aria-labelledby={id+"-title"}
        style={{ colorScheme: scheme, fontSize: size+"em" }}
        onCancel={event => {
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          if (editing) changeView(false);
          else close();
        }}>
        <div className="desk-bar">
          <span className="desk-brand"><b aria-hidden="true">W</b> The Major’s Desk</span>
          <div className="desk-tools">
            <button onClick={notebook}>Notebook</button>
            {controls}
            <button onClick={close}>Close account</button>
          </div>
        </div>
        <p className="reader-kicker">Reader preferences</p>
        <h2 id={id+"-title"} tabIndex={-1} ref={title}>{editing ? "Edit profile" : "Account"}</h2>
        <div className="reader-grid">
          <aside>
            <strong>Account</strong>
            <span>Settings</span><span>Appearance</span><span>Privacy policy</span>
            <small>Use the controls above for appearance. Other preferences are unavailable.</small>
          </aside>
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
                <button className="reader-link" onClick={notebook}>
                  <strong>Your notebook</strong>Revisit your latest comic and transcript.
                </button>
                <div className="reader-link"><strong>Settings · Unavailable</strong>Appearance, text size and privacy.</div>
                <button className="reader-preview" onClick={event => { event.currentTarget.focus(); confirmation.current?.showModal(); }}>Preview sign out</button>
              </>
            )}
          </section>
        </div>
        <footer className="desk-footer">The Major’s Desk　/　Reader account</footer>
        <dialog ref={confirmation} className="reader-confirm" aria-labelledby={id+"-question"} aria-describedby={id+"-reason"}>
          <h2 id={id+"-question"}>Sign out?</h2>
          <p id={id+"-reason"}>Sign out is unavailable. You’re viewing a sample profile. Your conversation will stay open.</p>
          <button disabled>Sign out</button>
          <button onClick={() => confirmation.current?.close()}>Cancel</button>
        </dialog>
      </dialog>}
    </>
  );
}
