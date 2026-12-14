import React from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './components/Dashboard.jsx';
import { startSync } from './store.js';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import './studio.css';
import './studio-theme.css';
import './motion.js';

startSync('studio').finally(() => createRoot(document.getElementById('root')).render(<Dashboard />));
