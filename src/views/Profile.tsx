import type { FC } from "hono/jsx";
import { Layout } from "./components/Layout";
import type { Design } from "../db/schema";

interface ProfileProps {
  user: { id: number; email: string; createdAt: Date };
  designs: Design[];
  total: number;
}

export const Profile: FC<ProfileProps> = ({ user, designs, total }) => {
  const joinedDate = new Date(user.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
  });

  return (
    <Layout title="My Profile" user={user}>
      <div class="section">
        <div class="container-wide">
          {/* Profile Header */}
          <div
            style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 2rem; border-radius: 0.5rem; color: white; margin-bottom: 2rem;"
          >
            <h1 style="font-size: 2rem; margin-bottom: 0.5rem;">My Profile</h1>
            <p style="opacity: 0.9;">{user.email}</p>
            <p style="opacity: 0.8; font-size: 0.875rem;">
              Member since {joinedDate}
            </p>
          </div>

          {/* Stats */}
          <div
            style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin-bottom: 2.5rem;"
          >
            <div
              style="background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1.5rem; text-align: center;"
            >
              <div style="font-size: 2rem; font-weight: bold; color: var(--primary);">
                {total}
              </div>
              <div style="color: var(--text-secondary); font-size: 0.875rem;">
                Total Designs
              </div>
            </div>
            <div
              style="background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1.5rem; text-align: center;"
            >
              <div style="font-size: 2rem; font-weight: bold; color: var(--success);">
                {designs.filter((d) => d.status === "completed").length}
              </div>
              <div style="color: var(--text-secondary); font-size: 0.875rem;">
                Completed
              </div>
            </div>
            <div
              style="background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1.5rem; text-align: center;"
            >
              <div style="font-size: 2rem; font-weight: bold; color: var(--warning);">
                {designs.filter((d) => d.status === "pending").length}
              </div>
              <div style="color: var(--text-secondary); font-size: 0.875rem;">
                Generating
              </div>
            </div>
          </div>

          {/* Section Header */}
          <div class="section-header">
            <h2 class="section-title">My Designs</h2>
            <a href="/create" class="btn btn-primary">
              Create New Design
            </a>
          </div>

          {/* Design Grid */}
          {designs.length === 0 ? (
            <div class="empty-state">
              <div class="empty-state-icon">🪑</div>
              <h3 class="empty-state-title">No designs yet</h3>
              <p>Start creating amazing furniture designs with AI!</p>
              <a href="/create" class="btn btn-primary" style="margin-top: 1rem;">
                Create Your First Design
              </a>
            </div>
          ) : (
            <div class="grid grid-4">
              {designs.map((design) => (
                <a href={`/designs/${design.id}`} class="card" style="text-decoration: none;">
                  <img
                    src={
                      design.imageUrl ||
                      "https://placehold.co/400x400/e8e8e8/666?text=Generating"
                    }
                    alt={design.prompt}
                    class="card-img"
                    loading="lazy"
                    crossorigin="anonymous"
                  />
                  <div class="card-body">
                    <h3 class="card-title">{design.prompt}</h3>
                    <div class="card-meta">
                      {design.style && (
                        <span
                          style="background: var(--bg-secondary); padding: 0.125rem 0.5rem; border-radius: 0.25rem; font-size: 0.75rem;"
                        >
                          {design.style}
                        </span>
                      )}
                      <span class={`badge badge-${design.status}`}>{design.status}</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};
