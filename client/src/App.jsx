import RemoteProvider from './app/RemoteProvider';
import { Component, Fragment, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
// Eager: solo login (sin sesión) — el Dashboard también es lazy para no
// cargar heatmap/logros en el chunk inicial de quien aún no autenticó.
import Login from './pages/Login';
import { ToastProvider } from './components/ui/Toast';
import './index.css';

// Lazy: páginas de la app (y Dashboard) se cargan al navegar
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Diary = lazy(() => import('./pages/Diary'));
const Routines = lazy(() => import('./pages/Routines'));
const RoutineDetail = lazy(() => import('./pages/RoutineDetail'));
const Workout = lazy(() => import('./pages/Workout'));
const Import = lazy(() => import('./pages/Import'));
const Progress = lazy(() => import('./pages/Progress'));
const Settings = lazy(() => import('./pages/Settings'));
const EditRoutine = lazy(() => import('./pages/EditRoutine'));
const EditSession = lazy(() => import('./pages/EditSession'));
const BodyTracking = lazy(() => import('./pages/BodyTracking'));
const ExportReport = lazy(() => import('./pages/ExportReport'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Profile = lazy(() => import('./pages/Profile'));
const NewGoal = lazy(() => import('./pages/NewGoal'));
const AiRoutineSetup = lazy(() => import('./pages/AiRoutineSetup'));
const Coach = lazy(() => import('./pages/Coach'));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('NexLift ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg-dark)] text-[var(--text-primary)] flex flex-col items-center justify-center px-6 text-center gap-3">
          <h1 className="text-lg font-bold">Ocurrió un problema al mostrar esta pantalla</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-xs">
            Tus datos siguen seguros. Recarga la aplicación para continuar.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-sm active:scale-95"
          >
            Recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageLoader() {
  return (
    <div className="min-h-screen bg-[var(--bg-dark)] flex items-center justify-center" role="status" aria-label="Cargando">
      <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Fragment key={user?.id}>{children}</Fragment>;
}

// Public Route wrapper (redirect to home if already logged in)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />

      {/* Protected routes */}
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="diary" element={<Diary />} />
        <Route path="routines" element={<Routines />} />
        <Route path="routines/:id" element={<RoutineDetail />} />
        <Route path="routines/:id/edit" element={<EditRoutine />} />
        <Route path="workout/:dayId" element={<Workout />} />
        <Route path="import" element={<Import />} />
        <Route path="progress" element={<Progress />} />
        <Route path="coach" element={<Coach />} />
        <Route path="settings" element={<Settings />} />
        <Route path="session/:logId/edit" element={<EditSession />} />
        <Route path="body" element={<BodyTracking />} />
        <Route path="export" element={<ExportReport />} />
        <Route path="profile" element={<Profile />} />
        <Route path="goals/new" element={<NewGoal />} />
        <Route path="ai-routine/setup" element={<AiRoutineSetup />} />
      </Route>

      {/* Catch-all: redirige URLs desconocidas al inicio */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RemoteProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </BrowserRouter>
        </RemoteProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
