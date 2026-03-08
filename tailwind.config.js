/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}", "./**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        'base': 'rgb(var(--card-background) / <alpha-value>)',
        'primary': 'var(--primary-500)',
        'primary-light': 'var(--primary-400)',
        'primary-dark': 'var(--primary-600)',
        'correct': 'var(--correct-color)',
        'incorrect': 'var(--incorrect-color)',
        'secondary': 'var(--secondary-500)',
        'muted': 'var(--muted-color)',
        'accent': 'var(--accent-500)',
        'border': 'var(--border-color)',
        'input': 'var(--input-bg)',
        'ring': 'var(--ring-color)',
        'background': 'var(--body-bg)',
        'foreground': 'var(--text-color)',
        'card': 'var(--card-bg)',
        'card-foreground': 'var(--text-color)',
        'popover': 'var(--card-bg)',
        'popover-foreground': 'var(--text-color)',
        'primary-foreground': 'var(--text-color-reverse)',
        'secondary-foreground': 'var(--text-color)',
        'muted-foreground': 'var(--text-color-secondary)',
        'accent-foreground': 'var(--text-color)',
        'destructive': 'var(--error-color)',
        'destructive-foreground': 'var(--text-color-reverse)',
      }
    }
  },
  plugins: [],
}