import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { openPrivateFile } from '../../lib/files';
import { errorMessage, formatDate } from '../../lib/format';
import { EmptyState, ErrorMessage, Loading } from '../../components/States';
import { Pagination } from '../../components/Pagination';
import { MembershipStatusBadge } from '../../components/MembershipStatusBadge';
import type { AppRole, MemberListItem, MembershipStatus, MembershipTier, PagedResponse } from '../../types';
import { useAdminProfile } from './AdminLayout';
import { Card, Field, inputClass, Notice, primaryButton, secondaryButton, Table } from '../../components/ui';

const LIMIT = 15;
const TIERS: MembershipTier[] = ['free', 'standard', 'family'];
const ROLES: AppRole[] = ['member', 'staff', 'admin'];
const STATUSES: { value: MembershipStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'expiring_soon', label: 'Expiring soon' },
  { value: 'expired', label: 'Expired' }
];
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function MembersAdminPage() {
  const me = useAdminProfile();
  const isAdmin = me.role === 'admin';
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [result, setResult] = useState<PagedResponse<MemberListItem> | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filters = {
    search: params.get('search') ?? '',
    tier: (params.get('tier') ?? '') as MembershipTier | '',
    status: (params.get('status') ?? '') as MembershipStatus | '',
    role: (params.get('role') ?? '') as AppRole | '',
    page: Number(params.get('page')) || 1
  };
  const key = params.toString();

  const load = useCallback(async () => {
    setError('');
    try {
      setResult(
        await api.members({
          search: filters.search || undefined,
          tier: filters.tier || undefined,
          status: filters.status || undefined,
          role: filters.role || undefined,
          page: filters.page,
          limit: LIMIT
        })
      );
    } catch (e) {
      setError(errorMessage(e, 'Could not load members'));
    }
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  function setFilter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setFilter('search', search.trim());
  }

  async function onSaved(message: string) {
    await load();
    setOpenId(null);
    setNotice(message);
  }

  return (
    <Card title="Member directory">
      <form onSubmit={submitSearch} role="search" className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <Field label="Search by name or email">
          <span className="flex gap-2">
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} className={inputClass} />
            <button type="submit" className={secondaryButton}>
              Search
            </button>
          </span>
        </Field>
        <Field label="Membership">
          <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={inputClass}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tier">
          <select value={filters.tier} onChange={(e) => setFilter('tier', e.target.value)} className={inputClass}>
            <option value="">All</option>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {capitalise(t)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Role">
          <select value={filters.role} onChange={(e) => setFilter('role', e.target.value)} className={inputClass}>
            <option value="">All</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {capitalise(r)}
              </option>
            ))}
          </select>
        </Field>
      </form>

      <div className="mt-4 space-y-4">
        <Notice message={notice} />
        {error && <ErrorMessage message={error} onRetry={load} />}
        {!result && !error && <Loading label="Loading members…" />}
        {result && result.data.length === 0 && <EmptyState>No members match these filters.</EmptyState>}
        {result && result.data.length > 0 && (
          <>
            <p className="text-sm text-ink-muted" aria-live="polite">
              {result.total} {result.total === 1 ? 'person' : 'people'}
            </p>
            <Table caption="Members" head={['Name', 'Contact', 'Role', 'Tier', 'Membership', 'ID document', ...(isAdmin ? ['Manage'] : [])]}>
              {result.data.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  isAdmin={isAdmin}
                  isSelf={member.id === me.id}
                  open={openId === member.id}
                  onToggle={() => setOpenId(openId === member.id ? null : member.id)}
                  onSaved={onSaved}
                  onError={setError}
                />
              ))}
            </Table>
            <Pagination
              page={filters.page}
              limit={LIMIT}
              total={result.total}
              onPageChange={(p) => setFilter('page', String(p))}
              label="Member pages"
            />
          </>
        )}
      </div>
    </Card>
  );
}

function MemberRow({
  member,
  isAdmin,
  isSelf,
  open,
  onToggle,
  onSaved,
  onError
}: {
  member: MemberListItem;
  isAdmin: boolean;
  isSelf: boolean;
  open: boolean;
  onToggle: () => void;
  onSaved: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const panelId = `manage-${member.id}`;
  return (
    <>
      <tr className="align-top">
        <td className="py-3 pr-4">
          <p className="font-semibold">{member.full_name || 'No name'}</p>
          <p className="text-ink-muted">Joined {formatDate(member.joined_at)}</p>
        </td>
        <td className="py-3 pr-4">
          <p>{member.contact_email}</p>
          <p className="text-ink-muted">{member.phone || 'No phone'}</p>
        </td>
        <td className="py-3 pr-4">{capitalise(member.role)}</td>
        <td className="py-3 pr-4">{capitalise(member.membership_tier)}</td>
        <td className="py-3 pr-4">
          <MembershipStatusBadge status={member.membership_status} />
          <p className="mt-1 text-ink-muted">Until {formatDate(member.membership_expires_at)}</p>
        </td>
        <td className="py-3 pr-4">
          {member.id_document_uploaded_at ? (
            <>
              <button
                type="button"
                className={secondaryButton}
                onClick={() =>
                  openPrivateFile(() => api.memberIdDocumentLink(member.id)).catch((e) => onError(errorMessage(e, 'Could not open the ID document')))
                }
              >
                View<span className="sr-only"> ID document for {member.full_name || 'this member'}</span>
              </button>
              <p className="mt-1 text-ink-muted">Added {formatDate(member.id_document_uploaded_at)}</p>
            </>
          ) : (
            <span className="text-ink-muted">Not uploaded</span>
          )}
        </td>
        {isAdmin && (
          <td className="py-3">
            <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle} className={secondaryButton}>
              {open ? 'Close' : 'Manage'}
            </button>
          </td>
        )}
      </tr>
      {isAdmin && open && (
        <tr id={panelId}>
          <td colSpan={7} className="bg-surface-muted p-4">
            <div className="grid gap-6 md:grid-cols-2">
              <RenewForm member={member} onSaved={onSaved} />
              <RoleForm member={member} isSelf={isSelf} onSaved={onSaved} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function RenewForm({ member, onSaved }: { member: MemberListItem; onSaved: (message: string) => Promise<void> }) {
  const [tier, setTier] = useState<MembershipTier>(member.membership_tier);
  const [months, setMonths] = useState(12);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.renewMembership(member.id, { tier, months });
      await onSaved(`${member.full_name}'s ${capitalise(data.membership_tier)} membership now runs until ${formatDate(data.membership_expires_at)}.`);
    } catch (e) {
      setError(errorMessage(e, 'Could not renew the membership'));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3" aria-label={`Renew membership for ${member.full_name}`}>
      <h3 className="font-bold">Renew membership</h3>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tier">
          <select value={tier} onChange={(e) => setTier(e.target.value as MembershipTier)} className={inputClass}>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {capitalise(t)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Months">
          <input type="number" min={1} max={36} required value={months} onChange={(e) => setMonths(Number(e.target.value))} className={inputClass} />
        </Field>
      </div>
      <p className="text-xs text-ink-muted">Extends from the current expiry date, or from today if it has lapsed.</p>
      {error && <p role="alert" className="text-sm text-danger-ink">{error}</p>}
      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? 'Renewing…' : 'Renew'}
      </button>
    </form>
  );
}

function RoleForm({ member, isSelf, onSaved }: { member: MemberListItem; isSelf: boolean; onSaved: (message: string) => Promise<void> }) {
  const [role, setRole] = useState<AppRole>(member.role);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (role === 'admin' && !window.confirm(`Give ${member.full_name} full admin access, including donations and staff accounts?`)) return;
    setSaving(true);
    setError('');
    try {
      await api.updateRole(member.id, role);
      await onSaved(`${member.full_name} is now ${role === 'admin' ? 'an admin' : role === 'staff' ? 'staff' : 'a member'}.`);
    } catch (e) {
      setError(errorMessage(e, 'Could not change the role'));
      setSaving(false);
    }
  }

  if (isSelf) {
    return (
      <div>
        <h3 className="font-bold">Access</h3>
        <p className="mt-2 text-sm text-ink-muted">You cannot change your own role. Ask another admin.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3" aria-label={`Change access for ${member.full_name}`}>
      <h3 className="font-bold">Access</h3>
      <Field label="Role" hint="Staff manage bookings, members and inventory. Admins also see donations and manage staff.">
        <select value={role} onChange={(e) => setRole(e.target.value as AppRole)} className={inputClass}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {capitalise(r)}
            </option>
          ))}
        </select>
      </Field>
      {error && <p role="alert" className="text-sm text-danger-ink">{error}</p>}
      <button type="submit" disabled={saving || role === member.role} className={primaryButton}>
        {saving ? 'Saving…' : 'Save role'}
      </button>
    </form>
  );
}
