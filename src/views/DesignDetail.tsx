import type { FC } from "hono/jsx";
import { Layout } from "./components/Layout";
import type { Design } from "../db/schema";

interface DesignDetailProps {
  design: Design;
  user?: { id: number; email: string } | null;
  isOwner: boolean;
}

export const DesignDetail: FC<DesignDetailProps> = ({ design, user, isOwner }) => {
  const createdDate = new Date(design.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <Layout title={design.prompt} user={user}>
      <div class="detail-container">
        <div class="section">
          <a href="/" style="color: var(--text-secondary); text-decoration: none; display: inline-flex; align-items: center; margin-bottom: 1.5rem;">
            &larr; Back to gallery
          </a>

          {/* Status banner */}
          {design.status === "pending" && (
            <div class="alert alert-info" id="status-alert">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <div class="loading"></div>
                <div>
                  <strong>Generating image...</strong>
                  <p style="margin: 0.25rem 0 0 0; font-size: 0.875rem;">
                    This may take 10-30 seconds. The page will update automatically.
                  </p>
                </div>
              </div>
            </div>
          )}

          {design.status === "failed" && (
            <div class="alert alert-error">
              <strong>Generation failed</strong>
              <p style="margin: 0.25rem 0 0 0;">
                {design.errorMessage || "Unable to generate image. Please try again."}
              </p>
            </div>
          )}

          {/* Design Image */}
          <img
            src={
              design.imageUrl ||
              "https://placehold.co/1024x1024/e8e8e8/666?text=Generating..."
            }
            alt={design.prompt}
            class="detail-image"
            id="design-image"
            crossorigin="anonymous"
          />

          {/* Design Info */}
          <div>
            <h1 style="font-size: 2rem; margin-bottom: 1rem;">{design.prompt}</h1>

            <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.5rem; color: var(--text-secondary); font-size: 0.9375rem;">
              {design.style && (
                <div>
                  <strong>Style:</strong>{" "}
                  <span style="text-transform: capitalize;">{design.style}</span>
                </div>
              )}
              <div>
                <strong>Created:</strong> {createdDate}
              </div>
              <div>
                <strong>Status:</strong>{" "}
                <span class={`badge badge-${design.status}`}>{design.status}</span>
              </div>
            </div>

            {/* Actions */}
            {isOwner && (
              <div class="detail-actions">
                <form method="post" action={`/designs/${design.id}/regenerate`}>
                  <button type="submit" class="btn btn-primary">
                    Regenerate Image
                  </button>
                </form>
                <form
                  method="post"
                  action={`/designs/${design.id}/delete`}
                  onsubmit="return confirm('Are you sure you want to delete this design?');"
                >
                  <button type="submit" class="btn btn-danger">
                    Delete Design
                  </button>
                </form>
              </div>
            )}

            {!user && (
              <div style="margin-top: 1.5rem; padding: 1.5rem; background: var(--bg-secondary); border-radius: 0.5rem;">
                <p style="margin-bottom: 0.75rem;">
                  <strong>Want to create your own furniture designs?</strong>
                </p>
                <a href="/register" class="btn btn-primary">
                  Sign up for free
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Auto-refresh for pending designs */}
      {design.status === "pending" && (
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function startPolling() {
                  if (typeof pollDesignStatus === 'undefined') {
                    setTimeout(startPolling, 100);
                    return;
                  }
                  pollDesignStatus(${design.id}, function(updatedDesign) {
                if (updatedDesign.error) {
                  const alertEl = document.getElementById('status-alert');
                  if (alertEl) {
                    alertEl.className = 'alert alert-error';
                    alertEl.innerHTML = '<strong>Error:</strong> ' + updatedDesign.error;
                  }
                  return;
                }

                if (updatedDesign.status === 'completed' && updatedDesign.imageUrl) {
                  const imgEl = document.getElementById('design-image');
                  const alertEl = document.getElementById('status-alert');

                  if (imgEl) {
                    imgEl.src = updatedDesign.imageUrl;
                  }

                  if (alertEl) {
                    alertEl.style.transition = 'opacity 0.3s';
                    alertEl.style.opacity = '0';
                    setTimeout(() => alertEl.remove(), 300);
                  }

                  showAlert('Image generated successfully!', 'success');
                  setTimeout(() => window.location.reload(), 1000);
                } else if (updatedDesign.status === 'failed') {
                  const alertEl = document.getElementById('status-alert');
                  if (alertEl) {
                    alertEl.className = 'alert alert-error';
                    alertEl.innerHTML = '<strong>Generation failed:</strong> ' + (updatedDesign.errorMessage || 'Please try again');
                  }
                }
              });
                }
                startPolling();
              })();
            `,
          }}
        />
      )}
    </Layout>
  );
};
