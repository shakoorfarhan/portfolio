document.addEventListener("DOMContentLoaded", () => {
  const tokenInput = document.getElementById("authToken");
  const saveBtn = document.getElementById("save");
  const statusEl = document.getElementById("status");

  const showStatus = (message, tone = "info") => {
    statusEl.textContent = message;
    statusEl.dataset.tone = message ? tone : "";
  };

  chrome.storage.sync.get(["authToken"], (data) => {
    if (data.authToken) {
      tokenInput.value = data.authToken;
      showStatus("Token loaded from secure storage.", "info");
    }
  });

  const persistToken = () => {
    const token = tokenInput.value.trim();
    if (!token) {
      showStatus("Please enter a token before saving.", "error");
      return;
    }

    chrome.storage.sync.set({ authToken: token }, () => {
      showStatus("Token saved. You can now use the extension.", "success");
    });
  };

  saveBtn.addEventListener("click", persistToken);

  tokenInput.addEventListener("input", () => {
    if (statusEl.textContent) {
      showStatus("");
    }
  });

  tokenInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      persistToken();
    }
  });
});
