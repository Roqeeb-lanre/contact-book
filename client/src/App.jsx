import { Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import { GuestRoute, ProtectedRoute } from './components/RouteGuards';
import SiteLayout, { PageContainer } from './components/SiteLayout';
import Home from './pages/Home';
import ContactList from './pages/ContactList';
import ContactDetails from './pages/ContactDetails';
import AddContact from './pages/AddContact';
import EditContact from './pages/EditContact';
import ImportContacts from './pages/ImportContacts';
import Duplicates from './pages/Duplicates';
import Organise from './pages/Organise';
import Reminders from './pages/Reminders';
import Insights from './pages/Insights';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          {/* Every page shares the website header and footer */}
          <Route element={<SiteLayout />}>
            {/* Public home page */}
            <Route path="/" element={<Home />} />

            {/* Only for visitors who are NOT logged in */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* Only for logged-in users: their own contacts */}
            <Route element={<ProtectedRoute />}>
              <Route element={<PageContainer />}>
                <Route path="/contacts" element={<ContactList />} />
                <Route path="/contacts/new" element={<AddContact />} />
                <Route path="/contacts/import" element={<ImportContacts />} />
                <Route path="/contacts/duplicates" element={<Duplicates />} />
                <Route path="/contacts/organise" element={<Organise />} />
                <Route path="/reminders" element={<Reminders />} />
                <Route path="/insights" element={<Insights />} />
                <Route path="/contacts/:id" element={<ContactDetails />} />
                <Route path="/contacts/:id/edit" element={<EditContact />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
