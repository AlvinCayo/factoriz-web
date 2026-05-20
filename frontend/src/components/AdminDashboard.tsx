import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase'; // Asegúrate de que esta ruta apunte a tu cliente de Supabase
import { 
  LayoutDashboard, Users, FileSignature, Activity, LogOut, 
  Menu, X, ShieldCheck, CheckCircle, XCircle, FileText, Eye
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import './AdminDashboard.css';

// --- INTERFACES ADAPTADAS AL NUEVO SCHEMA DE SUPABASE ---
interface Profile {
  id: string;
  role: string;
  full_name: string;
  email: string;
  phone: string;
  is_active?: boolean; // Nota: Si no tienes esta columna en Supabase, la simularemos como true
}

interface PendingCenter {
  id: string;
  owner_id: string;
  name: string;
  category: string;
  address: string;
  status: string;
  license_url: string;
  profiles: {
    email: string;
    full_name: string;
    phone: string;
  };
}

interface AuditLog {
  id: string;
  action: string;
  created_at: string;
  profiles: {
    email: string;
  };
}

const COLORS = ['#1a1a1a', '#d4af37', '#666666', '#007bff'];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState<boolean>(true);
  const [systemUsers, setSystemUsers] = useState<Profile[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingCenter[]>([]);
  const [systemLogs, setSystemLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<any>(null);
  
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [selectedCenter, setSelectedCenter] = useState<PendingCenter | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  useEffect(() => {
    loadData();
  }, []);

  const mostrarAlerta = (titulo: string, mensaje: string) => {
    window.alert(`${titulo} - ${mensaje}`);
  };

  const confirmarAccion = (mensaje: string, onConfirm: () => void) => {
    if (window.confirm(mensaje)) {
      onConfirm();
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Obtener todos los perfiles (Usuarios)
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      // 2. Obtener centros pendientes (Con datos de su dueño)
      const { data: centersData, error: centersError } = await supabase
        .from('centers')
        .select('*, profiles(email, full_name, phone)')
        .eq('status', 'pending');

      // 3. Obtener los logs de auditoría más recientes
      const { data: logsData, error: logsError } = await supabase
        .from('audit_logs')
        .select('*, profiles(email)')
        .order('created_at', { ascending: false })
        .limit(50);

      // 4. Obtener todos los centros para las estadísticas de categorías
      const { data: allCenters } = await supabase.from('centers').select('category');

      if (profilesError || centersError || logsError) throw new Error('Error al consultar Supabase');

      setSystemUsers(profilesData || []);
      setPendingRequests(centersData as unknown as PendingCenter[] || []);
      setSystemLogs(logsData as unknown as AuditLog[] || []);

      // --- CALCULAR ESTADÍSTICAS PARA LOS GRÁFICOS ---
      // Gráfico de Roles
      const roleCounts = (profilesData || []).reduce((acc: any, curr: any) => {
        acc[curr.role] = (acc[curr.role] || 0) + 1;
        return acc;
      }, {});
      const rolesStat = Object.keys(roleCounts).map(key => ({ name: key, count: roleCounts[key] }));

      // Gráfico de Categorías de Negocios (Sustituye a Zonas)
      const categoryCounts = (allCenters || []).reduce((acc: any, curr: any) => {
        const cat = curr.category || 'Sin categoría';
        acc[cat] = (acc[cat] || 0) + 1;
        return acc;
      }, {});
      const categoryStat = Object.keys(categoryCounts).map(key => ({ name: key, count: categoryCounts[key] }));

      setStats({ roles: rolesStat, categories: categoryStat });

    } catch (error) {
      console.error(error);
      mostrarAlerta('Error', 'Fallo de red al cargar información de Supabase');
    } finally {
      setLoading(false);
    }
  };

  // --- ACCIONES CON SUPABASE DIRECTO ---
  const approveBusinessAccount = async (centerId: string) => {
    try {
      const { error } = await supabase
        .from('centers')
        .update({ status: 'approved' })
        .eq('id', centerId);

      if (error) throw error;
      
      mostrarAlerta('Éxito', 'Centro aprobado correctamente');
      loadData();
      setSelectedCenter(null);
    } catch (error) {
      mostrarAlerta('Error', 'No se pudo aprobar la cuenta');
    }
  };

  const rejectBusinessAccount = async (centerId: string) => {
    try {
      const { error } = await supabase
        .from('centers')
        .update({ status: 'rejected' })
        .eq('id', centerId);

      if (error) throw error;

      mostrarAlerta('Éxito', 'Solicitud rechazada');
      loadData();
      setSelectedCenter(null);
    } catch (error) {
      mostrarAlerta('Error', 'No se pudo rechazar la cuenta');
    }
  };

  const openLicensePdf = (url?: string) => {
    if (!url) return mostrarAlerta('Error', 'Sin documento válido registrado');
    window.open(url, '_blank');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    navigate('/login');
  };

  // --- RENDERIZADORES DE VISTAS ---
  const renderOverview = () => (
    <div className="dashboard-content animate-fade-in">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon"><Users size={24} /></div>
          <div className="kpi-info">
            <h3>Usuarios Totales</h3>
            <p>{systemUsers.length}</p>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon pending"><FileSignature size={24} /></div>
          <div className="kpi-info">
            <h3>Solicitudes Pendientes</h3>
            <p>{pendingRequests.length}</p>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3 className="chart-title">Distribución de Roles</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={stats?.roles || []} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {(stats?.roles || []).map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <h3 className="chart-title">Negocios por Categoría</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats?.categories || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <RechartsTooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="count" fill="#d4af37" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );

  const renderRequests = () => (
    <div className="dashboard-content animate-fade-in">
      <h2 className="page-title">Solicitudes de Negocios</h2>
      <div className="table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Negocio</th>
              <th>Representante</th>
              <th>Email</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {pendingRequests.length === 0 ? (
              <tr><td colSpan={5} className="empty-table">No hay solicitudes pendientes</td></tr>
            ) : (
              pendingRequests.map(center => (
                <tr key={center.id}>
                  <td><strong>{center.name}</strong></td>
                  <td>{center.profiles?.full_name || 'Sin nombre'}</td>
                  <td>{center.profiles?.email}</td>
                  <td><span className="badge pending">Pendiente</span></td>
                  <td>
                    <button className="btn-icon view" onClick={() => setSelectedCenter(center)} title="Revisar Solicitud">
                      <Eye size={18} /> Revisar
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="dashboard-content animate-fade-in">
      <h2 className="page-title">Directorio de Usuarios</h2>
      <div className="table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Teléfono</th>
              <th>Registro</th>
            </tr>
          </thead>
          <tbody>
            {systemUsers.map(user => (
              <tr key={user.id}>
                <td>
                  <div className="user-cell">
                    <div className="avatar-small">
                      {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                      <div className="user-name">{user.full_name || 'Sin nombre'}</div>
                      <div className="user-email">{user.email}</div>
                    </div>
                  </div>
                </td>
                <td><span className={`role-badge ${user.role}`}>{user.role}</span></td>
                <td>{user.phone || '-'}</td>
                <td><span className="badge active">Activo en Supabase</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderLogs = () => (
    <div className="dashboard-content animate-fade-in">
      <h2 className="page-title">Registro de Auditoría</h2>
      <div className="table-container">
        <table className="admin-table logs-table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Acción Realizada</th>
              <th>Fecha/Hora</th>
            </tr>
          </thead>
          <tbody>
            {systemLogs.length === 0 ? (
              <tr><td colSpan={3} className="empty-table">No hay registros recientes</td></tr>
            ) : (
              systemLogs.map((log) => (
                <tr key={log.id}>
                  <td><strong>{log.profiles?.email || 'Sistema'}</strong></td>
                  <td>{log.action}</td>
                  <td><span className="log-time">{new Date(log.created_at).toLocaleString()}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (loading) {
    return <div className="loading-screen"><div className="spinner"></div><p>Cargando Panel desde Supabase...</p></div>;
  }

  return (
    <div className="admin-layout">
      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <ShieldCheck size={32} className="logo-icon" />
          <h2>AURA Admin</h2>
          <button className="mobile-close" onClick={() => setSidebarOpen(false)}><X size={24} /></button>
        </div>

        <nav className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => { setActiveTab('overview'); setSelectedCenter(null); setSidebarOpen(false); }}>
            <LayoutDashboard size={20} /> Métricas
          </button>
          <button className={`nav-item ${activeTab === 'requests' ? 'active' : ''}`} onClick={() => { setActiveTab('requests'); setSelectedCenter(null); setSidebarOpen(false); }}>
            <FileSignature size={20} /> Solicitudes
            {pendingRequests.length > 0 && <span className="nav-badge">{pendingRequests.length}</span>}
          </button>
          <button className={`nav-item ${activeTab === 'users' ? 'active' : ''}`} onClick={() => { setActiveTab('users'); setSelectedCenter(null); setSidebarOpen(false); }}>
            <Users size={20} /> Usuarios
          </button>
          <button className={`nav-item ${activeTab === 'logs' ? 'active' : ''}`} onClick={() => { setActiveTab('logs'); setSelectedCenter(null); setSidebarOpen(false); }}>
            <Activity size={20} /> Logs del Sistema
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="nav-item logout" onClick={handleLogout}>
            <LogOut size={20} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      <main className="main-content">
        <header className="top-header">
          <button className="menu-trigger" onClick={() => setSidebarOpen(true)}>
            <Menu size={24} />
          </button>
          <div className="header-user">
            <span>Administrador Root</span>
            <div className="avatar-small">A</div>
          </div>
        </header>

        {/* MODAL / VISTA DE DETALLES DE SOLICITUD DE CENTRO */}
        {selectedCenter && activeTab === 'requests' ? (
          <div className="dashboard-content animate-fade-in">
            <div className="detail-header-flex">
              <h2 className="page-title">Validación de Centro: {selectedCenter.name}</h2>
              <button className="btn-secondary" onClick={() => setSelectedCenter(null)}>Volver a la lista</button>
            </div>
            
            <div className="detail-card">
              <div className="detail-grid">
                <div className="detail-info">
                  <p><strong>Propietario:</strong> {selectedCenter.profiles?.full_name}</p>
                  <p><strong>Email:</strong> {selectedCenter.profiles?.email}</p>
                  <p><strong>Teléfono:</strong> {selectedCenter.profiles?.phone || 'No provisto'}</p>
                  <p><strong>Categoría:</strong> <span className="role-badge centro">{selectedCenter.category || 'General'}</span></p>
                  <p><strong>Dirección:</strong> {selectedCenter.address || 'No definida'}</p>
                </div>
                
                <div className="detail-actions-box">
                  <h3>Documentación</h3>
                  <button className="btn-document" onClick={() => openLicensePdf(selectedCenter.license_url)}>
                    <FileText size={20} /> Ver Licencia Comercial (PDF)
                  </button>
                  
                  <div className="decision-buttons">
                    <button className="btn-approve" onClick={() => confirmarAccion('¿Aprobar este centro?', () => approveBusinessAccount(selectedCenter.id))}>
                      <CheckCircle size={20} /> Aprobar Centro
                    </button>
                    <button className="btn-reject" onClick={() => confirmarAccion('¿Rechazar solicitud?', () => rejectBusinessAccount(selectedCenter.id))}>
                      <XCircle size={20} /> Rechazar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'requests' && renderRequests()}
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'logs' && renderLogs()}
          </>
        )}
      </main>
    </div>
  );
}