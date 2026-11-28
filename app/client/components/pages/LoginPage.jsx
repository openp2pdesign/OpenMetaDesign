import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { Accounts } from 'meteor/accounts-base';
import { errorText } from '../common/helpers.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [form, setForm] = useState({ login: '', username: '', email: '', firstName: '', lastName: '', password: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const done = (err) => {
    if (err) setError(errorText(err));
    else navigate('/projects');
  };

  const login = (e) => {
    e.preventDefault();
    setError('');
    Meteor.loginWithPassword(form.login.trim(), form.password, done);
  };

  const register = (e) => {
    e.preventDefault();
    setError('');
    Accounts.createUser({
      username: form.username.trim().toLowerCase(),
      email: form.email.trim(),
      password: form.password,
      profile: { firstName: form.firstName, lastName: form.lastName },
    }, done);
  };

  const forgot = (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    Accounts.forgotPassword({ email: form.email.trim() }, (err) => {
      if (err) setError(errorText(err));
      else setInfo('If the email exists, a message to reset the password has been sent.');
    });
  };

  const field = (label, key, type = 'text', extra = {}) => (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      <input className="form-control" type={type} value={form[key]} onChange={set(key)} required {...extra} />
    </div>
  );

  return (
    <div className="row justify-content-center">
      <div className="col-md-6">
        <div className="card">
          <div className="card-header">
            <ul className="nav nav-tabs card-header-tabs">
              {[['login', 'Login'], ['register', 'Register'], ['forgot', 'Forgot password']].map(([key, label]) => (
                <li key={key} className="nav-item">
                  <button type="button" className={`nav-link ${tab === key ? 'active' : ''}`} onClick={() => { setTab(key); setError(''); setInfo(''); }}>{label}</button>
                </li>
              ))}
            </ul>
          </div>
          <div className="card-body">
            {error && <div className="alert alert-danger">{error}</div>}
            {info && <div className="alert alert-success">{info}</div>}

            {tab === 'login' && (
              <form onSubmit={login}>
                {field('Username or email', 'login')}
                {field('Password', 'password', 'password')}
                <button className="btn btn-default w-100" type="submit">Login</button>
              </form>
            )}
            {tab === 'register' && (
              <form onSubmit={register}>
                {field('Username (lowercase letters, numbers, dots, dashes, underscores)', 'username', 'text', { pattern: '[a-zA-Z0-9_.\\-]{3,30}', minLength: 3 })}
                {field('Email', 'email', 'email')}
                <div className="row">
                  <div className="col">{field('First name', 'firstName')}</div>
                  <div className="col">{field('Last name', 'lastName')}</div>
                </div>
                {field('Password', 'password', 'password', { minLength: 6 })}
                <button className="btn btn-default w-100" type="submit">Create account</button>
              </form>
            )}
            {tab === 'forgot' && (
              <form onSubmit={forgot}>
                {field('Email', 'email', 'email')}
                <button className="btn btn-default w-100" type="submit">Send the email</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
