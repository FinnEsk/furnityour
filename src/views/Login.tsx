import type { FC } from "hono/jsx";
import { Layout } from "./components/Layout";

interface LoginProps {
  error?: string;
}

export const Login: FC<LoginProps> = ({ error }) => {
  return (
    <Layout title="Login">
      <div class="auth-container">
        <div class="auth-card">
          <h1 class="auth-title">Welcome Back</h1>

          {error && (
            <div class="alert alert-error">
              <strong>Error:</strong> {error}
            </div>
          )}

          <form method="post" action="/login">
            <div class="form-group">
              <label for="email" class="form-label">
                Email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                class="form-input"
                required
                autocomplete="email"
                placeholder="you@example.com"
              />
            </div>

            <div class="form-group">
              <label for="password" class="form-label">
                Password
              </label>
              <input
                type="password"
                id="password"
                name="password"
                class="form-input"
                required
                autocomplete="current-password"
                minlength={8}
              />
            </div>

            <button type="submit" class="btn btn-primary btn-lg" style="width: 100%;">
              Sign In
            </button>
          </form>

          <div class="auth-link">
            Don't have an account? <a href="/register">Sign up</a>
          </div>
        </div>

        {/* Demo credentials hint */}
        <div
          style="margin-top: 1.5rem; padding: 1rem; background: var(--bg-secondary); border-radius: 0.5rem; text-align: center; font-size: 0.875rem;"
        >
          <strong>Demo account:</strong>
          <br />
          Email: demo@furnityour.com
          <br />
          Password: password123
        </div>
      </div>
    </Layout>
  );
};
