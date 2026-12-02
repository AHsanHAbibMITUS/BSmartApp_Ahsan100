document.addEventListener("DOMContentLoaded", () => {
  const options = document.querySelectorAll(".communication-option");
  const status = document.getElementById("communicationStatus");

  options.forEach((option) => {
    option.addEventListener("click", () => {
      options.forEach((item) => item.setAttribute("aria-pressed", "false"));
      option.setAttribute("aria-pressed", "true");

      const title = option.querySelector("h3");
      if (title && status) {
        status.textContent = `${title.textContent.trim()} selected for your communication practice.`;
      }
    });
  });
});
