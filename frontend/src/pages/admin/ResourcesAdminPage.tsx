import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { errorMessage } from '../../lib/format';
import { EmptyState, ErrorMessage, Loading } from '../../components/States';
import type { Resource, ResourceType } from '../../types';
import { ActiveBadge, Card, Field, inputClass, Notice, primaryButton, secondaryButton, Table } from '../../components/ui';

interface Draft {
  name: string;
  type: ResourceType;
  capacity: number;
  description: string;
}
const EMPTY: Draft = { name: '', type: 'room', capacity: 10, description: '' };

export function ResourcesAdminPage() {
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setResources((await api.resources({ all: true })).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load rooms and equipment'));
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

  async function toggleActive(resource: Resource) {
    if (resource.active && !window.confirm(`Take ${resource.name} out of use? Members will no longer be able to book it. Existing bookings are kept.`)) {
      return;
    }
    setError('');
    try {
      await api.updateResource(resource.id, { active: !resource.active });
      await saved(`${resource.name} is now ${resource.active ? 'inactive' : 'bookable again'}.`);
    } catch (e) {
      setError(errorMessage(e, 'Could not update the resource'));
    }
  }

  return (
    <div className="space-y-8">
      <Card title="Rooms and equipment">
        <div className="space-y-4">
          <Notice message={notice} />
          {error && <ErrorMessage message={error} onRetry={load} />}
          {!resources && !error && <Loading label="Loading rooms and equipment…" />}
          {resources && resources.length === 0 && <EmptyState>No rooms or equipment yet. Add the first one below.</EmptyState>}
          {resources && resources.length > 0 && (
            <Table caption="Rooms and equipment" head={['Name', 'Type', 'Capacity', 'Status', 'Actions']}>
              {resources.map((resource) =>
                editingId === resource.id ? (
                  <tr key={resource.id}>
                    <td colSpan={5} className="bg-surface-muted p-4">
                      <ResourceForm
                        initial={resource}
                        submitLabel="Save changes"
                        onCancel={() => setEditingId(null)}
                        onSubmit={async (draft) => {
                          await api.updateResource(resource.id, {
                            name: draft.name,
                            capacity: draft.capacity,
                            description: draft.description
                          });
                          await saved(`${draft.name} updated.`);
                        }}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={resource.id} className="align-top">
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{resource.name}</p>
                      <p className="max-w-md text-ink-muted">{resource.description}</p>
                    </td>
                    <td className="py-3 pr-4 capitalize">{resource.type}</td>
                    <td className="py-3 pr-4 tabular-nums">{resource.capacity}</td>
                    <td className="py-3 pr-4">
                      <ActiveBadge active={resource.active} />
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditingId(resource.id)} className={secondaryButton} aria-label={`Edit ${resource.name}`}>
                          Edit
                        </button>
                        <button type="button" onClick={() => toggleActive(resource)} className={secondaryButton}>
                          {resource.active ? 'Deactivate' : 'Activate'}
                          <span className="sr-only"> {resource.name}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </Table>
          )}
        </div>
      </Card>

      <Card title="Add a room or equipment">
        <ResourceForm
          key={notice}
          initial={EMPTY}
          withType
          submitLabel="Add"
          onSubmit={async (draft) => {
            await api.createResource(draft);
            await saved(`${draft.name} added. Members can book it now.`);
          }}
        />
      </Card>
    </div>
  );
}

function ResourceForm({
  initial,
  withType = false,
  submitLabel,
  onSubmit,
  onCancel
}: {
  initial: Draft;
  withType?: boolean;
  submitLabel: string;
  onSubmit: (draft: Draft) => Promise<void>;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<Draft>({
    name: initial.name,
    type: initial.type,
    capacity: initial.capacity,
    description: initial.description
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ ...draft, name: draft.name.trim(), description: draft.description.trim() });
    } catch (e) {
      setError(errorMessage(e, 'Could not save'));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className={`grid gap-3 ${withType ? 'md:grid-cols-[2fr_1fr_1fr]' : 'md:grid-cols-[2fr_1fr]'}`}>
        <Field label="Name">
          <input required minLength={2} maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputClass} />
        </Field>
        {withType && (
          <Field label="Type">
            <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as ResourceType })} className={inputClass}>
              <option value="room">Room</option>
              <option value="equipment">Equipment</option>
            </select>
          </Field>
        )}
        <Field label="Capacity" hint="People for a room, units for equipment.">
          <input
            type="number"
            required
            min={1}
            max={1000}
            value={draft.capacity}
            onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })}
            className={inputClass}
          />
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
