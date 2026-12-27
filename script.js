// Mobile menu
const menu = document.getElementById("menu");
menu.addEventListener("click", () => {
  const open = document.querySelector("nav").classList.toggle("open");
  menu.setAttribute("aria-expanded", open);
});

// Gallery filter
const buttons = document.querySelectorAll("[data-f]");
buttons.forEach(button => button.addEventListener("click", () => {
  buttons.forEach(b => b.classList.toggle("on", b === button));
  document.querySelectorAll("figure").forEach(photo => {
    photo.hidden = button.dataset.f !== "all" && photo.dataset.cat !== button.dataset.f;
  });
}));

// Scroll animation
const watcher = new IntersectionObserver(items => items.forEach(i => {
  if (i.isIntersecting) { i.target.classList.add("seen"); watcher.unobserve(i.target); }
}));
document.querySelectorAll("article, figure, .steps li").forEach(el => watcher.observe(el));

// Photo popup
const view = document.getElementById("view");
document.querySelectorAll("figure").forEach(f => {
  f.tabIndex = 0;
  const show = () => { view.firstElementChild.innerHTML = f.innerHTML; view.showModal(); };
  f.addEventListener("click", show);
  f.addEventListener("keydown", e => { if (e.key === "Enter") show(); });
});
view.querySelector("button").addEventListener("click", () => view.close());

// No past dates
const date = document.querySelector("input[type=date]");
if (date) date.min = new Date().toLocaleDateString("en-CA");

// Enquiry form opens WhatsApp
const form = document.getElementById("enquiry");
if (form) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    const d = new FormData(form);
    const text = `Name: ${d.get("n")}\nMobile: ${d.get("m")}\nDate: ${d.get("d")}\nService: ${d.get("s")}\nMessage: ${d.get("t")}`;
    window.open("https://wa.me/919825741686?text=" + encodeURIComponent(text), "_blank");
  });
}
