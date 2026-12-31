import { useState } from 'react';
import { api } from '../../lib/api.js';
import { rupees, dateTime } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Avatar, Badge, Chips, DataTable, Page, SearchBox } from '../../components/ui.jsx';
import ReceiptModal from '../../components/Receipt.jsx';
import ReturnModal from './ReturnModal.jsx';

export default function Bills({ me }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [bills, reload] = useData('/bills?search=' + encodeURIComponent(search));
  const [viewing, setViewing] = useState(null);
  const [returning, setReturning] = useState(null);
  const [returnMode, setReturnMode] = useState('return');
  const canReturn = ['owner', 'manager'].includes(me.user.role);
  const open = (id, setter) => run(async () => setter(await api('/bills/' + id)));
  const rows = bills.filter((b) => !status || b.status === status);

  return (
    <Page
      title="Bills and returns"
      subtitle={`${rows.length} bills, latest first`}
      actions={<SearchBox value={search} onChange={setSearch} placeholder="Invoice, customer or mobile" />}
    >
      <Chips
        label="Status"
        value={status}
        onChange={setStatus}
        options={[
          ['', 'All'],
          ['paid', 'Paid'],
          ['part returned', 'Part returned'],
          ['returned', 'Returned'],
        ]}
      />
      <DataTable
        rows={rows}
        columns={[
          { label: 'Invoice', render: (r) => <b>{r.invoice_no}</b> },
          { label: 'Date and time', render: (r) => dateTime(r.at) },
          {
            label: 'Customer',
            render: (r) => (
              <span className="person">
                <Avatar name={r.customer || 'W'} />
                {r.customer || 'Walk-in'}
              </span>
            ),
          },
          { label: 'Salesman', render: (r) => r.salesman || 'None' },
          { label: 'Cashier', key: 'cashier' },
          { label: 'Total', num: true, render: (r) => rupees(r.total) },
          { label: 'Status', render: (r) => <Badge tone={r.status === 'paid' ? 'good' : 'warn'}>{r.status}</Badge> },
          {
            label: '',
            render: (r) => (
              <div className="row nowrap">
                <button onClick={() => open(r.id, setViewing)}>View</button>
                {canReturn && r.status !== 'returned' && (
                  <>
                    <button
                      className="gold"
                      onClick={() => {
                        setReturnMode('exchange');
                        open(r.id, setReturning);
                      }}
                    >
                      Exchange
                    </button>
                    <button
                      onClick={() => {
                        setReturnMode('return');
                        open(r.id, setReturning);
                      }}
                    >
                      Return
                    </button>
                  </>
                )}
              </div>
            ),
          },
        ]}
      />
      {viewing && <ReceiptModal shop={me.shop} bill={viewing} onClose={() => setViewing(null)} />}
      {returning && <ReturnModal bill={returning} mode={returnMode} onClose={() => setReturning(null)} onDone={reload} />}
    </Page>
  );
}
