import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/journey.css';
import '../styles/navigation.css';
import Shell from '../shared/Shell.jsx';
import Parents from '../pages/Parents.jsx';

createRoot(document.getElementById('root')).render(
  <Shell subtitle="家长指南">
    <Parents />
  </Shell>,
);
