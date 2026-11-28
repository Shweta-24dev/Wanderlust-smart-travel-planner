import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

console.log('AuthProvider:', AuthProvider);
console.log('App:', App);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter
  future={{
    v7_relativeSplatPath: true,
  }}
>
  <AuthProvider>
    <App />
  </AuthProvider>
</BrowserRouter>
  </React.StrictMode>
);
