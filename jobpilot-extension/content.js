console.log("JobPilot content script loaded → tracking Easy Apply & Apply clicks");
const BACKEND_BASE_URL =
  window.location.hostname.includes("linkedin.com")
    ? "https://jobpilot.services" // your EC2 Elastic IP
    : "http://localhost:3000"; // local dev
function getJobInfo() {
  // Job Title
  const jobTitle =
    document.querySelector("h1.topcard__title")?.innerText || // old layout
    document.querySelector(".top-card-layout__title")?.innerText || // fallback
    document.querySelector(".job-details-jobs-unified-top-card__job-title h1")?.innerText || // new layout
    "";

  // Company Name
  const company =
    document.querySelector(".topcard__org-name-link")?.innerText || // old layout
    document.querySelector(".job-details-jobs-unified-top-card__company-name a")?.innerText || // new layout
    "";

  // Job URL
  const jobUrl = window.location.href;

  return { jobTitle: jobTitle.trim(), company: company.trim(), jobUrl };
}

let lastUpdate = 0;

function sendJobStatus(token, status) {
  const now = Date.now();
  if (now - lastUpdate < 5000) return;
  lastUpdate = now;

  const { jobTitle, company, jobUrl } = getJobInfo();

  if (!token) {
    console.warn("No token found — please log in again via JobPilot popup.");
    return;
  }

  fetch(`${BACKEND_BASE_URL}/api/job-status`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ jobTitle, company, jobUrl, status }),
  })
    .then(async (res) => {
      const data = await res.json();
      if (!res.ok) {
        console.error("Failed to send job status:", data.error || res.statusText);
      } else {
        console.log(`Job status (${status}) sent for: ${jobTitle} @ ${company}`);
        chrome.runtime.sendMessage({ type: "apply_complete", status });
      }
    })
    .catch((err) => console.error("Error updating job status:", err));
}

// Observe Easy Apply modal for Submit
function observeEasyApply(token) {
  const modal = document.querySelector('.jobs-easy-apply-modal');
  if (!modal) return;

  const observer = new MutationObserver(() => {
    const submitBtn = modal.querySelector('button[aria-label="Submit application"]');
    if (submitBtn) {
      console.log("Submit button detected, attaching handler...");
      submitBtn.addEventListener("click", () => {
        console.log("Easy Apply submitted → marking as applied");
        sendJobStatus(token, "applied");
      }, { once: true });
    }
  });

  observer.observe(modal, { childList: true, subtree: true });
}

// Handle button clicks
window.addEventListener("click", (e) => {
  const easyApplyBtn = e.target.closest("#jobs-apply-button-id[aria-label^='Easy Apply']");
  const normalApplyBtn = e.target.closest("#jobs-apply-button-id[aria-label^='Apply to']");

  chrome.storage.sync.get(["authToken"], (storage) => {
    if (!storage.authToken) return;

    // Easy Apply flow
    if (easyApplyBtn) {
      console.log("Easy Apply button clicked → observing modal");
      setTimeout(() => observeEasyApply(storage.authToken), 1500);
    }

    // Normal Apply flow
    if (normalApplyBtn) {
      console.log("Normal Apply button clicked → marking apply_clicked");
      sendJobStatus(storage.authToken, "apply_clicked");
    }
  });
});

// Listen for messages from your JobPilot web app
window.addEventListener("message", async (event) => {
  if (!event.origin.includes(BACKEND_BASE_URL)) return; // adjust domain for production

  const { type, job, status } = event.data || {};
  if (type !== "JOB_STATUS_UPDATE") return;

  chrome.storage.sync.get(["authToken"], async (storage) => {
    const token = storage.authToken;
    if (!token) {
      console.warn("⚠️ No token found — please save token in extension options.");
      return;
    }

    console.log("📨 Received job update from JobPilot:", job, status);

    try {
      const res = await fetch(`${BACKEND_BASE_URL}/api/job-status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobTitle: job.jobTitle,
          company: job.company,
          jobUrl: job.jobUrl,
          status,
        }),
      });

      if (res.ok) {
        console.log(`Job status (${status}) updated successfully for ${job.jobTitle}`);
      } else {
        const err = await res.text();
        console.error("Server error:", err);
      }
    } catch (err) {
      console.error("Failed to send job update:", err);
    }
  });
});