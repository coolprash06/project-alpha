import type { Config } from 'tailwindcss'

/*
 * Tailwind CSS v4 note:
 * v4 uses CSS-first configuration — most theme customisation lives in globals.css.
 * This JS config file is kept for tailwindcss-animate compatibility and for
 * shadcn/ui's components.json which still references it.
 * Content paths are still required here for class scanning.
 */
const config: Config = {
    darkMode: 'class',
    content: [
        './app/**/*.{ts,tsx}',
        './components/**/*.{ts,tsx}',
        './utils/**/*.{ts,tsx}',
        './*.{ts,tsx}',
    ],
    plugins: [require('tailwindcss-animate')],
}

export default config
