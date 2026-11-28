import React from 'react';
import { createRoot } from 'react-dom/client';
import { Meteor } from 'meteor/meteor';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import App from './components/App.jsx';
import '../lib/collections/index.js';

Meteor.startup(() => {
  createRoot(document.getElementById('react-root')).render(<App />);
});
