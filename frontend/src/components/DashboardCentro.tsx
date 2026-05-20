import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Store, Clock, Settings, LogOut, Scissors, CalendarCheck } from 'lucide-react';
import './DashboardCliente.css'; // Puedes reusar el CSS del cliente o el de admin

interface Center {
  id: string;
  name: string;
  category: string;
  address: string;
  status: string;
  schedule: any;
}

interface Service {
  id: string;
  name: string;
  duration_min: number;
  price: number;
}

export default function DashboardCentro() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [center, setCenter] = useState<Center | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [activeTab, setActiveTab] = useState('resumen');

  useEffect(() => {
    loadCenterData();
  }, []);

  const loadCenterData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No autenticado');

      // 1. Cargar datos del centro
      const { data: centerData, error: centerError } = await supabase
        .from('centers')
        .select('*')
        .eq('owner_id', user.id)
        .single();

      if (centerError) {
        if (centerError.code === 'PGRST116') {
          alert('Tu centro aún no está registrado. Redirigiendo a configuración inicial...');
          // navigate('/registro-centro');
        }
        throw centerError;
      }
      setCenter(centerData);

      // 2. Cargar servicios del centro
      const { data: servicesData } = await supabase
        .from('services')
        .select('*')
        .eq('center_id', centerData.id);
        
      setServices(servicesData || []);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    navigate('/login');
  };

  if (loading) return <div className="loading-screen">Cargando Panel del Centro...</div>;

  return (
    <div className="admin-layout">
      {/* SIDEBAR NEGOCIO */}
      <aside className="sidebar open">
        <div className="sidebar-header">
          <h2><Store size={24} style={{ display: 'inline', marginRight: '8px' }}/> Mi Negocio</h2>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'resumen' ? 'active' : ''}`} onClick={() => setActiveTab('resumen')}>
            <CalendarCheck size={20} /> Resumen
          </button>
          <button className={`nav-item ${activeTab === 'servicios' ? 'active' : ''}`} onClick={() => setActiveTab('servicios')}>
            <Scissors size={20} /> Servicios
          </button>
          <button className={`nav-item ${activeTab === 'horarios' ? 'active' : ''}`} onClick={() => setActiveTab('horarios')}>
            <Clock size={20} /> Horarios
          </button>
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item logout" onClick={handleLogout}>
            <LogOut size={20} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-header">
          <div className="header-user">
            <span>{center?.name || 'Mi Centro'}</span>
            <span className={`role-badge ${center?.status === 'approved' ? 'active' : 'pending'}`}>
              {center?.status === 'approved' ? 'VERIFICADO' : 'EN REVISIÓN'}
            </span>
          </div>
        </header>

        {activeTab === 'resumen' && (
          <div className="dashboard-content animate-fade-in">
            <h2 className="page-title">Resumen de tu Local</h2>
            <div className="detail-card">
              <h3>Datos Generales</h3>
              <p><strong>Nombre Comercial:</strong> {center?.name}</p>
              <p><strong>Categoría:</strong> {center?.category}</p>
              <p><strong>Dirección:</strong> {center?.address}</p>
              <p><strong>Estado en AURA:</strong> {center?.status === 'approved' ? 'Activo y visible para clientes' : 'Esperando verificación del administrador'}</p>
            </div>
          </div>
        )}

        {activeTab === 'servicios' && (
          <div className="dashboard-content animate-fade-in">
            <h2 className="page-title">Catálogo de Servicios</h2>
            <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nombre del Servicio</th>
                    <th>Duración</th>
                    <th>Precio</th>
                  </tr>
                </thead>
                <tbody>
                  {services.length === 0 ? (
                    <tr><td colSpan={3}>Aún no has registrado servicios.</td></tr>
                  ) : (
                    services.map(svc => (
                      <tr key={svc.id}>
                        <td><strong>{svc.name}</strong></td>
                        <td>{svc.duration_min} minutos</td>
                        <td>Bs. {svc.price}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'horarios' && (
          <div className="dashboard-content animate-fade-in">
            <h2 className="page-title">Horario de Atención</h2>
            <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Día</th>
                    <th>Apertura</th>
                    <th>Cierre</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {center?.schedule && Object.entries(center.schedule).map(([dia, datos]: any) => (
                    <tr key={dia}>
                      <td style={{ textTransform: 'capitalize' }}><strong>{dia}</strong></td>
                      <td>{datos.open}</td>
                      <td>{datos.close}</td>
                      <td>
                        <span className={`badge ${datos.active ? 'active' : 'suspended'}`}>
                          {datos.active ? 'Abierto' : 'Cerrado'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}