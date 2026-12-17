import { useEffect } from 'react';

// Simple centred layout shared by sign-in, forgot password, reset password and change password:
// a thin UPTM blue and red stripe on top, the UPTMCares logo, the form, and a small footer.
export default function AuthLayout({ title, children }) {
  useEffect(() => {
    document.title = `${title} · UPTMCares`;
  }, [title]);

  return (
    <div className="auth">
      <div className="auth-stripe" aria-hidden="true" />
      <main className="auth-main">
        <div className="auth-card">
          <img src="/uptmcares-logo.png" alt="UPTMCares, Universiti Poly-Tech Malaysia" className="auth-logo" />
          {children}
        </div>
      </main>
      <footer className="auth-foot">
        UPTMCares · Universiti Poly-Tech Malaysia. Students and staff use the UPTMCares mobile app.
      </footer>
    </div>
  );
}
