import type { FC } from "hono/jsx";

interface LayoutProps {
  title?: string;
  user?: { id: number; email: string } | null;
  children: any;
}

export const Layout: FC<LayoutProps> = ({ title, user, children }) => {
  const pageTitle = title ? `${title} | FurnItYour` : "FurnItYour - AI Furniture Design Platform";

  return (
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{pageTitle}</title>
        <link rel="stylesheet" href="/public/css/styles.css" />
      </head>
      <body>
        <header class="header">
          <div class="container">
            <nav class="nav">
              <a href="/" class="logo">
                FurnItYour
              </a>
              <ul class="nav-links">
                <li>
                  <a href="/">Browse</a>
                </li>
                {user ? (
                  <>
                    <li>
                      <a href="/create">Create Design</a>
                    </li>
                    <li>
                      <a href="/profile">My Designs</a>
                    </li>
                    <li>
                      <form method="post" action="/logout" style="display: inline;">
                        <button type="submit" class="btn btn-secondary btn-sm">
                          Logout
                        </button>
                      </form>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <a href="/login" class="btn btn-secondary btn-sm">
                        Login
                      </a>
                    </li>
                    <li>
                      <a href="/register" class="btn btn-primary btn-sm">
                        Sign Up
                      </a>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer style="background: var(--bg-secondary); padding: 2rem 0; margin-top: 4rem; text-align: center; color: var(--text-secondary); font-size: 0.875rem;">
          <div class="container">
            <p>&copy; 2025 FurnItYour. AI-powered furniture design platform.</p>
          </div>
        </footer>
        <script src="/public/js/app.js"></script>
      </body>
    </html>
  );
};
