import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/journey.css';
import '../styles/navigation.css';
import '../styles/starter.css';
import Shell from '../shared/Shell.jsx';
import Starter from '../pages/Starter.jsx';

createRoot(document.getElementById('root')).render(
  <Shell subtitle="启蒙乐园">
    <Starter />
  </Shell>,
);
