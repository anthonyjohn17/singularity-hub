'use client';

import { useState, type ReactNode } from 'react';

export function useShareLink(href: string) {
  const [status, setStatus] = useState('');
  const absolute = () => new URL(href, window.location.href).toString();
  async function copy(value?: string) {
    try {
      await navigator.clipboard.writeText(value || absolute());
      setStatus(value ? 'Text copied' : 'Link copied');
    } catch {
      setStatus('Clipboard unavailable. ' + (value || absolute()));
    }
  }
  async function share(title: string) {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title, url: absolute() });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copy();
    }
  }
  return { copy, share, status, setStatus, absolute };
}
export function download(blob: Blob, name: string) {
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(blob);
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

export interface FolioProps {
  label: string;
  href: string;
  name: string;
  source: string;
  url: string;
  body: string;
  title: string;
  embedded?: boolean;
  before?: ReactNode;
  shareLabel?: string;
}

export function Folio({
  label,
  href,
  name,
  source,
  url,
  body,
  title,
  embedded = false,
  before,
  shareLabel = 'Share on X',
}: FolioProps) {
  const { status, setStatus, absolute, copy } = useShareLink(href);
  const text = name + ' · ' + title + '\n\n' + body + '\n\n' + url;
  async function image(copyImage: boolean) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;
    canvas.width = 1200;
    const lines: string[] = [];
    let current = '';
    context.font = '40px Georgia';
    for (const word of body.split(/\s+/)) {
      const next = current ? current + ' ' + word : word;
      if (current && context.measureText(next).width > 1030) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    lines.push(current);
    canvas.height = 355 + lines.length * 55;
    context.fillStyle = '#faf8f4';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#2b2926';
    context.font = 'bold 25px Arial';
    context.fillText('SINGULARITY HUB   /   ' + label.toUpperCase(), 80, 74, 1040);
    context.font = 'bold 56px Georgia';
    context.fillText(title, 80, 165, 1040);
    context.font = '40px Georgia';
    lines.forEach((line, i) => context.fillText(line, 80, 255 + i * 55, 1040));
    context.font = '28px Arial';
    context.fillText([name, source].filter(Boolean).join('  ·  '), 80, canvas.height - 65, 1040);
    canvas.toBlob(async (blob) => {
      if (!blob) return setStatus('Could not create image.');
      if (copyImage) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          return setStatus('Image copied');
        } catch {
          setStatus('Clipboard unavailable. Image downloaded.');
        }
      }
      download(
        blob,
        'singularity-hub-' +
          title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .slice(0, 55) +
          '.png',
      );
    }, 'image/png');
  }
  const actions = (
    <div className="actions">
      {before}
      <button
        className="xpost"
        aria-label="Post on X"
        onClick={() =>
          window.open(
            'https://x.com/intent/post?' + new URLSearchParams({ text: title, url: absolute() }),
            '_blank',
            'noopener,noreferrer',
          )
        }
      >
        {shareLabel}
      </button>
      <button className="grab" onClick={() => image(true)}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
          <path d="M3 13V4a1 1 0 0 1 1-1h9" />
        </svg>
        Copy screenshot
      </button>
      <details>
        <summary>Share options</summary>
        <button onClick={() => image(false)}>Save image</button>
        <button onClick={() => copy()}>Copy link</button>
        <button onClick={() => copy(text)}>Copy text</button>
      </details>
      <output role="status">{status}</output>
    </div>
  );
  return embedded ? actions : <div className="folio pointActions">{actions}</div>;
}
