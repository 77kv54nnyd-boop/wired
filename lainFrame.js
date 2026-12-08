// Hides the page when it is shown inside another page (a frame), which makes clicking tricks harder
if (window.top !== window.self) { document.documentElement.style.display = "none"; }
