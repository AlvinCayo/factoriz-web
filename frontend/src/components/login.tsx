import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, Eye, EyeOff } from 'lucide-react';
// IMPORTAMOS LA CONEXIÓN GLOBAL EN LUGAR DE CREAR UNA NUEVA
import { supabase } from '../lib/supabase'; 
import './Login.css';

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const mostrarAlerta = (titulo: string, mensaje: string) => {
    window.alert(`${titulo} - ${mensaje}`);
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      mostrarAlerta('Aviso', 'Por favor ingresa tus datos completos');
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        mostrarAlerta('Error', 'Los datos ingresados no son correctos');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const role = profile?.role || 'user';
      localStorage.setItem('userId', data.user.id);
      localStorage.setItem('userRole', role);

      if (role === 'admin') {
        navigate('/dashboard', { replace: true });
      } else if (role === 'center_owner') {
        navigate('/panel-negocio', { replace: true });
      } else {
        navigate('/panel-cliente', { replace: true });
      }

    } catch (error) {
      mostrarAlerta('Error', 'Revisa tu conexión a internet');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        
        <div className="login-header">
          <Sparkles size={40} className="icon-primary" />
          <h1 className="title">AURA</h1>
          <p className="subtitle">Gestor de Belleza y Estilo</p>
        </div>
        
        <form onSubmit={handleLogin} className="login-form">
          <div className="input-container">
            <Mail size={20} className="input-icon" />
            <input
              type="email"
              className="input-field"
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              placeholder="ejemplo@correo.com"
              required
              disabled={isLoading}
            />
          </div>

          <div className="input-container">
            <Lock size={20} className="input-icon" />
            <input
              type={showPassword ? "text" : "password"}
              className="input-field"
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              placeholder="Tu clave de seguridad"
              required
              disabled={isLoading}
            />
            <button
              type="button"
              className="toggle-password-btn"
              onClick={togglePasswordVisibility}
              aria-label="Alternar visibilidad de contraseña"
              disabled={isLoading}
            >
              {showPassword ? <EyeOff size={20} className="input-icon" /> : <Eye size={20} className="input-icon" />}
            </button>
          </div>

          <div className="forgot-container">
            <span className="forgot-text" onClick={() => navigate('/recuperar-password')}>
              Recuperar mi acceso
            </span>
          </div>

          <button type="submit" className="button-submit" disabled={isLoading}>
            {isLoading ? 'Conectando...' : 'Ingresar al sistema'}
          </button>
        </form>

        <div className="login-footer">
          <span className="footer-text">¿Aún no tienes una cuenta registrada?</span>
          <span className="register-text" onClick={() => navigate('/registro')}>
            Regístrate aquí
          </span>
        </div>

      </div>
    </div>
  );
}