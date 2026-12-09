# Attendly deployment - Windows CMD

Open CMD in the extracted folder containing package.json. Install Node.js 22 LTS or newer first.

```cmd
node -v
npm -v
npm install
npm test
npm run dev
```

Open http://localhost:8888/. Stop the development server with Ctrl+C before deployment.

## Netlify CLI

```cmd
npx netlify login
npx netlify link
npx netlify deploy --dir=public
npx netlify deploy --prod --dir=public
```

Select the existing site when linking. If you do not have a site, run `npx netlify sites:create` first and follow the prompts, then link if necessary. The first deploy returns a draft URL; verify it before production. Use the production URL to test direct page links, refresh, login, CRUD and exports. Each URL has independent localStorage.

## GitHub and automatic Netlify deployment

Create an empty GitHub repository, then run:

```cmd
git init
git add .
git commit -m "Convert Attendly to static demo"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the example repository URL with yours. In Netlify, import an existing project from GitHub, select the repository and main branch, leave build command blank, set publish directory to public, and deploy. No environment variables or functions. Subsequent pushes trigger deployments if continuous deployment is enabled.
