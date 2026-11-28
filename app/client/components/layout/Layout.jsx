import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';

export default function Layout() {
  const navigate = useNavigate();
  const { user, isAdmin } = useTracker(() => {
    const uid = Meteor.userId();
    return { user: Meteor.user(), isAdmin: !!uid && Roles.userIsInRole(uid, 'admin') };
  }, []);

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-light fixed-top">
        <div className="container">
          <Link className="navbar-brand" to="/">
            <img src="/logo/OMD_logo_small.svg" alt="OpenMetaDesign" height="40" />
          </Link>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu" aria-label="Menu">
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="navMenu">
            <ul className="navbar-nav me-auto">
              {user && <li className="nav-item"><NavLink className="nav-link" to="/projects">Projects</NavLink></li>}
              <li className="nav-item"><NavLink className="nav-link" to="/about">About</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/help">Help</NavLink></li>
              {isAdmin && <li className="nav-item"><NavLink className="nav-link" to="/admin">Admin</NavLink></li>}
            </ul>
            <ul className="navbar-nav align-items-center">
              {user ? (
                <>
                  <li className="nav-item"><NavLink className="nav-link" to="/me">@{user.username}</NavLink></li>
                  <li className="nav-item">
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => Meteor.logout(() => navigate('/'))}>Logout</button>
                  </li>
                </>
              ) : (
                <li className="nav-item"><NavLink className="nav-link" to="/login">Login / Register</NavLink></li>
              )}
            </ul>
          </div>
        </div>
      </nav>

      <main className="container main">
        <Outlet />
      </main>

      <footer className="footer-bar fixed-bottom small">
        <Link to="/tos" className="me-3">Terms of Service</Link>
        <Link to="/privacy" className="me-3">Privacy Policy</Link>
        <span>OpenMetaDesign · AGPL-3.0</span>
      </footer>
    </>
  );
}
