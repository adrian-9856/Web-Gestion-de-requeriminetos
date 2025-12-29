
import React, { useState, createContext, useContext, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import RequirementDetails from './pages/RequirementDetails';
import RequirementForm from './pages/RequirementForm';
import AdminUserManagement from './pages/AdminUserManagement';
import StrategicReports from './pages/StrategicReports';
import ProfilePage from './pages/ProfilePage';
import Onboarding from './components/Onboarding';
import AIChatBot from './components/AIChatBot';
import { UserRole } from './types';
import { supabase } from './supabaseClient';

interface AuthContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  isAuthenticated: boolean;
  logout: () => void;
  user: any;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<UserRole>('Client');
  const [user, setUser] = useState<any>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
      if (session?.user) {
        setUser(session.user);
        fetchUserProfile(session.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
      if (session?.user) {
        setUser(session.user);
        fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setRole('Client');
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (data) {
      // Merge auth user data with profile data
      setUser((prev: any) => ({ ...prev, ...data }));
      if (data.role) setRole(data.role as UserRole);
    }
  };

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('onboarding_complete');
    if (!hasSeenTutorial && isAuthenticated) {
      setShowTutorial(true);
    }
  }, [isAuthenticated]);

  const logout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    localStorage.removeItem('onboarding_complete');
  };

  const ProtectedLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
    if (!isAuthenticated) return <Navigate to="/" />;
    return (
      <div className="flex h-screen overflow-hidden bg-slate-50">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar relative">
            {children}
            <AIChatBot />
          </main>
        </div>
        {showTutorial && <Onboarding onClose={() => {
          setShowTutorial(false);
          localStorage.setItem('onboarding_complete', 'true');
        }} />}
      </div>
    );
  };

  return (
    <AuthContext.Provider value={{ role, setRole, isAuthenticated, logout, user }}>
      <HashRouter>
        <Routes>
          <Route path="/" element={<LoginPage onLogin={() => setIsAuthenticated(true)} />} />

          <Route path="/dashboard" element={
            <ProtectedLayout>
              <Dashboard />
            </ProtectedLayout>
          } />

          <Route path="/requirement/:id" element={
            <ProtectedLayout>
              <RequirementDetails />
            </ProtectedLayout>
          } />

          <Route path="/create-requirement" element={
            <ProtectedLayout>
              <RequirementForm />
            </ProtectedLayout>
          } />

          <Route path="/admin/users" element={
            <ProtectedLayout>
              <AdminUserManagement />
            </ProtectedLayout>
          } />

          <Route path="/profile" element={
            <ProtectedLayout>
              <ProfilePage />
            </ProtectedLayout>
          } />

          <Route path="/reports" element={
            <ProtectedLayout>
              <StrategicReports />
            </ProtectedLayout>
          } />

          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </HashRouter>
    </AuthContext.Provider>
  );
};

export default App;
