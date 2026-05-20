import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
// Si tienes un CSS para registro importalo aquí, si no, reutiliza Login.css
import './Login.css'; 

export default function Registro() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const mostrarAlerta = (titulo: string, mensaje: string) => {
    window.alert(`${titulo} - ${mensaje}`);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password || !fullName) {
      mostrarAlerta('Aviso', 'Por favor llena los campos obligatorios (Nombre, Email y Contraseña)');
      return;
    }

    if (password.length < 6) {
      mostrarAlerta('Aviso', 'La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Crear el usuario en la Autenticación de Supabase
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;

      if (authData.user) {
        // 2. Guardar sus datos adicionales en tu tabla 'profiles'
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: authData.user.id, // Usamos el mismo ID de la autenticación
              full_name: fullName,
              email: email,
              phone: phone,
              role: 'user' // Por defecto se registran como clientes ('user')
            }
          ]);

        if (profileError) throw profileError;

        mostrarAlerta('¡Éxito!', 'Tu cuenta ha sido creada. Ya puedes iniciar sesión.');
        navigate('/login');
      }

    } catch (error: any) {
      console.error(error);
      mostrarAlerta('Error', error.message || 'Ocurrió un error al intentar registrarte.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        
        <div className="login-header">
          <Sparkles size={40} className="icon-primary" />
          <h1 className="title">Crear Cuenta</h1>
          <p className="subtitle">Únete a AURA y gestiona tu estilo</p>
        </div>
        
        <form onSubmit={handleRegister} className="login-form">
          <div className="input-container">
            <User size={20} className="input-icon" />
            <input
              type="text"
              className="input-field"
              onChange={(e) => setFullName(e.target.value)}
              value={fullName}
              placeholder="Nombre Completo"
              required
              disabled={isLoading}
            />
          </div>

          <div className="input-container">
            <Phone size={20} className="input-icon" />
            <input
              type="tel"
              className="input-field"
              onChange={(e) => setPhone(e.target.value)}
              value={phone}
              placeholder="Teléfono (Opcional)"
              disabled={isLoading}
            />
          </div>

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
              placeholder="Crea tu contraseña (Mín. 6 caracteres)"
              required
              disabled={isLoading}
            />
            <button
              type="button"
              className="toggle-password-btn"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
            >
              {showPassword ? <EyeOff size={20} className="input-icon" /> : <Eye size={20} className="input-icon" />}
            </button>
          </div>

          <button type="submit" className="button-submit" disabled={isLoading}>
            {isLoading ? 'Creando cuenta...' : 'Registrarme ahora'}
          </button>
        </form>

        <div className="login-footer">
          <span className="footer-text">¿Ya tienes una cuenta?</span>
          <span className="register-text" onClick={() => navigate('/login')}>
            Inicia sesión aquí
          </span>
        </div>

      </div>
    </div>
  );
}