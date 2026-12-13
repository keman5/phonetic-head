import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/admin.css';
import Shell from '../shared/Shell.jsx';
import Admin from '../pages/Admin.jsx';

createRoot(document.getElementById('root')).render(
  <Shell variant="admin" subtitle="课程管理">
    <Admin />
  </Shell>,
);
