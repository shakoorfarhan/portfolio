document.addEventListener("DOMContentLoaded", () => {
  const tokenInput = document.getElementById("authToken");
  const saveBtn = document.getElementById("save");

  // Load stored token if available
  chrome.storage.sync.get(["authToken"], (data) => {
    if (data.authToken) tokenInput.value = data.authToken;
  });

  // Save new token securely
  saveBtn.addEventListener("click", () => {
    const token = tokenInput.value.trim();
    if (!token) return alert("Please enter a token first!");
    chrome.storage.sync.set({ authToken: token }, () => {
      alert("Token saved securely in extension storage!");
    });
  });
});