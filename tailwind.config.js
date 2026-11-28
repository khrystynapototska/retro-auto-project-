/** Кольори задано CSS-змінними (src/styles.css), тому темна тема не потребує dark: на кожному елементі. */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
const names = ['bg', 'surface', 'soft', 'ink', 'muted', 'line', 'control', 'brand', 'btn', 'btn-ink', 'accent', 'green', 'danger', 'night', 'cream'];

export default {
  darkMode: 'class',
  content: ['./src/**/*.html', './public/js/**/*.js', './scripts/build.mjs'],
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((name) => [name, token(name)])),
      fontFamily: {
        heading: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgb(0 33 71 / 8%), 0 1px 2px rgb(0 33 71 / 6%)',
        raised: '0 16px 32px rgb(0 33 71 / 18%)',
      },
      maxWidth: { container: '1280px' },
    },
  },
};
