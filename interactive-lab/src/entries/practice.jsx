import {createRoot} from 'react-dom/client';
import '../styles/i18n.css';
import '../styles/journey.css';
import '../styles/voice-practice.css';
import '../styles/navigation.css';
import Shell from '../shared/Shell.jsx';
import Practice from '../pages/Practice.jsx';

createRoot(document.getElementById('root')).render(
  <Shell subtitle="英语小课堂">
    <Practice />
  </Shell>,
);
