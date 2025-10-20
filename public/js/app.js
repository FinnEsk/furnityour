// Client-side utilities for FurnItYour

// Show/hide elements
function show(selector) {
  document.querySelectorAll(selector).forEach((el) => {
    el.style.display = "block";
  });
}

function hide(selector) {
  document.querySelectorAll(selector).forEach((el) => {
    el.style.display = "none";
  });
}

// API helpers
async function apiCall(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Request failed");
    }

    return data;
  } catch (error) {
    console.error("API call failed:", error);
    throw error;
  }
}

// Poll design status for async updates
async function pollDesignStatus(designId, callback) {
  const maxAttempts = 120; // 4 minutes max (120 * 2 seconds)
  let attempts = 0;

  const poll = async () => {
    if (attempts >= maxAttempts) {
      callback({ error: "Timeout waiting for image generation" });
      return;
    }

    try {
      const data = await apiCall(`/api/designs/${designId}`);
      const design = data.design;

      if (design.status === "completed" || design.status === "failed") {
        callback(design);
      } else {
        attempts++;
        setTimeout(poll, 2000); // Poll every 2 seconds for faster updates
      }
    } catch (error) {
      callback({ error: error.message });
    }
  };

  // Start polling immediately
  poll();
}

// Show alert message
function showAlert(message, type = "info") {
  const alertDiv = document.createElement("div");
  alertDiv.className = `alert alert-${type}`;
  alertDiv.textContent = message;
  alertDiv.style.position = "fixed";
  alertDiv.style.top = "1rem";
  alertDiv.style.right = "1rem";
  alertDiv.style.zIndex = "9999";
  alertDiv.style.minWidth = "300px";
  alertDiv.style.boxShadow = "0 4px 6px rgba(0,0,0,0.1)";

  document.body.appendChild(alertDiv);

  setTimeout(() => {
    alertDiv.remove();
  }, 5000);
}

// Form validation
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Debounce function for search
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
