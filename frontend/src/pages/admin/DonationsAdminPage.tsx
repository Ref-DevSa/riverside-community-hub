import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { errorMessage, formatDateTime } from '../../lib/format';
import { EmptyState, ErrorMessage, Loading } from '../../components/States';
import { Pagination } from '../../components/Pagination';
import type { DonationRecord, PagedResponse } from '../../types';
import { Card, secondaryButton, Table } from '../../components/ui';

const LIMIT = 20;
const rand = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' });

export function DonationsAdminPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PagedResponse<DonationRecord> | null>(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setResult(await api.donations(page, LIMIT));
    } catch (e) {
      setError(errorMessage(e, 'Could not load donations'));
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function exportCsv() {
    setExporting(true);
    setError('');
    try {
      await api.downloadDonationsCsv();
    } catch (e) {
      setError(errorMessage(e, 'Could not export donations'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <Card
      title="Donations"
      actions={
        <button type="button" onClick={exportCsv} disabled={exporting || result?.total === 0} className={secondaryButton}>
          {exporting ? 'Preparing…' : 'Download CSV'}
        </button>
      }
    >
      <div className="space-y-4">
        {error && <ErrorMessage message={error} onRetry={load} />}
        {!result && !error && <Loading label="Loading donations…" />}
        {result && result.data.length === 0 && <EmptyState>No donations yet.</EmptyState>}
        {result && result.data.length > 0 && (
          <>
            <p className="text-sm text-ink-muted">{result.total} donations, newest first. The CSV contains all of them.</p>
            <Table caption="Donations" head={['Date', 'Donor', 'Campaign', 'Amount', 'Monthly pledge']}>
              {result.data.map((donation) => (
                <tr key={donation.id}>
                  <td className="py-3 pr-4">{formatDateTime(donation.created_at)}</td>
                  <td className="py-3 pr-4">{donation.donor_id ? donation.profiles?.full_name || 'Member' : 'Guest donor'}</td>
                  <td className="py-3 pr-4">{donation.campaigns?.title ?? '—'}</td>
                  <td className="py-3 pr-4 tabular-nums">{rand.format(donation.amount)}</td>
                  <td className="py-3 pr-4">{donation.recurring_pledge ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} limit={LIMIT} total={result.total} onPageChange={setPage} label="Donation pages" />
          </>
        )}
      </div>
    </Card>
  );
}
