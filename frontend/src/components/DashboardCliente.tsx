import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { User, Calendar, LogOut, Edit3, CheckCircle, Clock, MapPin } from 'lucide-react';
import './DashboardCliente.css'; // Asegúrate de tener o crear este CSS

interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string;
}

interface Appointment {
  id: string;
  appointment_date: string;
  start_time: string;
  status: string;
  centers: { name: string; address: string };
  services: { name: string; price: number };
}

export default function DashboardCliente() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState('citas');

  // Formulario de edición
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  useEffect(() => {
    loadClientData();
  }, []);

  const loadClientData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No autenticado');

      // 1. Cargar Perfil
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);
      setEditName(profileData.full_name || '');
      setEditPhone(profileData.phone || '');

      // 2. Cargar Citas
      const { data: appointmentsData, error: apptError } = await supabase
        .from('appointments')
        .select(`
          id, appointment_date, start_time, status,
          centers ( name, address ),
          services ( name, price )
        `)
        .eq('client_id', user.id)
        .order('appointment_date', { ascending: false });

      if (!apptError && appointmentsData) {
        setAppointments(appointmentsData as unknown as Appointment[]);
      }

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: editName, phone: editPhone })
        .eq('id', profile.id);

      if (error) throw error;
      alert('Perfil actualizado correctamente');
      loadClientData();
    } catch (error) {
      alert('Error al actualizar el perfil');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    navigate('/login');
  };

  if (loading) return <div className="loading-screen">Cargando tu espacio AURA...</div>;

  return (
    <div className="admin-layout">
      {/* SIDEBAR CLIENTE */}
      <aside className="sidebar open">
        <div className="sidebar-header">
          <h2>Mi Espacio</h2>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'citas' ? 'active' : ''}`} onClick={() => setActiveTab('citas')}>
            <Calendar size={20} /> Mis Reservas
          </button>
          <button className={`nav-item ${activeTab === 'perfil' ? 'active' : ''}`} onClick={() => setActiveTab('perfil')}>
            <User size={20} /> Mi Perfil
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
            <span>{profile?.full_name || 'Usuario'}</span>
          </div>
        </header>

        {activeTab === 'citas' && (
          <div className="dashboard-content animate-fade-in">
            <h2 className="page-title">Mis Reservas Recientes</h2>
            <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Centro / Barbería</th>
                    <th>Servicio</th>
                    <th>Fecha y Hora</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.length === 0 ? (
                    <tr><td colSpan={4}>Aún no tienes reservas realizadas.</td></tr>
                  ) : (
                    appointments.map(appt => (
                      <tr key={appt.id}>
                        <td>
                          <strong>{appt.centers?.name}</strong><br/>
                          <small><MapPin size={12}/> {appt.centers?.address}</small>
                        </td>
                        <td>{appt.services?.name} (Bs. {appt.services?.price})</td>
                        <td>
                          <Clock size={14}/> {appt.appointment_date} - {appt.start_time.substring(0,5)}
                        </td>
                        <td>
                          <span className={`badge ${appt.status === 'confirmed' ? 'active' : 'pending'}`}>
                            {appt.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'perfil' && (
          <div className="dashboard-content animate-fade-in">
            <h2 className="page-title">Configuración de Perfil</h2>
            <div className="detail-card" style={{ maxWidth: '600px' }}>
              <form onSubmit={handleUpdateProfile}>
                <div className="form-group" style={{ marginBottom: '15px' }}>
                  <label>Nombre Completo</label>
                  <input type="text" className="form-control" value={editName} onChange={(e) => setEditName(e.target.value)} required />
                </div>
                <div className="form-group" style={{ marginBottom: '15px' }}>
                  <label>Teléfono</label>
                  <input type="text" className="form-control" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                </div>
                <div className="form-group" style={{ marginBottom: '15px' }}>
                  <label>Email (No modificable)</label>
                  <input type="text" className="form-control" value={profile?.email || ''} disabled />
                </div>
                <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={18}/> Guardar Cambios
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}