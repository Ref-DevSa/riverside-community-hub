import { useState } from 'react';
import { api } from '../lib/api';
import { checkFile, DOCUMENT_UPLOAD, openPrivateFile } from '../lib/files';
import { errorMessage, formatDate } from '../lib/format';
import type { Profile } from '../types';
import { FileButton } from './FileButton';
import { secondaryButton } from './ui';

/** Member's own ID document: private, visible only to them and Riverside staff. */
export function IdDocumentCard({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const onFile = Boolean(profile.id_document_path);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e, 'Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  function upload(file: File) {
    const problem = checkFile(file, DOCUMENT_UPLOAD);
    if (problem) return setError(problem);
    run(async () => {
      onChange((await api.uploadIdDocument(file)).data);
      setNotice('Your ID document has been uploaded.');
    });
  }

  function remove() {
    if (!window.confirm('Remove your ID document from Riverside?')) return;
    run(async () => {
      onChange((await api.removeIdDocument()).data);
      setNotice('Your ID document has been removed.');
    });
  }

  return (
    <section aria-labelledby="id-doc-heading" className="rounded-3xl border border-line bg-surface p-6 shadow-card">
      <h2 id="id-doc-heading" className="font-display text-2xl font-semibold">
        ID document
      </h2>
      <p className="mt-2 max-w-2xl text-ink-muted">
        Upload a copy of your ID so staff can confirm your membership at the front desk. Only you and Riverside staff can open it.
      </p>

      <p className="mt-4 font-semibold">
        {onFile && profile.id_document_uploaded_at
          ? `On file since ${formatDate(profile.id_document_uploaded_at)}`
          : 'No ID document uploaded yet'}
      </p>

      <div className="mt-4 flex flex-wrap items-start gap-3">
        <FileButton
          label={onFile ? 'Replace ID document' : 'Upload ID document'}
          accept={DOCUMENT_UPLOAD.types.join(',')}
          hint={DOCUMENT_UPLOAD.label}
          disabled={busy}
          onFile={upload}
        />
        {onFile && (
          <>
            <button type="button" disabled={busy} className={secondaryButton} onClick={() => run(() => openPrivateFile(api.idDocumentLink))}>
              View
            </button>
            <button type="button" disabled={busy} className={secondaryButton} onClick={remove}>
              Remove
            </button>
          </>
        )}
      </div>

      <div aria-live="polite" className="mt-3">
        {busy && <p className="text-ink-muted">Working…</p>}
        {notice && <p className="animate-pop rounded-2xl bg-success-soft p-3 text-success-ink">{notice}</p>}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-danger-ink">
          {error}
        </p>
      )}
    </section>
  );
}
