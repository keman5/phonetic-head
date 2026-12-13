import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/journey.css';
import '../styles/voice-practice.css';
import '../styles/navigation.css';
import Shell from '../shared/Shell.jsx';
import Learn from '../pages/Learn.jsx';

createRoot(document.getElementById('root')).render(
  <Shell variant="engine" subtitle="英语小课堂">
    <Learn />
  </Shell>,
);
