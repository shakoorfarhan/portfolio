chrome.runtime.onInstalled.addListener(() => {
  console.log("JobPilot extension installed.");
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "apply_complete") {
    chrome.notifications.create({
      type: "basic",
      iconUrl: "icon.png",
      title: "JobPilot",
      message: "✅ Application filled and marked as applied!"
    });
  }
});