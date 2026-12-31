// Public details of the site. With an empty “url” (SITE_URL=), search engines will not index it.
export default {
  url: process.env.SITE_URL ?? 'https://chronowish.com',
  repo: process.env.REPO_URL ?? 'https://github.com/chrono-wish/chrono-wish', // discreet link in the footer
  contact: 'chrono-wish@googlegroups.com', // shown on the privacy page
};
