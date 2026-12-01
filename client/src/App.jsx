import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import { ToastProvider } from './components/Toast';
import ContactList from './pages/ContactList';
import ContactDetails from './pages/ContactDetails';
import AddContact from './pages/AddContact';
import EditContact from './pages/EditContact';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ToastProvider>
      <Navbar />
      <main className="container page">
        <Routes>
          <Route path="/" element={<ContactList />} />
          <Route path="/contacts/new" element={<AddContact />} />
          <Route path="/contacts/:id" element={<ContactDetails />} />
          <Route path="/contacts/:id/edit" element={<EditContact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </ToastProvider>
  );
}
