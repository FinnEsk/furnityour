import type { FC } from "hono/jsx";
import { Layout } from "./components/Layout";

interface RegisterProps {
  error?: string;
}

export const Register: FC<RegisterProps> = ({ error }) => {
  return (
    <Layout title="Sign Up">
      <div class="auth-container">
        <div class="auth-card">
          <h1 class="auth-title">Create Account</h1>

          {error && (
            <div class="alert alert-error">
              <strong>Error:</strong> {error}
            </div>
          )}

          <form method="post" action="/register">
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
                autocomplete="new-password"
                minlength={8}
                placeholder="At least 8 characters"
              />
              <div class="form-hint">Must be at least 8 characters long</div>
            </div>

            <div class="form-group">
              <label for="confirm-password" class="form-label">
                Confirm Password
              </label>
              <input
                type="password"
                id="confirm-password"
                name="confirm-password"
                class="form-input"
                required
                autocomplete="new-password"
                minlength={8}
              />
            </div>

            <button type="submit" class="btn btn-primary btn-lg" style="width: 100%;">
              Create Account
            </button>
          </form>

          <div class="auth-link">
            Already have an account? <a href="/login">Sign in</a>
          </div>
        </div>
      </div>

      {/* Client-side password validation */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.querySelector('form').addEventListener('submit', function(e) {
              const password = document.getElementById('password').value;
              const confirmPassword = document.getElementById('confirm-password').value;

              if (password !== confirmPassword) {
                e.preventDefault();
                alert('Passwords do not match!');
                return false;
              }
            });
          `,
        }}
      />
    </Layout>
  );
};
