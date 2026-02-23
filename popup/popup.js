// Popup script - simply opens the side panel

document.getElementById('openSidePanel').addEventListener('click', async () => {
  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Open side panel for this tab
  try {
    await chrome.sidePanel.open({ tabId: tab.id });
    window.close(); // Close popup after opening side panel
  } catch (error) {
    console.error('Error opening side panel:', error);
    alert('Could not open side panel. Please try again.');
  }
});
