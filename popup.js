const startBtn = document.getElementById("startBtn");
const statusBox = document.getElementById("status");

startBtn.addEventListener("click", async () => {
  startBtn.disabled = true;
  statusBox.textContent = "Opening portal...";

  try {
    const response = await chrome.runtime.sendMessage({
      action: "START_AUTOMATION"
    });

    if (!response) throw new Error("No response from background service worker. Reload the extension.");
    statusBox.textContent = response.message || (response.success ? "Completed" : "Automation failed");
  } catch (error) {
    statusBox.textContent = error.message || "Could not start automation";
  } finally {
    startBtn.disabled = false;
  }
});
