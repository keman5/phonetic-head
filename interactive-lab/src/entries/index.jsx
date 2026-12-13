import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/journey.css';
import '../styles/navigation.css';
import Shell from '../shared/Shell.jsx';
import Home from '../pages/Home.jsx';

createRoot(document.getElementById('root')).render(
  <Shell subtitle="英语启蒙 PRO">
    <Home />
  </Shell>,
);
