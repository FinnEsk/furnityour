import type { FC } from "hono/jsx";
import { Layout } from "./components/Layout";

interface CreateDesignProps {
  user: { id: number; email: string };
  error?: string;
}

export const CreateDesign: FC<CreateDesignProps> = ({ user, error }) => {
  const examplePrompts = [
    "minimalist oak dining chair with curved backrest",
    "industrial metal bookshelf with reclaimed wood shelves",
    "velvet emerald green accent chair with gold legs",
    "mid-century modern walnut coffee table with hairpin legs",
    "scandinavian white dresser with natural wood drawer fronts",
  ];

  return (
    <Layout title="Create Design" user={user}>
      <div class="section">
        <div class="container" style="max-width: 700px;">
          <h1 style="font-size: 2rem; margin-bottom: 0.5rem; text-align: center;">
            Create Furniture Design
          </h1>
          <p
            style="text-align: center; color: var(--text-secondary); margin-bottom: 2rem;"
          >
            Describe your dream furniture and our AI will bring it to life
          </p>

          {error && (
            <div class="alert alert-error">
              <strong>Error:</strong> {error}
            </div>
          )}

          <form
            method="post"
            action="/create"
            id="create-form"
            style="background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; padding: 2rem;"
          >
            <div class="form-group">
              <label for="prompt" class="form-label">
                Describe your furniture *
              </label>
              <textarea
                id="prompt"
                name="prompt"
                class="form-textarea"
                placeholder="e.g., modern leather sofa in cognac brown with chrome feet"
                required
                minlength={5}
                maxlength={500}
                rows={4}
              ></textarea>
              <div class="form-hint">
                Be specific! Include style, materials, colors, and distinctive features.
                (5-500 characters)
              </div>
            </div>

            <div class="form-group">
              <label for="style" class="form-label">
                Style (optional)
              </label>
              <select id="style" name="style" class="form-select">
                <option value="">-- Select a style --</option>
                <option value="modern">Modern</option>
                <option value="mid-century">Mid-Century Modern</option>
                <option value="industrial">Industrial</option>
                <option value="scandinavian">Scandinavian</option>
                <option value="farmhouse">Farmhouse</option>
                <option value="bohemian">Bohemian</option>
                <option value="traditional">Traditional</option>
                <option value="contemporary">Contemporary</option>
                <option value="art-deco">Art Deco</option>
                <option value="coastal">Coastal</option>
                <option value="vintage">Vintage</option>
                <option value="french-country">French Country</option>
              </select>
            </div>

            <button type="submit" class="btn btn-primary btn-lg" style="width: 100%;">
              Generate Design
            </button>
          </form>

          {/* Example prompts */}
          <div style="margin-top: 2.5rem;">
            <h3 style="font-size: 1.125rem; font-weight: 600; margin-bottom: 1rem;">
              Need inspiration? Try these:
            </h3>
            <div style="display: flex; flex-direction: column; gap: 0.625rem;">
              {examplePrompts.map((prompt) => (
                <button
                  type="button"
                  class="btn btn-secondary"
                  style="text-align: left; font-weight: normal;"
                  onclick={`document.getElementById('prompt').value = '${prompt}';`}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Tips */}
          <div
            style="margin-top: 2.5rem; padding: 1.5rem; background: var(--bg-secondary); border-radius: 0.5rem;"
          >
            <h3 style="font-size: 1rem; font-weight: 600; margin-bottom: 0.75rem;">
              💡 Tips for better results:
            </h3>
            <ul style="padding-left: 1.5rem; color: var(--text-secondary); line-height: 1.8;">
              <li>Be specific about materials (oak, leather, metal, etc.)</li>
              <li>Include colors and finishes (cognac brown, white gloss, matte black)</li>
              <li>Mention distinctive features (hairpin legs, tufted cushions, geometric patterns)</li>
              <li>Specify the style or era if you have one in mind</li>
              <li>Image generation takes 10-30 seconds - please be patient!</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Form handling */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.getElementById('create-form').addEventListener('submit', function(e) {
              const button = this.querySelector('button[type="submit"]');
              button.disabled = true;
              button.innerHTML = '<div class="loading" style="margin: 0 auto;"></div>';
            });
          `,
        }}
      />
    </Layout>
  );
};
