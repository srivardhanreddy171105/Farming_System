import { useAuth } from '../contexts/AuthContext';
import { Activity, Users, Map, AlertTriangle, FileText } from 'lucide-react';
import { StatCard } from '../components/UI';

export default function GovDashboard() {
  const { userData } = useAuth();

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>Government Analytics Dashboard</h1>
        <p>Welcome back, {userData?.name || 'Official'}</p>
      </div>

      <div className="grid-4 mt-4 mb-4">
        <StatCard
          accent="var(--sky-blue)"
          label="Registered Farmers"
          value="12,450"
          sub="Across all districts"
          icon={<Users size={22} color="var(--sky-blue)" strokeWidth={1.6} />}
        />
        <StatCard
          accent="var(--leaf)"
          label="Active Regions"
          value="45"
          sub="Districts monitored"
          icon={<Map size={22} color="var(--leaf)" strokeWidth={1.6} />}
        />
        <StatCard
          accent="var(--alert-red)"
          label="Active Alerts"
          value="3"
          sub="Needs attention"
          icon={<AlertTriangle size={22} color="var(--alert-red)" strokeWidth={1.6} />}
        />
        <StatCard
          accent="var(--sun)"
          label="Policy Updates"
          value="12"
          sub="This quarter"
          icon={<FileText size={22} color="var(--sun)" strokeWidth={1.6} />}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Activity size={16} strokeWidth={1.8} /> Regional Crop Distribution
          </div>
          <div style={{
            height: 256, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--bg)', borderRadius: 'var(--radius-sm)',
            border: '1.5px dashed var(--border)', color: 'var(--text-muted)', fontSize: 14
          }}>
            <Activity size={20} style={{ marginRight: 8 }} /> Map Visualization Placeholder
          </div>
        </div>

        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <AlertTriangle size={16} strokeWidth={1.8} /> Recent Alerts
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{
              padding: 14, borderRadius: 'var(--radius-sm)',
              background: '#FEF2F2', border: '1px solid #FECACA',
              display: 'flex', alignItems: 'flex-start', gap: 10
            }}>
              <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="font-bold text-sm" style={{ color: '#991B1B' }}>Pest Outbreak Warning</div>
                <div className="text-xs mt-1" style={{ color: '#DC2626' }}>
                  Fall Armyworm detected in Tiruchirappalli region. Affecting maize crops.
                </div>
              </div>
            </div>
            <div style={{
              padding: 14, borderRadius: 'var(--radius-sm)',
              background: '#FFFBEB', border: '1px solid #FDE68A',
              display: 'flex', alignItems: 'flex-start', gap: 10
            }}>
              <AlertTriangle size={18} color="#D97706" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="font-bold text-sm" style={{ color: '#92400E' }}>Heavy Rainfall Alert</div>
                <div className="text-xs mt-1" style={{ color: '#B45309' }}>
                  Expected 50mm+ rainfall in coastal districts over the next 48 hours.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
