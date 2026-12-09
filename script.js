const slides = [...document.querySelectorAll('.slide')];
const navLinks = [...document.querySelectorAll('.nav a')];

// Update the active slide link while scrolling.
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
    });
  }
}, { threshold: 0.55 });

slides.forEach((slide) => observer.observe(slide));

// Use the arrow keys to move between the portfolio slides.
document.addEventListener('keydown', (event) => {
  if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) return;
  const current = slides.findIndex((slide) => {
    const rect = slide.getBoundingClientRect();
    return rect.top <= window.innerHeight / 2 && rect.bottom > window.innerHeight / 2;
  });
  const direction = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1;
  const next = Math.max(0, Math.min(slides.length - 1, current + direction));
  slides[next]?.scrollIntoView({ behavior: 'smooth' });
});
