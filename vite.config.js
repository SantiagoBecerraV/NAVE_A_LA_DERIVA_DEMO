// The card that LinkedIn shows needs the whole address of the page. Vercel gives it during the build.
const { VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env;
process.env.VITE_ADDRESS = vercel ? `https://${vercel}` : 'https://santiagobecerrav.github.io/NAVE_A_LA_DERIVA_DEMO';

// The page can be in a folder of the server, like in GitHub Pages.
export default { base: './' };
