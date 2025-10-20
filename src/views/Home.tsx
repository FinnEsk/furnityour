import type { FC } from "hono/jsx";
import { Layout } from "./components/Layout";
import type { Design } from "../db/schema";

interface HomeProps {
  designs: Design[];
  user?: { id: number; email: string } | null;
  total: number;
  limit: number;
  offset: number;
}

export const Home: FC<HomeProps> = ({ designs, user, total, limit, offset }) => {
  const hasMore = offset + limit < total;

  return (
    <Layout title="Browse Designs" user={user}>
      {/* Hero Section */}
      <section class="hero">
        <div class="container">
          <h1>AI-Powered Furniture Design</h1>
          <p>
            Describe your dream furniture and watch AI bring it to life.
            <br />
            Create stunning, photorealistic furniture designs in seconds.
          </p>
          {!user && (
            <div style="margin-top: 1.5rem;">
              <a href="/register" class="btn btn-primary btn-lg" style="margin-right: 1rem;">
                Get Started Free
              </a>
              <a href="/login" class="btn btn-secondary btn-lg">
                Sign In
              </a>
            </div>
          )}
          {user && (
            <a href="/create" class="btn btn-primary btn-lg">
              Create Your Design
            </a>
          )}
        </div>
      </section>

      {/* Gallery Section */}
      <section class="section">
        <div class="container-wide">
          {/* Filter bar */}
          <div class="filter-bar">
            <div class="search-box">
              <form method="get" action="/">
                <input
                  type="text"
                  name="q"
                  placeholder="Search designs..."
                  class="form-input"
                  aria-label="Search designs"
                />
              </form>
            </div>
            <div style="color: var(--text-secondary); font-size: 0.875rem;">
              {total} designs
            </div>
          </div>

          {/* Design Grid */}
          {designs.length === 0 ? (
            <div class="empty-state">
              <div class="empty-state-icon">🪑</div>
              <h3 class="empty-state-title">No designs found</h3>
              <p>Be the first to create a furniture design!</p>
              {user && (
                <a href="/create" class="btn btn-primary" style="margin-top: 1rem;">
                  Create Design
                </a>
              )}
            </div>
          ) : (
            <>
              <div class="grid grid-4">
                {designs.map((design) => (
                  <a href={`/designs/${design.id}`} class="card" style="text-decoration: none;">
                    <img
                      src={design.imageUrl || "https://placehold.co/400x400/e8e8e8/666?text=Loading"}
                      alt={design.prompt}
                      class="card-img"
                      loading="lazy"
                      crossorigin="anonymous"
                    />
                    <div class="card-body">
                      <h3 class="card-title">{design.prompt}</h3>
                      <div class="card-meta">
                        {design.style && (
                          <span style="background: var(--bg-secondary); padding: 0.125rem 0.5rem; border-radius: 0.25rem; font-size: 0.75rem;">
                            {design.style}
                          </span>
                        )}
                        <span class={`badge badge-${design.status}`}>
                          {design.status}
                        </span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>

              {/* Pagination */}
              {(offset > 0 || hasMore) && (
                <div style="display: flex; justify-content: center; gap: 1rem; margin-top: 2rem;">
                  {offset > 0 && (
                    <a
                      href={`/?offset=${Math.max(0, offset - limit)}&limit=${limit}`}
                      class="btn btn-secondary"
                    >
                      Previous
                    </a>
                  )}
                  {hasMore && (
                    <a
                      href={`/?offset=${offset + limit}&limit=${limit}`}
                      class="btn btn-secondary"
                    >
                      Next
                    </a>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </Layout>
  );
};
