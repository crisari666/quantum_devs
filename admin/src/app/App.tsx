import { Provider } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '../features/auth/LoginPage';
import { DropshippingPage } from '../features/dropshipping/DropshippingPage';
import { ProjectForm } from '../features/projects/ProjectForm';
import { ProjectsPage } from '../features/projects/ProjectsPage';
import { TechnologiesPage } from '../features/technologies/TechnologiesPage';
import { store } from '../store/store';
import { ProtectedLayout } from './ProtectedLayout';

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Navigate to="/dropshipping" replace />} />
          <Route path="/dropshipping" element={<DropshippingPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<ProjectForm />} />
          <Route path="/projects/:id/edit" element={<ProjectForm />} />
          <Route path="/technologies" element={<TechnologiesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dropshipping" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppRoutes />
    </Provider>
  );
}
