import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { checkFile, IMAGE_UPLOAD } from '../../lib/files';
import { errorMessage } from '../../lib/format';
import { FileButton } from '../../components/FileButton';
import { EmptyState, ErrorMessage, Loading } from '../../components/States';
import type { Programme } from '../../types';
import { ActiveBadge, Card, Field, inputClass, Notice, primaryButton, secondaryButton } from '../../components/ui';

interface Draft {
  title: string;
  schedule: string;
  description: string;
}
const EMPTY: Draft = { title: '', schedule: '', description: '' };

export function ProgrammesAdminPage() {
  const [programmes, setProgrammes] = useState<Programme[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [uploadingId, setUploadingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setProgrammes((await api.programmes({ all: true })).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load programmes'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Reload first so the confirmation never describes a list that has not caught up yet.
  async function saved(message: string) {
    await load();
    setEditingId(null);
    setNotice(message);
  }

  async function toggleActive(programme: Programme) {
    setError('');
    try {
      await api.updateProgramme(programme.id, { active: !programme.active });
      await saved(`${programme.title} is now ${programme.active ? 'hidden from' : 'shown on'} the public site.`);
    } catch (e) {
      setError(errorMessage(e, 'Could not update the programme'));
    }
  }

  async function changeImage(programme: Programme, file: File | null) {
    setError('');
    setNotice('');
    if (file) {
      const problem = checkFile(file, IMAGE_UPLOAD);
      if (problem) return setError(problem);
    } else if (!window.confirm(`Remove the image from ${programme.title}?`)) return;

    setUploadingId(programme.id);
    try {
      if (file) await api.uploadProgrammeImage(programme.id, file);
      else await api.removeProgrammeImage(programme.id);
      await saved(file ? `New image saved for ${programme.title}.` : `Image removed from ${programme.title}.`);
    } catch (e) {
      setError(errorMessage(e, 'Could not update the image'));
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <Card title="Programmes">
        <p className="text-sm text-ink-muted">Active programmes are listed on the public home page.</p>
        <div className="mt-4 space-y-4">
          <Notice message={notice} />
          {error && <ErrorMessage message={error} onRetry={load} />}
          {!programmes && !error && <Loading label="Loading programmes…" />}
          {programmes && programmes.length === 0 && <EmptyState>No programmes yet. Add the first one below.</EmptyState>}
          {programmes && programmes.length > 0 && (
            <ul className="divide-y divide-line">
              {programmes.map((programme) => (
                <li key={programme.id} className="py-4">
                  {editingId === programme.id ? (
                    <ProgrammeForm
                      initial={programme}
                      submitLabel="Save changes"
                      onCancel={() => setEditingId(null)}
                      onSubmit={async (draft) => {
                        await api.updateProgramme(programme.id, draft);
                        await saved(`${draft.title} updated.`);
                      }}
                    />
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {programme.image_url ? (
                        <img src={programme.image_url} alt={`Current image for ${programme.title}`} className="h-20 w-32 rounded-2xl border border-line object-cover" />
                      ) : (
                        <span className="flex h-20 w-32 items-center justify-center rounded-2xl border border-dashed border-line-strong text-xs text-ink-muted">No image</span>
                      )}
                      <div className="max-w-2xl flex-1">
                        <h3 className="font-semibold">
                          {programme.title} <ActiveBadge active={programme.active} />
                        </h3>
                        {programme.schedule && <p className="text-sm text-ink-muted">{programme.schedule}</p>}
                        {programme.description && <p className="mt-1 text-sm text-ink-muted">{programme.description}</p>}
                      </div>
                      <div className="flex flex-wrap items-start gap-2">
                        <FileButton
                          label={uploadingId === programme.id ? 'Uploading…' : programme.image_url ? 'Replace image' : 'Add image'}
                          accept={IMAGE_UPLOAD.types.join(',')}
                          hint={IMAGE_UPLOAD.label}
                          disabled={uploadingId !== null}
                          onFile={(file) => changeImage(programme, file)}
                        />
                        {programme.image_url && (
                          <button type="button" disabled={uploadingId !== null} onClick={() => changeImage(programme, null)} className={secondaryButton}>
                            Remove image<span className="sr-only"> from {programme.title}</span>
                          </button>
                        )}
                        <button type="button" onClick={() => setEditingId(programme.id)} className={secondaryButton}>
                          Edit<span className="sr-only"> {programme.title}</span>
                        </button>
                        <button type="button" onClick={() => toggleActive(programme)} className={secondaryButton}>
                          {programme.active ? 'Hide' : 'Show'}
                          <span className="sr-only"> {programme.title}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card title="Add a programme">
        <ProgrammeForm
          key={notice}
          initial={EMPTY}
          submitLabel="Add programme"
          onSubmit={async (draft) => {
            await api.createProgramme(draft);
            await saved(`${draft.title} added to the public site.`);
          }}
        />
      </Card>
    </div>
  );
}

function ProgrammeForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel
}: {
  initial: Draft;
  submitLabel: string;
  onSubmit: (draft: Draft) => Promise<void>;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<Draft>({ title: initial.title, schedule: initial.schedule, description: initial.description });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ title: draft.title.trim(), schedule: draft.schedule.trim(), description: draft.description.trim() });
    } catch (e) {
      setError(errorMessage(e, 'Could not save'));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Title">
          <input required minLength={2} maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Schedule" hint="For example: Mon–Thu, 14:30–16:30">
          <input maxLength={120} value={draft.schedule} onChange={(e) => setDraft({ ...draft, schedule: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <Field label="Description">
        <textarea rows={2} maxLength={1000} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={inputClass} />
      </Field>
      {error && <p role="alert" className="text-sm text-danger-ink">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
