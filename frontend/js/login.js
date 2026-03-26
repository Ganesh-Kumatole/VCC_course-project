(async function init() {
  try {
    const res = await fetch('/auth/user');
    if (res.ok) {
      const data = await res.json();
      if (data && data._id) {
        window.location.href = '/courses.html';
      }
    }
  } catch (err) {
    // Not logged in — stay on login page
  }
})();