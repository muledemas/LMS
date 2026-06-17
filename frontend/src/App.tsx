import { useState } from 'react';
import { LeaveRequestForm } from './components/LeaveRequestForm/LeaveRequestForm';
import { LeaveRequestList } from './components/LeaveRequestList/LeaveRequestList';
import { BalanceSummary } from './components/BalanceSummary/BalanceSummary';
import { TeamCalendar } from './components/TeamCalendar/TeamCalendar';
import { ManagerApprovalView } from './components/ManagerApprovalView/ManagerApprovalView';
import { PolicyConfig } from './components/PolicyConfig/PolicyConfig';
import { UtilizationReport } from './components/UtilizationReport/UtilizationReport';
import { AuditLog } from './components/AuditLog/AuditLog';
import { SSOLoginButton } from './components/SSOLoginButton/SSOLoginButton';
import { getLeaveBalances } from './api/balances';
import { getMyLeaveRequests } from './api/leaveRequests';
import { getTeamCalendar } from './api/calendar';
import { getLeaveTypeConfigs, upsertLeaveTypeConfig } from './api/policy';
import { getUtilizationReport, exportReport, getAuditLog } from './api/reports';

type Tab = 'dashboard' | 'request' | 'calendar' | 'manager' | 'policy' | 'reports';

const currentYear = new Date().getFullYear();
const calFrom = `${currentYear}-01-01`;
const calTo   = `${currentYear}-12-31`;

export function App() {
  const [tab, setTab] = useState<Tab>('dashboard');

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Leave Management System</h1>
        <SSOLoginButton />
      </header>

      <nav style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {(['dashboard', 'request', 'calendar', 'manager', 'policy', 'reports'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '8px 16px',
              background: tab === t ? '#0066cc' : '#eee',
              color: tab === t ? '#fff' : '#333',
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {t}
          </button>
        ))}
      </nav>

      {tab === 'dashboard' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <BalanceSummary fetchBalances={getLeaveBalances} />
          <LeaveRequestList />
        </div>
      )}

      {tab === 'request' && (
        <LeaveRequestForm onSuccess={() => setTab('dashboard')} />
      )}

      {tab === 'calendar' && (
        <TeamCalendar
          from={calFrom}
          to={calTo}
          fetchEntries={getTeamCalendar}
        />
      )}

      {tab === 'manager' && (
        <ManagerApprovalView fetchPending={getMyLeaveRequests} />
      )}

      {tab === 'policy' && (
        <PolicyConfig
          fetchConfigs={getLeaveTypeConfigs}
          saveConfig={upsertLeaveTypeConfig}
        />
      )}

      {tab === 'reports' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <UtilizationReport
            fetchReport={getUtilizationReport}
            exportReport={(format, from, to) => exportReport('utilization', format, from, to)}
          />
          <AuditLog fetchAuditLog={getAuditLog} />
        </div>
      )}
    </div>
  );
}
