const todayLabel = document.getElementById("today-label");
if (todayLabel) {
  todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(new Date());
}

const pageStatus = document.getElementById("page-status");
const optionCards = document.querySelectorAll(".option-card[data-option]");

optionCards.forEach((card) => {
  card.addEventListener("click", () => {
    optionCards.forEach((optionCard) => {
      optionCard.setAttribute("aria-pressed", "false");
    });

    card.setAttribute("aria-pressed", "true");

    const title = card.querySelector(".option-title");
    if (pageStatus && title) {
      pageStatus.textContent = `${title.textContent.trim()} selected.`;
    }
  });
});

const backButton = document.getElementById("back-button");
if (backButton) {
  backButton.addEventListener("click", () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "index.html";
    }
  });
}
