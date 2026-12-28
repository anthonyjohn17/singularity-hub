'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { client } from '@/lib/backend';

type Context = { correction: boolean; profile: boolean; page: string; record: string };
const parts = [
  'Name or identity',
  'Current role or company',
  'Career dates or history',
  'Biography',
  'Photo',
  'Links or sources',
  'Quotation or prediction',
  'Other',
];
const hosted = process.env.NEXT_PUBLIC_HUB_APP_URL;

export const feedbackMinimum = 10;
export const feedbackHint = `Use at least ${feedbackMinimum} characters, excluding spaces at either end.`;

// Count Unicode code points as Postgres does, before adding links or contextual labels.
export function feedbackDetail(form: FormData) {
  const text = String(form.get('message') || '').trim();
  return Array.from(text).length >= feedbackMinimum ? text : '';
}

export function ReaderFeedback({ route }: { route: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [context, show] = useState<Context | null>(null);
  const [busy, sending] = useState(false);
  const [sent, finish] = useState(false);
  const [status, notify] = useState('');
  const home = route === 'Home';
  useEffect(() => {
    function open(e: MouseEvent) {
      const control = e.target instanceof Element ? e.target.closest('[data-reader-note]') : null;
      if (!control) return;
      e.preventDefault();
      const correction = control.getAttribute('data-reader-note') === 'correction';
      const record =
        control.closest('[data-entry]')?.getAttribute('data-entry') ||
        control.getAttribute('data-record') ||
        '';
      const name = route.split('?')[0];
      const page = ['Account', 'Studio', 'Request', 'Search', 'Explore', 'Feedback'].includes(name)
        ? name
        : route;
      if (hosted) {
        location.assign(
          hosted +
            '/#Feedback?' +
            new URLSearchParams({
              kind: correction ? 'correction' : 'suggestion',
              record: ('#' + page + ' ' + record).trim().slice(0, 500),
            }),
        );
        return;
      }
      show({
        correction,
        profile: correction && name === 'Person' && !!control.closest('.edHero') && !record,
        page,
        record,
      });
      finish(false);
      notify('');
    }
    document.addEventListener('click', open);
    return () => document.removeEventListener('click', open);
  }, [route]);
  useEffect(() => {
    if (!context) return;
    const el = dialog.current;
    el?.showModal();
    el?.querySelector<HTMLElement>('select, textarea')?.focus();
  }, [context]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!context || busy) return;
    const form = new FormData(event.currentTarget);
    const detail = feedbackDetail(form);
    const source = String(form.get('source') || '').trim();
    if (!detail) return notify(feedbackHint);
    if (source && !/^https?:\/\//i.test(source))
      return notify('Use a link starting with https:// or http://.');
    const message = [context.profile && 'Profile field · ' + form.get('part'), detail, source]
      .filter(Boolean)
      .join('\n');
    sending(true);
    notify('Sending…');
    try {
      if (!client) throw Error();
      const { error } = await client.from('hub_feedback').insert({
        kind: context.correction ? 'correction' : 'suggestion',
        message,
        record: ('#' + context.page + ' ' + context.record).trim().slice(0, 500),
      });
      if (error) throw error;
      finish(true);
      notify('Thank you. Your message has been submitted for review.');
    } catch {
      notify('We couldn’t save your message. Please try again.');
    } finally {
      sending(false);
    }
  }
  let label = context?.page || '';
  try {
    label = decodeURIComponent(label.replaceAll('+', ' '));
  } catch {
    /* Retain malformed links as text. */
  }
  label = label.replace(/\?(person|id|v|i)=|&section=/g, ' · ');
  return (
    <>
      <div id="readerFeedback">
        <section className={home ? 'feedbackHome' : 'feedbackFoot'} aria-label="Reader feedback">
          {home && <h2>Help improve Singularity Hub</h2>}
          <button type="button" data-reader-note="suggestion">
            Suggest an improvement
          </button>
          <button type="button" className="reportLink" data-reader-note="correction">
            Report an inaccuracy
          </button>
        </section>
      </div>
      {context && (
        <dialog id="feedbackDialog" ref={dialog} aria-labelledby="feedbackTitle" onClose={() => show(null)}>
          <button
            type="button"
            className="closeFeedback"
            aria-label="Close feedback"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <h2 id="feedbackTitle">
            {context.profile
              ? 'Suggest a correction'
              : context.correction
                ? 'Report an inaccuracy'
                : 'Suggest an improvement'}
          </h2>
          <form onSubmit={submit}>
            <p id="attachedPage">Attached page · {label}</p>
            {!sent && (
              <>
                {context.profile && (
                  <label>
                    Which part of the profile?
                    <select name="part" required defaultValue="">
                      <option value="">Choose a field</option>
                      {parts.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  {context.correction ? 'What should we correct?' : 'What could we improve?'}
                  <textarea
                    name="message"
                    rows={5}
                    required
                    minLength={feedbackMinimum}
                    maxLength={context.profile ? 1700 : 2000}
                    aria-describedby="reader-message-hint"
                  />
                </label>
                <small id="reader-message-hint">{feedbackHint}</small>
                {context.correction && (
                  <label>
                    Source link (optional)
                    <input type="url" name="source" placeholder="https://" maxLength={500} />
                  </label>
                )}
                <small>
                  Only the Hub team will see your message. Leave out personal details and private links. Use
                  Contact us if you need a reply.
                </small>
              </>
            )}
            <p role="status">{status}</p>
            {sent ? (
              <button type="button" onClick={() => dialog.current?.close()}>
                Done
              </button>
            ) : (
              <button type="submit" disabled={busy}>
                Send {context.correction ? 'correction' : 'suggestion'}
              </button>
            )}
          </form>
        </dialog>
      )}
    </>
  );
}
